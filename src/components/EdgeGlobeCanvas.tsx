import { useEffect, useRef } from "react";
import type { ThemeMode } from "../hooks/useTheme";

interface WorldCity {
  name: string;
  timeZone: string;
  lat: number;
  lon: number;
}

const WORLD_CITIES: readonly WorldCity[] = [
  { name: "上海", timeZone: "Asia/Shanghai", lat: 31.23, lon: 121.47 },
  { name: "东京", timeZone: "Asia/Tokyo", lat: 35.68, lon: 139.69 },
  { name: "新加坡", timeZone: "Asia/Singapore", lat: 1.35, lon: 103.82 },
  { name: "悉尼", timeZone: "Australia/Sydney", lat: -33.86, lon: 151.21 },
  { name: "迪拜", timeZone: "Asia/Dubai", lat: 25.2, lon: 55.27 },
  { name: "伦敦", timeZone: "Europe/London", lat: 51.5, lon: -0.13 },
  { name: "纽约", timeZone: "America/New_York", lat: 40.71, lon: -74.0 },
  { name: "旧金山", timeZone: "America/Los_Angeles", lat: 37.77, lon: -122.42 },
  { name: "圣保罗", timeZone: "America/Sao_Paulo", lat: -23.55, lon: -46.63 },
];

const CITY_ARCS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 1],
  [6, 8],
  [5, 8],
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

function formatCityTime(timeZone: string, date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return "--:--";
  }
}

interface EdgeGlobeCanvasProps {
  theme: ThemeMode;
}

export function EdgeGlobeCanvas({ theme }: EdgeGlobeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const cityNodes = WORLD_CITIES.map((city) => ({
      ...city,
      unit: latLonToUnit(city.lat, city.lon),
      isLocal: city.timeZone === localTimeZone,
      timeText: formatCityTime(city.timeZone, new Date()),
    }));

    const refreshClocks = () => {
      const now = new Date();
      for (const node of cityNodes) {
        node.timeText = formatCityTime(node.timeZone, now);
      }
    };

    const clockTimer = window.setInterval(refreshClocks, 15000);

    const arcPaths = CITY_ARCS.map(([ia, ib]) => ({
      ia,
      ib,
      points: interpolateArc3D(cityNodes[ia].unit, cityNodes[ib].unit, 26, 0.08),
    }));

    const localCity = cityNodes.find((c) => c.isLocal);
    const defaultRotY = localCity ? (-localCity.lon * Math.PI) / 180 + 0.15 : -2.05;
    const defaultRotX = localCity
      ? Math.max(-0.4, Math.min(0.4, ((localCity.lat * Math.PI) / 180) * 0.45))
      : 0.22;

    let width = 0;
    let height = 0;
    let rotY = defaultRotY;
    let rotX = defaultRotX;
    let velY = 0;
    let velX = 0;
    let dragging = false;
    let hovering = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastDragTime = 0;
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
        sheenTop: styles.getPropertyValue("--globe-sheen-top").trim(),
        sheenMid: styles.getPropertyValue("--globe-sheen-mid").trim(),
        sheenEdge: styles.getPropertyValue("--globe-sheen-edge").trim(),
        sans: styles.getPropertyValue("--font-sans").trim() || "sans-serif",
        mono: styles.getPropertyValue("--font-mono").trim() || "monospace",
      };
    };

    let palette = readPalette();

    const getGeometry = () => {
      const isCompact = width < 768;
      const cx = isCompact ? width * 0.78 : width * 0.73;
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
        const spinFactor = hovering ? 0.3 : 1;
        rotY += velY + autoSpinRadPerSec * spinFactor * dt;
        rotX = Math.max(-0.95, Math.min(0.95, rotX + velX));

        const damping = Math.pow(0.92, dt * 60);
        velY *= damping;
        velX *= damping;
        if (Math.abs(velY) < 0.0001) velY = 0;
        if (Math.abs(velX) < 0.0001) velX = 0;
      }

      const { cx, cy, radius } = getGeometry();

      // 液态玻璃球体内部折射高光
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.36,
        radius * 0.06,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, palette.sheenTop);
      sphereGrad.addColorStop(0.52, palette.sheenMid);
      sphereGrad.addColorStop(1, palette.sheenEdge);

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.globalAlpha = 0.92;
      ctx.fill();

      // 玻璃外缘折光边
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = palette.sheenTop;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.1;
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

      // 3D 球面大圆航线
      for (const arc of arcPaths) {
        const isLocalArc = cityNodes[arc.ia].isLocal || cityNodes[arc.ib].isLocal;
        let drawing = false;
        ctx.beginPath();
        for (const pt of arc.points) {
          const rp = rotatePoint(pt, rotY, rotX);
          const sx = cx + rp.x * radius;
          const sy = cy + rp.y * radius;
          if (rp.z > 0.02) {
            if (!drawing) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
            drawing = true;
          } else {
            drawing = false;
          }
        }
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = isLocalArc ? 0.78 : 0.36;
        ctx.lineWidth = isLocalArc ? 1.4 : 0.95;
        ctx.stroke();
      }

      // 世界城市节点与实时当地时刻（HH:mm）
      for (const city of cityNodes) {
        const rp = rotatePoint(city.unit, rotY, rotX);
        if (rp.z < -0.04) continue;
        const sx = cx + rp.x * radius;
        const sy = cy + rp.y * radius;
        const depthAlpha = Math.min(1, 0.35 + rp.z * 0.7);

        if (city.isLocal) {
          ctx.beginPath();
          ctx.arc(sx, sy, 7, 0, Math.PI * 2);
          ctx.strokeStyle = palette.accent;
          ctx.globalAlpha = 0.45 * depthAlpha;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(sx, sy, city.isLocal ? 3.5 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = palette.accent;
        ctx.globalAlpha = 0.95 * depthAlpha;
        ctx.fill();

        if (rp.z > 0.22) {
          ctx.font = `500 12px ${palette.sans}`;
          ctx.fillStyle = city.isLocal ? palette.fg : palette.muted;
          ctx.globalAlpha = (city.isLocal ? 0.96 : 0.8) * depthAlpha;
          ctx.fillText(city.name, sx + 8, sy + 4);

          const nameWidth = ctx.measureText(city.name).width;
          ctx.font = `400 12px ${palette.mono}`;
          ctx.fillStyle = city.isLocal ? palette.accent : palette.muted;
          ctx.globalAlpha = (city.isLocal ? 0.92 : 0.62) * depthAlpha;
          ctx.fillText(city.timeText, sx + 13 + nameWidth, sy + 4);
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
      if (reducedMotion || event.button !== 0) return;
      event.preventDefault();
      dragging = true;
      velY = 0;
      velX = 0;
      lastDragX = event.clientX;
      lastDragY = event.clientY;
      lastDragTime = performance.now();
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
        lastDragTime = performance.now();

        const { radius } = getGeometry();
        const scale = 1.15 / Math.max(100, radius);
        const stepY = dx * scale;
        const stepX = -dy * scale;

        rotY += stepY;
        rotX = Math.max(-0.95, Math.min(0.95, rotX + stepX));
        velY = velY * 0.4 + stepY * 0.6;
        velX = velX * 0.4 + stepX * 0.6;
        schedule();
        return;
      }

      hovering = true;
    };

    const handlePointerLeave = () => {
      hovering = false;
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (performance.now() - lastDragTime > 80) {
        velY = 0;
        velX = 0;
      }
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      schedule();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        refreshClocks();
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
      window.clearInterval(clockTimer);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopLoop();
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full select-none touch-pan-y cursor-grab active:cursor-grabbing"
    />
  );
}
