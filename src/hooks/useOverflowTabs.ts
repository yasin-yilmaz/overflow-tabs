import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { TTabItem } from "@/types/Tabs.type";

export type TUseOverflowTabsOptions = {
  /**
   * Horizontal spacing between adjacent tab items (in px).
   * Must match the actual rendered gap used by the tabs container.
   */
  gapX?: number;

  /**
   * If true, always reserve space for the "More" button even when nothing overflows.
   * If false, reserve space only when an overflow actually happens.
   *
   * UX tradeoff:
   * - true  => stable layout, "More" button doesn't jump in/out
   * - false => maximum space for tabs when they fit
   */
  reserveMoreAlways?: boolean;

  /**
   * If true, selecting an item from the dropdown swaps it into the visible area
   * (typically by exchanging it with the last visible tab).
   * If false, selection only changes activeKey and leaves layout order intact.
   */
  swapOnDropdown?: boolean;

  /**
   * If true, ensures the active tab is visible when possible by evicting
   * other visible tabs into the hidden list until the active tab fits.
   */
  forceSelectedVisible?: boolean;
};

export type TUseOverflowTabsReturn = {
  /**
   * Ref to the actual visible tabs container (used to read container width).
   */
  containerRef: React.RefObject<HTMLDivElement | null>;

  /**
   * Per-tab measuring refs. These are usually attached to "hidden measuring nodes"
   * (offscreen / invisible) so we can read each tab's width without layout jitter.
   *
   * Keyed by tab.key.
   */
  measureRefs: React.RefObject<Record<string, HTMLDivElement | null>>;

  /**
   * Ref to the measuring node for the "More" button.
   * Its width is stored in moreWRef to avoid triggering renders.
   */
  moreMeasureRef: React.RefObject<HTMLDivElement | null>;

  /**
   * Derived lists of visible and hidden tab items in display order.
   */
  visibleTabs: TTabItem[];
  hiddenTabs: TTabItem[];

  /**
   * The computed visible/hidden keys after the last layout pass.
   */
  visibleKeys: string[];
  hiddenKeys: string[];

  /**
   * Current tab ordering (derived from rawOrder + current tabs list).
   */
  order: string[];

  /**
   * Handler for selecting a hidden tab from the dropdown.
   * May swap tab positions depending on swapOnDropdown option.
   */
  selectFromDropdown: (key: string) => void;

  /**
   * Effective options (resolved defaults).
   */
  gapX: number;
  reserveMoreAlways: boolean;
};

