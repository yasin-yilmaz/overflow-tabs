import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";

type Props = {
  defaultWidth?: number;
  min?: number;
  max?: number;
  step?: number;
  onWidthChange: (width: number | null) => void;
};

const TabsResizeTester = ({
  defaultWidth = 720,
  min = 320,
  max = 1400,
  step = 10,
  onWidthChange,
}: Props) => {
  const [width, setWidth] = useState<number>(defaultWidth);
  const [auto, setAuto] = useState<boolean>(false);

  const handleSlider = (value: number[]) => {
    const next = value[0] ?? defaultWidth;
    setWidth(next);
    onWidthChange(next);
  };

  const handleAuto = (checked: boolean | "indeterminate") => {
    const isAuto = checked === true;
    setAuto(isAuto);
    onWidthChange(isAuto ? null : width);
  };

  return (
    <div className="bg-background mx-auto max-w-3xl rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="text-sm font-medium">
          Container width:{" "}
          <span className="tabular-nums">{auto ? "Auto" : `${width}px`}</span>
        </div>

        <div className="ml-auto flex items-center gap-2 text-sm">
          <Checkbox
            id="auto-width"
            checked={auto}
            onCheckedChange={handleAuto}
          />
          <label htmlFor="auto-width" className="cursor-pointer select-none">
            Auto
          </label>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Slider
          value={[width]}
          min={min}
          max={max}
          step={step}
          disabled={auto}
          onValueChange={handleSlider}
        />
        <div className="text-muted-foreground w-16 text-right text-xs tabular-nums">
          {width}px
        </div>
      </div>
    </div>
  );
};

export default TabsResizeTester;
