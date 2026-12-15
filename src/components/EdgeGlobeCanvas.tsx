import { useEffect, useRef } from "react";
import type { ThemeMode } from "../hooks/useTheme";

interface EdgePop {
  code: string;
  lat: number;
  lon: number;
}

const EDGE_POPS: readonly EdgePop[] = [
  { code: "NRT", lat: 35.68, lon: 139.69 },
  { code: "ICN", lat: 37.56, lon: 126.97 },
  { code: "HKG", lat: 22.32, lon: 114.17 },
  { code: "SIN", lat: 1.35, lon: 103.82 },
  { code: "SYD", lat: -33.86, lon: 151.21 },
  { code: "BOM", lat: 19.08, lon: 72.88 },
  { code: "SFO", lat: 37.77, lon: -122.42 },
  { code: "LAX", lat: 34.05, lon: -118.24 },
  { code: "IAD", lat: 38.9, lon: -77.04 },
  { code: "LHR", lat: 51.5, lon: -0.13 },
  { code: "FRA", lat: 50.11, lon: 8.68 },
  { code: "AMS", lat: 52.37, lon: 4.9 },
];

const EDGE_ARCS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 2],
  [2, 3],
  [0, 3],
  [3, 4],
  [2, 4],
  [3, 5],
  [0, 6],
  [6, 7],
  [6, 8],
  [8, 9],
  [9, 10],
  [9, 11],
  [10, 5],
];

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function latLonToUnit(latDeg: number, lonDeg: number): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: -Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
  };
}

function rotatePoint(p: Vec3, rotY: number, rotX: number): Vec3 {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function interpolateArc3D(a: Vec3, b: Vec3, steps: number, lift: number): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const z = a.z + (b.z - a.z) * t;
    const len = Math.hypot(x, y, z) || 1;
    const arch = 1 + Math.sin(t * Math.PI) * lift;
    pts.push({
      x: (x / len) * arch,
      y: (y / len) * arch,
      z: (z / len) * arch,
    });
  }
  return pts;
}

interface EdgeGlobeCanvasProps {
  theme: ThemeMode;
  activeColo?: string;
}