export const useOverflowTabs = (
  tabs: TTabItem[],
  activeKey: string,
  onChange: (key: string) => void,
  {
    gapX = 16,
    reserveMoreAlways = true,
    swapOnDropdown = true,
    forceSelectedVisible = true,
  }: TUseOverflowTabsOptions = {},
): TUseOverflowTabsReturn => {
  /**
   * Layout + measurement refs
   */
  const containerRef = useRef<HTMLDivElement | null>(null);
  const measureRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const moreMeasureRef = useRef<HTMLDivElement | null>(null);

  /**
   * Current tab keys coming from props.
   * Used to keep ordering and computed lists stable across renders.
   */
  const keys = useMemo(() => tabs.map((t) => t.key), [tabs]);

  /**
   * rawOrder is the only state that changes due to user-driven reordering (swap).
   * It is NOT trusted as-is because tabs can be added/removed externally via props.
   */
  const [rawOrder, setRawOrder] = useState<string[]>(() => keys);

  /**
   * order is derived at render time from rawOrder + current keys.
   *
   * Rules:
   * 1) Remove keys that no longer exist
   * 2) Keep the relative order of existing keys (as per rawOrder)
   * 3) Append newly added keys to the end
   *
   * This makes ordering robust when the `tabs` array changes over time.
   */
  const order = useMemo(() => {
    const keySet = new Set(keys);

    const kept = rawOrder.filter((key) => keySet.has(key));
    const keptSet = new Set(kept);

    const added = keys.filter((k) => !keptSet.has(k));

    const out = [...kept, ...added];
    return out.length ? out : keys;
  }, [rawOrder, keys]);

  /**
   * Fast O(1) lookup for tab item by key.
   * Avoids repeated `.find(...)` calls, and also enables safe null-guarding.
   */
  const tabsByKey = useMemo(() => {
    const map = new Map<string, TTabItem>();
    for (const tab of tabs) map.set(tab.key, tab);
    return map;
  }, [tabs]);

  /**
   * Layout result: which keys are currently visible vs hidden.
   * These are updated by `recalc`.
   */
  const [visibleKeys, setVisibleKeys] = useState<string[]>(() => keys);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);

  /**
   * Cache for "More" button width.
   * Stored in a ref to avoid re-renders on measurement updates.
   */
  const moreWRef = useRef<number>(56);

  /**
   * Read measured width of a tab from the measurement layer.
   * Returns 0 if not measured yet.
   */
  const getTabWidth = useCallback((key: string) => {
    const el = measureRefs.current[key];
    return el?.offsetWidth ?? 0;
  }, []);

  /**
   * requestAnimationFrame scheduler:
   * We may receive many events in a short time (ResizeObserver, window resize, etc.).
   * Using rAF collapses them into at most one recalculation per frame.
   */
  const rafIdRef = useRef<number | null>(null);

  const schedule = useCallback((fn: () => void) => {
    if (typeof window === "undefined") return;
    if (rafIdRef.current != null) return;

    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      fn();
    });
  }, []);

  /**
   * Recalculate visible / hidden keys based on:
   * - container width
   * - tab measured widths
   * - gapX
   * - reserved space for "More"
   * - forceSelectedVisible behavior
   *
   * This function is intentionally imperative and measurement-based,
   * because CSS-only solutions usually break once you need:
   * - stable order
   * - "More" reservation
   * - forced active visibility
   * - deterministic swapping
   */
  const recalc = useCallback(() => {
    const root = containerRef.current;
    if (!root) return;

    const containerW = root.clientWidth;
    if (containerW <= 0) return;

    /**
     * Convert `order` into ordered tab items.
     * We null-guard because tabs list can change asynchronously.
     */
    const orderedTabs = order
      .map((k) => tabsByKey.get(k))
      .filter((t): t is TTabItem => Boolean(t));

    /**
     * Total width of all tabs if we were to render them all,
     * including the inter-item gaps.
     */
    const totalTabsW = orderedTabs.reduce((sum, t, idx) => {
      const w = getTabWidth(t.key);
      const extraGap = idx === 0 ? 0 : gapX;
      return sum + extraGap + w;
    }, 0);

    /**
     * Base reservation for "More" button.
     * If reserveMoreAlways is true: reserve unconditionally.
     * Otherwise: reserve only when overflow happens.
     */
    const baseReserve = reserveMoreAlways ? moreWRef.current : 0;

    /**
     * If reservation is disabled and everything fits,
     * mark all tabs as visible and bail out.
     */
    if (!reserveMoreAlways && totalTabsW <= containerW) {
      const all = orderedTabs.map((t) => t.key);
      setVisibleKeys(all);
      setHiddenKeys([]);
      return;
    }

    /**
     * When reserveMoreAlways is false, reserve space only if overflow happens.
     */
    const reserve = reserveMoreAlways
      ? baseReserve
      : totalTabsW > containerW
        ? baseReserve
        : 0;

    const usable = containerW - reserve;

    /**
     * If there's no usable space left, everything goes to the dropdown.
     */
    if (usable <= 0) {
      const all = orderedTabs.map((t) => t.key);
      setVisibleKeys([]);
      setHiddenKeys(all);
      return;
    }

    /**
     * Greedy fill: iterate in order and keep adding tabs until we run out of space.
     */
    let acc = 0;
    const vis: string[] = [];
    let hid: string[] = [];

    for (const t of orderedTabs) {
      const w = getTabWidth(t.key);
      const extraGap = vis.length === 0 ? 0 : gapX;

      if (acc + extraGap + w <= usable) {
        acc += extraGap + w;
        vis.push(t.key);
      } else {
        hid.push(t.key);
      }
    }

    /**
     * Ensure the active tab is visible if requested.
     * If the active tab is currently hidden, evict tabs from the end of visible list
     * until we can fit the active tab (or show it alone if needed).
     */
    if (
      forceSelectedVisible &&
      activeKey &&
      hid.includes(activeKey) &&
      !vis.includes(activeKey)
    ) {
      const activeW = getTabWidth(activeKey);
      const required = (vis.length > 0 ? gapX : 0) + activeW;

      // Evict from the end until the active tab can fit.
      while (vis.length > 0 && acc + required > usable) {
        const removed = vis.pop()!;
        const removedW = getTabWidth(removed);
        const gapReduce = vis.length > 0 ? gapX : 0;
        acc -= removedW + gapReduce;
        hid = [removed, ...hid];
      }

      // If active tab doesn't fit even alone, force it to be the only visible item.
      if (vis.length === 0 && required > usable) {
        setVisibleKeys([activeKey]);
        setHiddenKeys(
          orderedTabs.map((t) => t.key).filter((k) => k !== activeKey),
        );
        return;
      }

      // Move active from hidden → visible
      hid = hid.filter((k) => k !== activeKey);
      const gapBefore = vis.length > 0 ? gapX : 0;
      acc += gapBefore + activeW;
      vis.push(activeKey);
    }

    setVisibleKeys(vis);
    setHiddenKeys(hid);
  }, [
    activeKey,
    forceSelectedVisible,
    gapX,
    getTabWidth,
    order,
    reserveMoreAlways,
    tabsByKey,
  ]);

  /**
   * Measure "More" button width after layout.
   * If it changes, update ref and schedule a recalculation.
   */
  useLayoutEffect(() => {
    const width = moreMeasureRef.current?.offsetWidth ?? 0;
    if (width > 0 && Math.abs(width - moreWRef.current) > 0.5) {
      moreWRef.current = width;
      schedule(recalc);
    }
  }, [schedule, recalc]);

  /**
   * When the derived order changes (e.g., swap or tabs list updates),
   * we should recalculate because different tabs may have different widths.
   */
  useLayoutEffect(() => schedule(recalc), [order, schedule, recalc]);

  /**
   * Recalc triggers:
   * - initial mount
   * - container resize (ResizeObserver)
   * - window resize fallback
   *
   * All triggers are throttled via rAF scheduler.
   */
  useEffect(() => {
    if (typeof window === "undefined") return;

    // initial pass
    schedule(recalc);

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => schedule(recalc))
        : null;

    if (containerRef.current && resizeObserver)
      resizeObserver.observe(containerRef.current);

    const onWinResize = () => schedule(recalc);
    window.addEventListener("resize", onWinResize);

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener("resize", onWinResize);
      if (rafIdRef.current != null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [recalc, schedule]);

  /**
   * Called when the user selects a hidden tab from the dropdown.
   *
   * If swapOnDropdown is enabled:
   * - swap the selected key with the last visible key (deterministic)
   * - update rawOrder accordingly
   *
   * Note:
   * We base the swap on the derived `order` to stay consistent with
   * external changes (tabs added/removed).
   */
  const selectFromDropdown = useCallback(
    (key: string) => {
      if (!swapOnDropdown) {
        onChange(key);
        return;
      }

      setRawOrder((prev) => {
        const next = [...order];

        const idxSel = next.indexOf(key);
        if (idxSel === -1) return prev;

        const lastVisibleKey = visibleKeys[visibleKeys.length - 1];
        if (!lastVisibleKey || lastVisibleKey === key) return prev;

        const idxLast = next.indexOf(lastVisibleKey);
        if (idxLast === -1) return prev;

        // Deterministic swap: put selected into the visible area.
        next[idxSel] = lastVisibleKey;
        next[idxLast] = key;

        return next;
      });

      onChange(key);
    },
    [onChange, order, swapOnDropdown, visibleKeys],
  );

  /**
   * Derived lists of tab items for rendering.
   * Note: We preserve `order`, and then filter by visible/hidden keys.
   */
  const visibleTabs = useMemo(() => {
    return order
      .filter((k) => visibleKeys.includes(k))
      .map((k) => tabsByKey.get(k))
      .filter((t): t is TTabItem => Boolean(t));
  }, [order, visibleKeys, tabsByKey]);

  const hiddenTabs = useMemo(() => {
    return order
      .filter((k) => hiddenKeys.includes(k))
      .map((k) => tabsByKey.get(k))
      .filter((t): t is TTabItem => Boolean(t));
  }, [order, hiddenKeys, tabsByKey]);

  return {
    containerRef,
    measureRefs,
    moreMeasureRef,

    visibleTabs,
    hiddenTabs,
    visibleKeys,
    hiddenKeys,
    order,
    selectFromDropdown,

    gapX,
    reserveMoreAlways,
  };
};
