import type { JSX, ReactNode } from "react";

export type BranchedMenuItem = {
  label: ReactNode;
  value?: string;
  icon?: ReactNode;
  children?: { value: string; label: ReactNode; icon?: ReactNode }[];
};

export type BranchedMenuProps = {
  items?: BranchedMenuItem[];
  defaultOpen?: number | number[];
  defaultActive?: string;
  onSelect?: (value: string, item: BranchedMenuItem) => void;
  onToggle?: (index: number, open: boolean) => void;
  color?: string;
  accentColor?: string;
  lineColor?: string;
  width?: number;
  rowHeight?: number;
  indent?: number;
  trunk?: number;
  radius?: number;
  lineWidth?: number;
  fontSize?: number;
  drawDuration?: number;
  foldDuration?: number;
  className?: string;
};

declare function BranchedMenu(props: BranchedMenuProps): JSX.Element;
export default BranchedMenu;