export function EdgeGlobeCanvas({ theme, activeColo }: EdgeGlobeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeColoRef = useRef(activeColo);
  activeColoRef.current = activeColo;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const popUnits = EDGE_POPS.map((pop) => ({
      ...pop,
      unit: latLonToUnit(pop.lat, pop.lon),
    }));

    const arcPaths = EDGE_ARCS.map(([ia, ib]) => ({
      ia,
      ib,
      points: interpolateArc3D(popUnits[ia].unit, popUnits[ib].unit, 26, 0.14),
    }));

    // 默认面向亚太边缘集群（NRT / HKG / SIN / SYD），若匹配到访客真实节点则微调朝向
    const matchedPop = popUnits.find((p) => p.code === activeColoRef.current);
    const defaultRotY = matchedPop ? (-matchedPop.lon * Math.PI) / 180 + 0.15 : -2.02;
    const defaultRotX = matchedPop ? Math.max(-0.45, Math.min(0.45, (matchedPop.lat * Math.PI) / 180 * 0.5)) : 0.22;

    let width = 0;
    let height = 0;
    let rotY = defaultRotY;
    let rotX = defaultRotX;
    let velY = 0;
    let velX = 0;
    let targetRotX = defaultRotX;
    let dragging = false;
    let hovering = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastFrameTime = performance.now();
    let rafId: number | null = null;
    const autoSpinRadPerSec = -0.14;

    const readPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      return {
        grid: styles.getPropertyValue("--field-grid").trim(),
        major: styles.getPropertyValue("--field-vector").trim(),
        accent: styles.getPropertyValue("--field-active").trim(),
        fg: styles.getPropertyValue("--text-primary").trim(),
        muted: styles.getPropertyValue("--text-muted").trim(),
      };
    };

    let palette = readPalette();

    const getGeometry = () => {
      const isCompact = width < 768;
      const cx = isCompact ? width * 0.78 : width * 0.74;
      const cy = isCompact ? height * 0.44 : height * 0.52;
      const radius = isCompact
        ? Math.min(width * 0.46, height * 0.44)
        : Math.min(width * 0.27, height * 0.44);
      return { cx, cy, radius: Math.max(96, radius) };
    };

    const drawFrame = (now: number): boolean => {
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      ctx.clearRect(0, 0, width, height);

      if (!dragging && !reducedMotion) {
        rotY += velY + (hovering ? autoSpinRadPerSec * 0.35 : autoSpinRadPerSec) * dt;
        if (hovering) {
          rotX += (targetRotX - rotX) * 0.08;
        } else {
          rotX = Math.max(-0.85, Math.min(0.85, rotX + velX));
          rotX += (defaultRotX - rotX) * 0.015;
        }
        velY *= 0.93;
        velX *= 0.93;
      }

      const { cx, cy, radius } = getGeometry();
      const highlightCode = activeColoRef.current;

      // 外轮廓圆环
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = palette.major;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 纬线（-60° ~ +60°）
      for (let lat = -60; lat <= 60; lat += 30) {
        const isEquator = lat === 0;
        let prevVisible = false;
        ctx.beginPath();
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = rotatePoint(latLonToUnit(lat, lon), rotY, rotX);
          const sx = cx + p.x * radius;
          const sy = cy + p.y * radius;
          if (p.z > -0.04) {
            if (!prevVisible) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
            prevVisible = true;
          } else {
            prevVisible = false;
          }
        }
        ctx.strokeStyle = isEquator ? palette.major : palette.grid;
        ctx.globalAlpha = isEquator ? 0.5 : 0.72;
        ctx.lineWidth = isEquator ? 1 : 0.85;
        ctx.stroke();
      }

      // 经线（每 30° 一条）
      for (let lon = 0; lon < 180; lon += 30) {
        let prevVisible = false;
        ctx.beginPath();
        for (let lat = -90; lat <= 90; lat += 5) {
          const p = rotatePoint(latLonToUnit(lat, lon), rotY, rotX);
          const sx = cx + p.x * radius;
          const sy = cy + p.y * radius;
          if (p.z > -0.04) {
            if (!prevVisible) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
            prevVisible = true;
          } else {
            prevVisible = false;
          }
        }
        ctx.strokeStyle = palette.grid;
        ctx.globalAlpha = 0.68;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // 3D 球面大圆飞线
      for (const arc of arcPaths) {
        const isHighlightArc =
          highlightCode !== undefined &&
          (popUnits[arc.ia].code === highlightCode || popUnits[arc.ib].code === highlightCode);

        let drawing = false;
        ctx.beginPath();
        for (const pt of arc.points) {
          const rp = rotatePoint(pt, rotY, rotX);
          const sx = cx + rp.x * radius;
          const sy = cy + rp.y * radius;
          if (rp.z > -0.08) {
            if (!drawing) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
            drawing = true;
          } else {
            drawing = false;
          }
        }
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = isHighlightArc ? 0.82 : 0.4;
        ctx.lineWidth = isHighlightArc ? 1.45 : 1;
        ctx.stroke();
      }

      // 边缘 PoP 节点与标签
      ctx.font = '500 12px ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace';
      for (const pop of popUnits) {
        const rp = rotatePoint(pop.unit, rotY, rotX);
        if (rp.z < -0.04) continue;
        const sx = cx + rp.x * radius;
        const sy = cy + rp.y * radius;
        const depthAlpha = Math.min(1, 0.35 + rp.z * 0.7);
        const isLive = pop.code === highlightCode;

        if (isLive) {
          ctx.beginPath();
          ctx.arc(sx, sy, 7, 0, Math.PI * 2);
          ctx.strokeStyle = palette.accent;
          ctx.globalAlpha = 0.45 * depthAlpha;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(sx, sy, isLive ? 3.5 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = 0.95 * depthAlpha;
        ctx.fill();

        if (rp.z > 0.16) {
          ctx.fillStyle = isLive ? palette.fg : palette.muted;
          ctx.globalAlpha = (isLive ? 0.95 : 0.78) * depthAlpha;
          ctx.fillText(pop.code, sx + 7, sy + 4);
        }
      }

      ctx.globalAlpha = 1;

      return !reducedMotion && !document.hidden;
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId !== null || reducedMotion || document.hidden) return;
      lastFrameTime = performance.now();
      const tick = (now: number) => {
        const keepRunning = drawFrame(now);
        if (keepRunning) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      palette = readPalette();
      drawFrame(performance.now());
      schedule();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (reducedMotion) return;
      dragging = true;
      velY = 0;
      velX = 0;
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      schedule();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (reducedMotion) return;
      if (dragging) {
        const dx = event.clientX - lastDragX;
        const dy = event.clientY - lastDragY;
        lastDragX = event.clientX;
        lastDragY = event.clientY;
        velY = dx * 0.0075;
        velX = dy * 0.0055;
        rotY += velY;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + velX));
        schedule();
        return;
      }

      hovering = true;
      const rect = canvas.getBoundingClientRect();
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetRotX = Math.max(-0.6, Math.min(0.6, defaultRotX + ny * 0.36));
      schedule();
    };

    const handlePointerLeave = () => {
      hovering = false;
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      schedule();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        schedule();
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerUp);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopLoop();
    };
  }, [theme, activeColo]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
    />
  );
}
