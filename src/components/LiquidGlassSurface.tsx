import type { CSSProperties, ReactNode } from "react";
import { Glass, type GlassOptics } from "@samasante/liquid-glass";
import { cn } from "../utils/cn";

type GlassVariant = "nav" | "panel";

interface LiquidGlassSurfaceProps {
  variant: GlassVariant;
  className?: string;
  innerClassName?: string;
  radius?: number;
  children: ReactNode;
}

const NAV_OPTICS: Partial<GlassOptics> = {
  frost: 2.5,
  saturate: 1.65,
  strength: 0.085,
  depth: 0.42,
  curvature: 0.24,
  bend: 0.85,
  bendWidth: 0.22,
  dispersion: 0.48,
  specular: 1.3,
  sheen: 0.95,
  sheenWidth: 2.2,
  sheenAngle: 128,
  glow: 0.28,
  glowSpread: 0.35,
  brightness: 0.04,
};

const PANEL_OPTICS: Partial<GlassOptics> = {
  frost: 5,
  saturate: 1.5,
  strength: 0.055,
  depth: 0.3,
  curvature: 0.14,
  bend: 0.68,
  bendWidth: 0.14,
  dispersion: 0.36,
  specular: 1.15,
  sheen: 0.85,
  sheenWidth: 2,
  sheenAngle: 132,
  glow: 0.22,
  glowSpread: 0.28,
  brightness: 0.03,
};

const BLOCK_STYLE: CSSProperties = {
  display: "block",
  width: "100%",
};

export function LiquidGlassSurface({
  variant,
  className,
  innerClassName,
  radius,
  children,
}: LiquidGlassSurfaceProps) {
  const isNav = variant === "nav";

  return (
    <Glass
      radius={radius ?? (isNav ? 28 : 24)}
      optics={isNav ? NAV_OPTICS : PANEL_OPTICS}
      style={BLOCK_STYLE}
      className={cn(
        isNav ? "glass-nav-shell" : "glass-panel-shell",
        className
      )}
    >
      <div className={cn("w-full", innerClassName)}>{children}</div>
    </Glass>
  );
}
