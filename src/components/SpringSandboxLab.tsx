import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sliders } from "lucide-react";

interface SpringPreset {
  label: string;
  stiffness: number;
  damping: number;
  mass: number;
}

const PRESETS: SpringPreset[] = [
  { label: "清脆回弹", stiffness: 280, damping: 18, mass: 1 },
  { label: "临界阻尼", stiffness: 220, damping: 30, mass: 1 },
  { label: "沉稳厚重", stiffness: 140, damping: 24, mass: 2.2 },
];

export function SpringSandboxLab() {
  const [stiffness, setStiffness] = useState(260);
  const [damping, setDamping] = useState(18);
  const [mass, setMass] = useState(1.0);
  const [targetRight, setTargetRight] = useState(false);
  const [puckPercent, setPuckPercent] = useState(14);

  const simRef = useRef({
    pos: 14,
    vel: 0,
    target: 14,
    rafId: null as number | null,
    lastTime: 0,
  });

  const paramsRef = useRef({ stiffness, damping, mass });
  paramsRef.current = { stiffness, damping, mass };

  const startLoop = useCallback(() => {
    const sim = simRef.current;
    if (sim.rafId !== null) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      sim.pos = sim.target;
      sim.vel = 0;
      setPuckPercent(sim.target);
      return;
    }

    sim.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - sim.lastTime) / 1000, 0.032);
      sim.lastTime = now;

      const { stiffness: k, damping: c, mass: m } = paramsRef.current;
      const force = -k * (sim.pos - sim.target);
      const damper = -c * sim.vel;
      const accel = (force + damper) / m;

      sim.vel += accel * dt;
      sim.pos += sim.vel * dt;

      if (Math.abs(sim.pos - sim.target) < 0.05 && Math.abs(sim.vel) < 0.05) {
        sim.pos = sim.target;
        sim.vel = 0;
        setPuckPercent(sim.target);
        sim.rafId = null;
        return;
      }

      setPuckPercent(sim.pos);
      sim.rafId = requestAnimationFrame(tick);
    };

    sim.rafId = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (simRef.current.rafId !== null) {
        cancelAnimationFrame(simRef.current.rafId);
      }
    };
  }, []);

  const triggerToggle = () => {
    const next = !targetRight;
    setTargetRight(next);
    simRef.current.target = next ? 86 : 14;
    startLoop();
  };

  const applyPreset = (preset: SpringPreset) => {
    setStiffness(preset.stiffness);
    setDamping(preset.damping);
    setMass(preset.mass);
    const next = !targetRight;
    setTargetRight(next);
    simRef.current.target = next ? 86 : 14;
    startLoop();
  };

  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const regime =
    zeta < 0.92
      ? { label: "欠阻尼 · 带回弹", tone: "text-chart-2" }
      : zeta <= 1.12
        ? { label: "临界阻尼 · 最快收敛", tone: "text-ok" }
        : { label: "过阻尼 · 平滑无超调", tone: "text-warn" };

  const curvePoints = useMemo(() => {
    const steps = 90;
    const dt = 0.016;
    let pos = 0;
    let vel = 0;
    const width = 340;
    const height = 84;
    const padX = 10;
    const baseY = 66;
    const targetY = 26;

    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = padX + (i / steps) * (width - padX * 2);
      const y = baseY - pos * (baseY - targetY);
      pts.push(`${x.toFixed(1)},${Math.max(6, Math.min(height - 4, y)).toFixed(1)}`);

      const acc = (-stiffness * (pos - 1) - damping * vel) / mass;
      vel += acc * dt;
      pos += vel * dt;
    }
    return pts.join(" ");
  }, [stiffness, damping, mass]);

  return (
    <div className="border border-line-subtle rounded-lg bg-base p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line-subtle">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="text-scale-md font-semibold text-ink">
              二阶弹簧物理沙盒
            </h3>
          </div>
          <p className="mt-1 text-scale-sm text-ink-secondary">
            半隐式欧拉实时求解，调整参数后点击轨道观察振子响应与阻尼比曲线。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="ctrl-sm rounded-md border border-line-default bg-canvas px-2.5 text-scale-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-3">
          <button
            type="button"
            onClick={triggerToggle}
            aria-label="触发弹簧振子切换位置"
            className="relative flex h-16 w-full items-center rounded-md border border-line-subtle bg-subtle/60 px-4 text-left transition-colors hover:border-line-default cursor-pointer"
          >
            <span className="pointer-events-none block h-px w-full bg-line-default" />
            <span
              className="pointer-events-none absolute top-1/2 left-0 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-sm"
              style={{ left: `${puckPercent}%` }}
            />
            <span className="pointer-events-none absolute right-3 bottom-1.5 text-scale-xs text-ink-muted">
              点击轨道激发脉冲
            </span>
          </button>

          <div className="rounded-md bg-subtle/50 px-3 py-2">
            <div className="mb-1 flex items-center justify-between text-scale-xs">
              <span className="text-ink-muted">阶跃响应曲线（1.44 s 窗口）</span>
              <span className={`font-medium tabular-nums ${regime.tone}`}>
                ζ = {zeta.toFixed(2)} · {regime.label}
              </span>
            </div>
            <svg
              viewBox="0 0 340 84"
              className="h-20 w-full"
              role="img"
              aria-label="弹簧阶跃响应位移曲线"
            >
              <line
                x1="10"
                y1="26"
                x2="330"
                y2="26"
                stroke="var(--border-default)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <polyline
                fill="none"
                stroke="var(--chart-2)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={curvePoints}
              />
            </svg>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <label className="block">
              <div className="mb-1.5 flex items-center justify-between text-scale-sm">
                <span className="text-ink-secondary">刚度 (Stiffness)</span>
                <span className="font-medium text-ink tabular-nums">{stiffness}</span>
              </div>
              <input
                type="range"
                min={60}
                max={500}
                step={10}
                value={stiffness}
                onChange={(e) => setStiffness(Number(e.target.value))}
                className="lab-range"
              />
            </label>

            <label className="block">
              <div className="mb-1.5 flex items-center justify-between text-scale-sm">
                <span className="text-ink-secondary">阻尼 (Damping)</span>
                <span className="font-medium text-ink tabular-nums">{damping}</span>
              </div>
              <input
                type="range"
                min={6}
                max={60}
                step={1}
                value={damping}
                onChange={(e) => setDamping(Number(e.target.value))}
                className="lab-range"
              />
            </label>

            <label className="block">
              <div className="mb-1.5 flex items-center justify-between text-scale-sm">
                <span className="text-ink-secondary">质量 (Mass)</span>
                <span className="font-medium text-ink tabular-nums">{mass.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.5}
                step={0.1}
                value={mass}
                onChange={(e) => setMass(Number(e.target.value))}
                className="lab-range"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={triggerToggle}
            className="ctrl-md inline-flex items-center justify-center gap-2 rounded-md border border-line-default bg-canvas px-3 text-scale-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            反向激发振子
          </button>
        </div>
      </div>
    </div>
  );
}
