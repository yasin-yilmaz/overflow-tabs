export type TTabItem = { id: number; key: string; label: string };

export type TRenderTabArgs = {
  tab: TTabItem;
  active: boolean;
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
};

export type TRenderMoreArgs = {
  hiddenCount: number;
  buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
};

export type TRenderOverflowArgs = {
  hiddenTabs: TTabItem[];
  triggerProps: React.ButtonHTMLAttributes<HTMLButtonElement>;
  select: (key: string) => void;
  hiddenCount: number;
};

export type TRenderDropdownContentArgs = {
  hiddenTabs: TTabItem[];
  select: (key: string) => void;
  hiddenCount: number;
};

export type TRenderDropdownItemArgs = {
  tab: TTabItem;
  select: (key: string) => void;
};
