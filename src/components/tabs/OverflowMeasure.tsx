import { Button } from "@/components/ui/button";

import type {
  TRenderMoreArgs,
  TRenderTabArgs,
  TTabItem,
} from "@/types/Tabs.type";

type Props = {
  order: string[];
  tabs: TTabItem[];
  measureRefs: React.RefObject<Record<string, HTMLDivElement | null>>;
  moreMeasureRef: React.RefObject<HTMLDivElement | null>;
  gapPx: number;
  renderTab?: (args: TRenderTabArgs) => React.ReactNode;
  renderMoreButton?: (args: TRenderMoreArgs) => React.ReactNode;
};

const OverflowMeasure = ({
  order,
  tabs,
  measureRefs,
  moreMeasureRef,
  gapPx,
  renderTab,
  renderMoreButton,
}: Props) => {
  /**
   * Build a fast lookup map to avoid repeated `find(...)` calls.
   * Also allows safe null-guarding when the tabs list changes.
   */
  const tabsByKey = new Map(tabs.map((t) => [t.key, t] as const));

  /**
   * Use a "max possible" hidden count for measurement so the "More" button width
   * doesn't jump when the badge grows (e.g. 9 -> 10 -> 100).
   */
  const measureHiddenCount = tabs.length;

  return (
    <div
      aria-hidden
      className="absolute top-0 left-0 h-0 overflow-hidden opacity-0"
    >
      <div className="flex items-center" style={{ gap: `${gapPx}px` }}>
        {order.map((key) => {
          const currentTab = tabsByKey.get(key);
          if (!currentTab) return null;

          return (
            <div
              key={`m-${currentTab.key}`}
              ref={(el: HTMLDivElement | null) => {
                // Important: clean up stale refs on unmount / key removal
                if (el) measureRefs.current[currentTab.key] = el;
                else delete measureRefs.current[currentTab.key];
              }}
              className="inline-block"
            >
              {renderTab ? (
                renderTab({
                  tab: currentTab,
                  active: false,
                  buttonProps: {
                    type: "button",
                    onClick: undefined,
                    "aria-selected": false,
                    role: "tab",
                  },
                })
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground h-9 rounded-none border-b-2 border-transparent px-3 whitespace-nowrap"
                >
                  {currentTab.label}
                </Button>
              )}
            </div>
          );
        })}

        <div ref={moreMeasureRef} className="inline-block">
          {renderMoreButton ? (
            renderMoreButton({
              hiddenCount: measureHiddenCount,
              buttonProps: { type: "button", "aria-label": "More tabs" },
            })
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground h-9 rounded-none border-b-2 border-transparent px-3 whitespace-nowrap"
            >
              More
              <span className="bg-muted text-foreground ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium">
                {measureHiddenCount}
              </span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OverflowMeasure;
