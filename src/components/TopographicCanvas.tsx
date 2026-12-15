import { useEffect, useRef } from "react";
import type { ThemeMode } from "../hooks/useTheme";

export interface TopoTelemetry {
  x: number | null;
  y: number | null;
  elevation: number | null;
  levels: number;
  active: boolean;
}

interface TopographicCanvasProps {
  theme: ThemeMode;
  onTelemetry?: (info: TopoTelemetry) => void;
}

interface SeismicWave {
  x: number;
  y: number;
  radius: number;
  amplitude: number;
}

// 16 种 Marching Squares 边段连接表（边编号：0=上, 1=右, 2=下, 3=左）
const MS_SEGMENTS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [],
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[0, 1]],
  [
    [0, 3],
    [1, 2],
  ],
  [[0, 2]],
  [[0, 3]],
  [[0, 3]],
  [[0, 2]],
  [
    [0, 1],
    [2, 3],
  ],
  [[0, 1]],
  [[3, 1]],
  [[2, 1]],
  [[3, 2]],
  [],
];

const ISO_LEVELS = [-0.62, -0.42, -0.22, -0.02, 0.18, 0.38, 0.58, 0.78, 0.98];

function baseTerrain(nx: number, ny: number): number {
  const ridgeA = Math.sin(nx * 2.9 + ny * 1.45) * 0.36;
  const ridgeB = Math.cos(nx * 1.65 - ny * 2.85 + 0.7) * 0.28;
  const ridgeC = Math.sin((nx * 0.9 + ny * 1.1) * 4.2) * 0.12;
  const basin = Math.exp(-((nx - 0.72) ** 2 * 3.8 + (ny - 0.42) ** 2 * 5.2)) * 0.48;
  return ridgeA + ridgeB + ridgeC + basin;
}

function interpEdge(
  edge: number,
  x: number,
  y: number,
  cell: number,
  tl: number,
  tr: number,
  br: number,
  bl: number,
  iso: number
): [number, number] {
  const ratio = (a: number, b: number): number => {
    const denom = b - a;
    if (Math.abs(denom) < 1e-6) return 0.5;
    return Math.min(1, Math.max(0, (iso - a) / denom));
  };

  switch (edge) {
    case 0:
      return [x + ratio(tl, tr) * cell, y];
    case 1:
      return [x + cell, y + ratio(tr, br) * cell];
    case 2:
      return [x + ratio(bl, br) * cell, y + cell];
    default:
      return [x, y + ratio(tl, bl) * cell];
  }
}

