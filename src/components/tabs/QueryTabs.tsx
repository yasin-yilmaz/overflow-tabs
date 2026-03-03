import { useMemo, useState } from "react";

import { parseAsStringEnum, useQueryState } from "nuqs";

import OverflowTabs from "@/components/tabs/OverflowTabs";
import { Button } from "@/components/ui/button";

import { TAB_CONTENT } from "@/maps/Content";

import TabsResizeTester from "../TabsResizeTester";

import type { TTabItem } from "@/types/Tabs.type";

type Props = {
  initialTab?: string;
  paramkey?: string;
  tabs?: TTabItem[];
};

const QueryTabs = ({ initialTab = "", paramkey = "tab", tabs = [] }: Props) => {
  const [containerWidth, setContainerWidth] = useState<number | null>(720);

  const keys = useMemo(() => tabs.map((tab) => tab.key), [tabs]);

  const defaultKey = useMemo(() => {
    return keys.includes(initialTab) ? initialTab : keys[0];
  }, [initialTab, keys]);

  const tabParser = useMemo(() => {
    return parseAsStringEnum(keys).withDefault(defaultKey).withOptions({
      history: "replace",
      scroll: false,
      clearOnDefault: true,
    });
  }, [keys, defaultKey]);

  const [activeKey, setActiveKey] = useQueryState(paramkey, tabParser);

  if (!tabs.length) return <p>No tabs...</p>;

  return (
    <div className="mx-auto my-8 w-full space-y-6">
      <TabsResizeTester onWidthChange={setContainerWidth} />

      <div
        className="mx-auto w-full space-y-4"
        style={containerWidth ? { maxWidth: `${containerWidth}px` } : undefined}
      >
        <div className="border-b py-1">
          <OverflowTabs
            tabs={tabs}
            activeKey={activeKey}
            onChange={setActiveKey}
            reserveMoreAlways
            renderTab={({ tab, active, buttonProps }) => (
              <Button
                {...buttonProps}
                variant={active ? "default" : "ghost"}
                size="sm"
                className="h-9 px-3"
              >
                {tab.label}
              </Button>
            )}
            renderMoreButton={({ hiddenCount, buttonProps }) => (
              <Button
                {...buttonProps}
                disabled={hiddenCount === 0}
                variant="outline"
                size="sm"
                className="ml-auto h-9 px-3"
              >
                More {hiddenCount ? `(${hiddenCount})` : ""}
              </Button>
            )}
          />
        </div>

        <div>
          {TAB_CONTENT[activeKey] ?? (
            <div className="text-muted-foreground">
              No content for {activeKey}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QueryTabs;
