import { Fragment } from "react";

import { cn } from "@/lib/utils";

import OverflowMeasure from "@/components/tabs/OverflowMeasure";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useOverflowTabs } from "@/hooks/useOverflowTabs";

import type {
  TRenderDropdownContentArgs,
  TRenderDropdownItemArgs,
  TRenderMoreArgs,
  TRenderOverflowArgs,
  TRenderTabArgs,
  TTabItem,
} from "@/types/Tabs.type";

type Props = {
  /**
   * Full list of tabs (source of truth). Order can be changed by the overflow
   * behavior if swapOnDropdown is enabled.
   */
  tabs: TTabItem[];

  /**
   * Currently active tab key.
   * Used for aria-selected and (optionally) forcing the active tab to stay visible.
   */
  activeKey: string;

  /**
   * Called when the user selects a tab (either visible or from the overflow menu).
   */
  onChange: (key: string) => void;

  /**
   * Optional className overrides for the outer wrapper and the tabs row.
   */
  containerClassName?: string;
  tabsClassName?: string;

  /**
   * Horizontal spacing between adjacent tabs (in px).
   * Must match the visual gap used in the flex row.
   */
  gapX?: number;

  /**
   * If true, always reserve space for the "More" trigger so the layout doesn't jump.
   * If false, reserve space only when there is actual overflow.
   */
  reserveMoreAlways?: boolean;

  /**
   * If true, selecting a tab from the dropdown swaps it into the visible area
   * (typically swapping with the last visible tab).
   */
  swapOnDropdown?: boolean;

  /**
   * If true, ensures active tab is visible when possible by evicting other tabs
   * into the overflow list until active tab fits.
   */
  forceSelectedVisible?: boolean;

  /**
   * Render custom tab button.
   * Receives `buttonProps` which must be spread onto your clickable element.
   */
  renderTab?: (args: TRenderTabArgs) => React.ReactNode;

  /**
   * Render custom "More" trigger button.
   * Receives `buttonProps` which must be spread onto your clickable element.
   */
  renderMoreButton?: (args: TRenderMoreArgs) => React.ReactNode;

  /**
   * Fully custom overflow renderer (instead of the default DropdownMenu).
   * Useful if you want a different menu system or custom positioning.
   */
  renderOverflow?: (args: TRenderOverflowArgs) => React.ReactNode;

  /**
   * Custom renderer for dropdown menu content (shadcn DropdownMenuContent).
   */
  renderDropdownContent?: (args: TRenderDropdownContentArgs) => React.ReactNode;

  /**
   * Custom renderer for each dropdown item.
   */
  renderDropdownItem?: (args: TRenderDropdownItemArgs) => React.ReactNode;
};

/**
 * OverflowTabs
 *
 * A tab bar that automatically moves non-fitting tabs into an overflow menu ("More").
 *
 * How it works:
 * 1) Visible row renders only the currently visible tabs.
 * 2) OverflowMeasure renders the *same tabs* offscreen (hidden) to measure their widths.
 * 3) useOverflowTabs uses:
 *    - container width
 *    - measured tab widths
 *    - gapX
 *    - measured "More" width
 *    to compute `visibleTabs` and `hiddenTabs`.
 *
 * Why an offscreen measurement layer?
 * - We need accurate pixel widths before deciding which tabs can fit.
 * - CSS-only solutions don't handle "reserve more", "force active visible", and "swap on select" reliably.
 */