export function TopographicCanvas({ theme, onTelemetry }: TopographicCanvasProps) {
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
    const cell = 18;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let staticField = new Float32Array(0);
    let currentField = new Float32Array(0);
    let rafId: number | null = null;

    const pointer = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      strength: 0,
      active: false,
    };

    const waves: SeismicWave[] = [];

    const readPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        minor: styles.getPropertyValue("--field-grid").trim(),
        major: styles.getPropertyValue("--field-vector").trim(),
        active: styles.getPropertyValue("--field-active").trim(),
      };
    };

    let palette = readPalette();

    const sampleElevationAt = (px: number, py: number): number => {
      if (width <= 0 || height <= 0) return 0;
      const base = baseTerrain(px / width, py / height);
      return base + pointer.strength * 0.62;
    };

    const emitTelemetry = () => {
      telemetryRef.current?.({
        x: pointer.active ? Math.round(pointer.targetX) : null,
        y: pointer.active ? Math.round(pointer.targetY) : null,
        elevation: pointer.active
          ? Number(sampleElevationAt(pointer.targetX, pointer.targetY).toFixed(2))
          : null,
        levels: ISO_LEVELS.length,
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

      cols = Math.ceil(width / cell) + 2;
      rows = Math.ceil(height / cell) + 2;
      staticField = new Float32Array(cols * rows);
      currentField = new Float32Array(cols * rows);

      for (let r = 0; r < rows; r++) {
        const ny = (r * cell) / height;
        for (let c = 0; c < cols; c++) {
          const nx = (c * cell) / width;
          staticField[r * cols + c] = baseTerrain(nx, ny);
        }
      }

      palette = readPalette();
      emitTelemetry();
      drawFrame();
    };

    const drawFrame = (): boolean => {
      ctx.clearRect(0, 0, width, height);

      const targetStrength = pointer.active && !reducedMotion ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * 0.14;
      pointer.x += (pointer.targetX - pointer.x) * 0.18;
      pointer.y += (pointer.targetY - pointer.y) * 0.18;

      for (let w = waves.length - 1; w >= 0; w--) {
        waves[w].radius += 7.5;
        waves[w].amplitude *= 0.945;
        if (waves[w].amplitude < 0.015 || waves[w].radius > Math.hypot(width, height) + 120) {
          waves.splice(w, 1);
        }
      }

      const pointerSigma2 = 2 * 145 * 145;
      const hasPointer = pointer.strength > 0.004;
      const hasWaves = waves.length > 0;

      for (let r = 0; r < rows; r++) {
        const py = r * cell;
        const rowOffset = r * cols;
        for (let c = 0; c < cols; c++) {
          const px = c * cell;
          let value = staticField[rowOffset + c];

          if (hasPointer) {
            const dx = px - pointer.x;
            const dy = py - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < pointerSigma2 * 4) {
              value += Math.exp(-d2 / pointerSigma2) * 0.62 * pointer.strength;
            }
          }

          if (hasWaves) {
            for (const wave of waves) {
              const dist = Math.hypot(px - wave.x, py - wave.y);
              const delta = dist - wave.radius;
              if (Math.abs(delta) < 76) {
                const env = Math.exp(-(delta * delta) / (2 * 24 * 24));
                value += Math.cos(delta * 0.11) * env * wave.amplitude;
              }
            }
          }

          currentField[rowOffset + c] = value;
        }
      }

      for (let l = 0; l < ISO_LEVELS.length; l++) {
        const iso = ISO_LEVELS[l];
        const isPeakContour = l >= ISO_LEVELS.length - 2;
        const isIndexContour = l % 3 === 0;

        ctx.beginPath();
        for (let r = 0; r < rows - 1; r++) {
          const y = r * cell;
          const row0 = r * cols;
          const row1 = (r + 1) * cols;

          for (let c = 0; c < cols - 1; c++) {
            const tl = currentField[row0 + c];
            const tr = currentField[row0 + c + 1];
            const br = currentField[row1 + c + 1];
            const bl = currentField[row1 + c];

            const mask =
              (tl >= iso ? 8 : 0) |
              (tr >= iso ? 4 : 0) |
              (br >= iso ? 2 : 0) |
              (bl >= iso ? 1 : 0);

            const segs = MS_SEGMENTS[mask];
            if (segs.length === 0) continue;

            const x = c * cell;
            for (const [e0, e1] of segs) {
              const [x0, y0] = interpEdge(e0, x, y, cell, tl, tr, br, bl, iso);
              const [x1, y1] = interpEdge(e1, x, y, cell, tl, tr, br, bl, iso);
              ctx.moveTo(x0, y0);
              ctx.lineTo(x1, y1);
            }
          }
        }

        if (isPeakContour) {
          ctx.strokeStyle = palette.active;
          ctx.lineWidth = l === ISO_LEVELS.length - 1 ? 1.45 : 1.15;
          ctx.globalAlpha = 0.45 + pointer.strength * 0.45;
        } else if (isIndexContour) {
          ctx.strokeStyle = palette.major;
          ctx.lineWidth = 1.1;
          ctx.globalAlpha = 0.65;
        } else {
          ctx.strokeStyle = palette.minor;
          ctx.lineWidth = 0.85;
          ctx.globalAlpha = 0.85;
        }
        ctx.stroke();
      }

      if (hasPointer) {
        const cross = 6;
        ctx.beginPath();
        ctx.moveTo(pointer.x - cross, pointer.y);
        ctx.lineTo(pointer.x + cross, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - cross);
        ctx.lineTo(pointer.x, pointer.y + cross);
        ctx.strokeStyle = palette.active;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.7 * pointer.strength;
        ctx.stroke();
      }

      ctx.globalAlpha = 1;

      const pointerSettled =
        Math.abs(targetStrength - pointer.strength) < 0.004 &&
        Math.hypot(pointer.targetX - pointer.x, pointer.targetY - pointer.y) < 0.4;

      return !pointerSettled || waves.length > 0;
    };

    const schedule = () => {
      if (rafId !== null || reducedMotion) return;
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
      const nx = event.clientX - rect.left;
      const ny = event.clientY - rect.top;
      if (!pointer.active) {
        pointer.x = nx;
        pointer.y = ny;
      }
      pointer.targetX = nx;
      pointer.targetY = ny;
      pointer.active = true;
      emitTelemetry();
      schedule();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      emitTelemetry();
      schedule();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      waves.push({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        radius: 10,
        amplitude: 0.45,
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
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block touch-pan-y cursor-crosshair"
    />
  );
}
