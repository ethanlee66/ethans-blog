import { useEffect, useRef } from "react";
import type { FieldMode } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";

export interface FieldTelemetry {
  x: number | null;
  y: number | null;
  cols: number;
  rows: number;
  active: boolean;
}

interface InteractiveFieldCanvasProps {
  mode: FieldMode;
  theme: ThemeMode;
  onTelemetry?: (info: FieldTelemetry) => void;
}

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  strength: number;
}

interface NodeState {
  angle: number;
  energy: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
}

export function InteractiveFieldCanvas({
  mode,
  theme,
  onTelemetry,
}: InteractiveFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const spacing = 28;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let nodes: NodeState[] = [];
    let rafId: number | null = null;
    let pointer = { x: -999, y: -999, active: false };
    const pulses: PulseWave[] = [];

    const readPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        grid: styles.getPropertyValue("--field-grid").trim(),
        vector: styles.getPropertyValue("--field-vector").trim(),
        active: styles.getPropertyValue("--field-active").trim(),
      };
    };

    let palette = readPalette();

    const emitTelemetry = () => {
      telemetryRef.current?.({
        x: pointer.active ? Math.round(pointer.x) : null,
        y: pointer.active ? Math.round(pointer.y) : null,
        cols,
        rows,
        active: pointer.active,
      });
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / spacing) + 1;
      rows = Math.ceil(height / spacing) + 1;
      nodes = Array.from({ length: cols * rows }, () => ({
        angle: -0.35,
        energy: 0,
        dx: 0,
        dy: 0,
        vx: 0,
        vy: 0,
      }));
      palette = readPalette();
      emitTelemetry();
      drawFrame();
    };

    const drawFrame = (): boolean => {
      ctx.clearRect(0, 0, width, height);

      let maxMotion = 0;

      for (let p = pulses.length - 1; p >= 0; p--) {
        pulses[p].radius += 8;
        pulses[p].strength *= 0.93;
        if (pulses[p].strength < 0.02 || pulses[p].radius > Math.hypot(width, height)) {
          pulses.splice(p, 1);
        } else {
          maxMotion = Math.max(maxMotion, pulses[p].strength);
        }
      }

      const influenceRadius = 185;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const node = nodes[idx];
          const baseX = offsetX + c * spacing;
          const baseY = offsetY + r * spacing;

          let targetAngle = -0.35 + (c * 0.018 - r * 0.014);
          let targetEnergy = 0;
          let targetDx = 0;
          let targetDy = 0;

          if (mode !== "still" && !reducedMotion) {
            if (pointer.active) {
              const pdx = pointer.x - baseX;
              const pdy = pointer.y - baseY;
              const dist = Math.hypot(pdx, pdy);
              if (dist < influenceRadius && dist > 0.1) {
                const influence = 1 - dist / influenceRadius;
                const eased = influence * influence;
                targetEnergy = Math.max(targetEnergy, eased);
                targetAngle = Math.atan2(pdy, pdx);
                if (mode === "gravity") {
                  const pull = eased * 18;
                  targetDx += (pdx / dist) * pull;
                  targetDy += (pdy / dist) * pull;
                }
              }
            }

            for (const pulse of pulses) {
              const pdx = baseX - pulse.x;
              const pdy = baseY - pulse.y;
              const dist = Math.hypot(pdx, pdy);
              const band = Math.abs(dist - pulse.radius);
              if (band < 48 && dist > 0.1) {
                const wave = (1 - band / 48) * pulse.strength;
                targetEnergy = Math.max(targetEnergy, wave);
                targetAngle = Math.atan2(pdy, pdx);
                if (mode === "gravity") {
                  targetDx += (pdx / dist) * wave * 16;
                  targetDy += (pdy / dist) * wave * 16;
                }
              }
            }
          }

          const angleDiff = Math.atan2(
            Math.sin(targetAngle - node.angle),
            Math.cos(targetAngle - node.angle)
          );
          node.angle += angleDiff * 0.16;
          node.energy += (targetEnergy - node.energy) * 0.14;

          if (mode === "gravity") {
            const ax = (targetDx - node.dx) * 0.22 - node.vx * 0.26;
            const ay = (targetDy - node.dy) * 0.22 - node.vy * 0.26;
            node.vx += ax;
            node.vy += ay;
            node.dx += node.vx;
            node.dy += node.vy;
            maxMotion = Math.max(
              maxMotion,
              Math.abs(node.dx) * 0.05,
              Math.abs(node.dy) * 0.05,
              Math.abs(node.vx) * 0.2,
              Math.abs(node.vy) * 0.2
            );
          } else {
            node.dx = 0;
            node.dy = 0;
            node.vx = 0;
            node.vy = 0;
          }

          maxMotion = Math.max(maxMotion, Math.abs(angleDiff) * 0.25, node.energy);

          const x = baseX + node.dx;
          const y = baseY + node.dy;

          if (mode === "gravity") {
            const radius = 1.45 + node.energy * 2.2;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = node.energy > 0.16 ? palette.active : palette.vector;
            ctx.globalAlpha = node.energy > 0.16 ? 0.45 + node.energy * 0.55 : 0.48;
            ctx.fill();
          } else if (mode === "ripple") {
            const dotR = 1.4 + node.energy * 4.2;
            ctx.beginPath();
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
            ctx.fillStyle = node.energy > 0.16 ? palette.active : palette.grid;
            ctx.globalAlpha = node.energy > 0.16 ? 0.38 + node.energy * 0.62 : 0.72;
            ctx.fill();
          } else {
            const len = mode === "still" ? 6 : 6 + node.energy * 10;
            const cos = Math.cos(node.angle);
            const sin = Math.sin(node.angle);
            ctx.beginPath();
            ctx.moveTo(x - cos * len * 0.5, y - sin * len * 0.5);
            ctx.lineTo(x + cos * len * 0.5, y + sin * len * 0.5);
            ctx.lineWidth = node.energy > 0.18 ? 1.55 : 1;
            ctx.strokeStyle = node.energy > 0.18 ? palette.active : palette.vector;
            ctx.globalAlpha = node.energy > 0.18 ? 0.42 + node.energy * 0.58 : 0.52;
            ctx.stroke();
          }
        }
      }

      if (mode === "gravity") {
        ctx.lineWidth = 0.8;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const idx = r * cols + c;
            const n = nodes[idx];
            if (n.energy < 0.08) continue;
            const x1 = offsetX + c * spacing + n.dx;
            const y1 = offsetY + r * spacing + n.dy;

            if (c + 1 < cols) {
              const right = nodes[idx + 1];
              const x2 = offsetX + (c + 1) * spacing + right.dx;
              const y2 = offsetY + r * spacing + right.dy;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.strokeStyle = palette.active;
              ctx.globalAlpha = Math.min(0.45, (n.energy + right.energy) * 0.35);
              ctx.stroke();
            }

            if (r + 1 < rows) {
              const down = nodes[idx + cols];
              const x2 = offsetX + c * spacing + down.dx;
              const y2 = offsetY + (r + 1) * spacing + down.dy;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.strokeStyle = palette.active;
              ctx.globalAlpha = Math.min(0.45, (n.energy + down.energy) * 0.35);
              ctx.stroke();
            }
          }
        }
      }

      ctx.globalAlpha = 1;
      return maxMotion > 0.008 || pulses.length > 0;
    };

    const schedule = () => {
      if (rafId !== null || reducedMotion || mode === "still") return;
      const tick = () => {
        const keepRunning = drawFrame();
        if (keepRunning) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
      emitTelemetry();
      schedule();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      emitTelemetry();
      schedule();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (mode === "still" || reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      pulses.push({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        radius: 6,
        strength: 1,
      });
      schedule();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    canvas.addEventListener("pointerdown", handlePointerDown);

    return () => {
      observer.disconnect();
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [mode, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block touch-pan-y cursor-crosshair"
    />
  );
}
