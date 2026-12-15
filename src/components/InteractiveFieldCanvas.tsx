import { useEffect, useRef } from "react";
import type { FieldMode } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";

interface InteractiveFieldCanvasProps {
  mode: FieldMode;
  theme: ThemeMode;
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
}

export function InteractiveFieldCanvas({ mode, theme }: InteractiveFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const spacing = 30;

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

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / spacing) + 1;
      rows = Math.ceil(height / spacing) + 1;
      nodes = Array.from({ length: cols * rows }, () => ({ angle: -0.35, energy: 0 }));
      palette = readPalette();
      drawFrame();
    };

    const drawFrame = (): boolean => {
      ctx.clearRect(0, 0, width, height);

      let maxMotion = 0;

      for (let p = pulses.length - 1; p >= 0; p--) {
        pulses[p].radius += 7.5;
        pulses[p].strength *= 0.93;
        if (pulses[p].strength < 0.02 || pulses[p].radius > Math.hypot(width, height)) {
          pulses.splice(p, 1);
        } else {
          maxMotion = Math.max(maxMotion, pulses[p].strength);
        }
      }

      const radius = 175;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const node = nodes[idx];
          const x = offsetX + c * spacing;
          const y = offsetY + r * spacing;

          let targetAngle = -0.35 + (c * 0.02 - r * 0.015);
          let targetEnergy = 0;

          if (mode !== "still" && !reducedMotion) {
            if (pointer.active) {
              const dx = pointer.x - x;
              const dy = pointer.y - y;
              const dist = Math.hypot(dx, dy);
              if (dist < radius) {
                const influence = 1 - dist / radius;
                targetEnergy = Math.max(targetEnergy, influence * influence);
                targetAngle = Math.atan2(dy, dx);
              }
            }

            for (const pulse of pulses) {
              const dx = x - pulse.x;
              const dy = y - pulse.y;
              const dist = Math.hypot(dx, dy);
              const band = Math.abs(dist - pulse.radius);
              if (band < 44) {
                const wave = (1 - band / 44) * pulse.strength;
                targetEnergy = Math.max(targetEnergy, wave);
                targetAngle = Math.atan2(dy, dx);
              }
            }
          }

          const angleDiff = Math.atan2(
            Math.sin(targetAngle - node.angle),
            Math.cos(targetAngle - node.angle)
          );
          node.angle += angleDiff * 0.16;
          node.energy += (targetEnergy - node.energy) * 0.14;

          maxMotion = Math.max(maxMotion, Math.abs(angleDiff) * 0.25, node.energy);

          if (mode === "ripple") {
            const dotR = 1.4 + node.energy * 3.8;
            ctx.beginPath();
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
            ctx.fillStyle = node.energy > 0.18 ? palette.active : palette.grid;
            ctx.globalAlpha = node.energy > 0.18 ? 0.35 + node.energy * 0.65 : 0.72;
            ctx.fill();
          } else {
            const len = mode === "still" ? 5.5 : 5.5 + node.energy * 9.5;
            const cos = Math.cos(node.angle);
            const sin = Math.sin(node.angle);
            ctx.beginPath();
            ctx.moveTo(x - cos * len * 0.5, y - sin * len * 0.5);
            ctx.lineTo(x + cos * len * 0.5, y + sin * len * 0.5);
            ctx.lineWidth = node.energy > 0.2 ? 1.45 : 1;
            ctx.strokeStyle = node.energy > 0.2 ? palette.active : palette.vector;
            ctx.globalAlpha = node.energy > 0.2 ? 0.4 + node.energy * 0.6 : 0.52;
            ctx.stroke();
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
      schedule();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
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
