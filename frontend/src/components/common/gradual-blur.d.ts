import type { CSSProperties, FC } from "react";

type GradualBlurPosition = "top" | "bottom" | "left" | "right";
type GradualBlurCurve =
  "linear" | "bezier" | "ease-in" | "ease-out" | "ease-in-out";

export interface GradualBlurProps {
  position?: GradualBlurPosition;
  target?: "parent" | "page";
  height?: string | number;
  width?: string | number;
  strength?: number;
  layers?: number;
  curve?: GradualBlurCurve;
  exponential?: boolean;
  opacity?: number;
  saturation?: number;
  tint?: string;
  autoHide?: boolean;
  container?: string | Element | { current: Element | null };
  hoverIntensity?: number;
  duration?: number | string;
  easing?: string;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
}

declare const GradualBlur: FC<GradualBlurProps>;

export default GradualBlur;