const OverflowTabs = ({
  tabs,
  activeKey,
  onChange,
  containerClassName = "",
  tabsClassName = "",
  gapX = 16,
  reserveMoreAlways = true,
  swapOnDropdown = true,
  forceSelectedVisible = true,
  renderTab,
  renderMoreButton,
  renderOverflow,
  renderDropdownContent,
  renderDropdownItem,
}: Props) => {
  /**
   * useOverflowTabs is responsible for:
   * - measuring container width
   * - reading measured widths from OverflowMeasure (via refs)
   * - computing which tabs are visible/hidden
   * - handling dropdown selection (swap or plain select)
   */
  const {
    containerRef,
    measureRefs,
    moreMeasureRef,
    visibleTabs,
    hiddenTabs,
    order,
    selectFromDropdown,
    reserveMoreAlways: reserve,
  } = useOverflowTabs(tabs, activeKey, onChange, {
    gapX,
    reserveMoreAlways,
    swapOnDropdown,
    forceSelectedVisible,
  });

  /**
   * Show the "More" trigger if:
   * - there are hidden tabs
   * - OR we intentionally reserve the "More" slot (layout stability)
   */
  const shouldShowMore = hiddenTabs.length > 0 || reserve;

  /**
   * Default props passed to the "More" trigger.
   * If you provide renderMoreButton/renderOverflow, you should spread these onto the trigger element.
   */
  const triggerDefaultProps: React.ButtonHTMLAttributes<HTMLButtonElement> = {
    type: "button",
    "aria-label": "More tabs",
  };

  return (
    <div
      className={cn(
        /**
         * overflow-visible + padding prevents edge clipping (focus rings, borders, shadows)
         * when the tabs sit near the container edges.
         */
        "relative w-full min-w-0 overflow-visible px-2",
        containerClassName,
      )}
    >
      <div
        /**
         * This is the element whose width we measure (clientWidth).
         * Changing its width triggers recalc via ResizeObserver in the hook.
         */
        ref={containerRef}
        role="tablist"
        className={cn("flex min-w-0 justify-start px-1", tabsClassName)}
        style={{ gap: `${gapX ?? 0}px` }}
      >
        {/* Visible tabs */}
        {visibleTabs.map((visibleTab) => {
          /**
           * Common accessibility + click props.
           * renderTab must spread these onto its button element.
           */
          const common: React.ButtonHTMLAttributes<HTMLButtonElement> = {
            type: "button",
            role: "tab",
            "aria-selected": activeKey === visibleTab.key,
            onClick: () => onChange(visibleTab.key),
          };

          // Custom tab renderer
          if (renderTab) {
            return (
              <Fragment key={visibleTab.key}>
                {renderTab({
                  tab: visibleTab,
                  active: activeKey === visibleTab.key,
                  buttonProps: common,
                })}
              </Fragment>
            );
          }

          // Default tab renderer (shadcn Button styled like a tab)
          return (
            <Button
              key={visibleTab.key}
              {...common}
              variant="ghost"
              size="sm"
              className={cn(
                "h-9 rounded-none border-b-2 px-3 whitespace-nowrap",
                activeKey === visibleTab.key
                  ? "border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground hover:border-border border-transparent",
              )}
            >
              {visibleTab.label}
            </Button>
          );
        })}

        {/* Overflow trigger + dropdown */}
        {shouldShowMore &&
          (renderOverflow ? (
            /**
             * Fully custom overflow rendering. You get:
             * - hiddenTabs
             * - triggerProps
             * - select(key)
             * - hiddenCount
             */
            <Fragment>
              {renderOverflow({
                hiddenTabs,
                triggerProps: triggerDefaultProps,
                select: (key) => selectFromDropdown(key),
                hiddenCount: hiddenTabs.length,
              })}
            </Fragment>
          ) : (
            /**
             * Default overflow UI: shadcn DropdownMenu
             */
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                {renderMoreButton ? (
                  /**
                   * Custom "More" button renderer. Must spread `buttonProps`.
                   */
                  (renderMoreButton({
                    hiddenCount: hiddenTabs.length,
                    buttonProps: triggerDefaultProps,
                  }) as React.ReactElement)
                ) : (
                  /**
                   * Default "More" trigger button.
                   * Note: we show a badge only if there is actual overflow.
                   */
                  <Button {...triggerDefaultProps} variant="ghost" size="sm">
                    More
                    {hiddenTabs.length > 0 && (
                      <span className="bg-muted text-foreground ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium">
                        {hiddenTabs.length}
                      </span>
                    )}
                  </Button>
                )}
              </DropdownMenuTrigger>

              {/* Dropdown content renders only when there are hidden tabs */}
              {hiddenTabs.length > 0 &&
                (renderDropdownContent ? (
                  <Fragment>
                    {renderDropdownContent({
                      hiddenTabs,
                      select: (key) => selectFromDropdown(key),
                      hiddenCount: hiddenTabs.length,
                    })}
                  </Fragment>
                ) : (
                  <DropdownMenuContent align="end" className="min-w-48">
                    {hiddenTabs.map((hiddenTab) =>
                      renderDropdownItem ? (
                        <Fragment key={`overflow-${hiddenTab.key}`}>
                          {renderDropdownItem({
                            tab: hiddenTab,
                            select: (key) => selectFromDropdown(key),
                          })}
                        </Fragment>
                      ) : (
                        <DropdownMenuItem
                          key={`overflow-${hiddenTab.key}`}
                          onClick={() => selectFromDropdown(hiddenTab.key)}
                          className="cursor-pointer whitespace-nowrap"
                        >
                          {hiddenTab.label}
                        </DropdownMenuItem>
                      ),
                    )}
                  </DropdownMenuContent>
                ))}
            </DropdownMenu>
          ))}
      </div>

      {/* Hidden measurement layer: provides per-tab + "More" widths to the hook */}
      <OverflowMeasure
        order={order}
        tabs={tabs}
        measureRefs={measureRefs}
        moreMeasureRef={moreMeasureRef}
        gapPx={gapX}
        renderTab={renderTab}
        renderMoreButton={renderMoreButton}
      />
    </div>
  );
};

export default OverflowTabs;
