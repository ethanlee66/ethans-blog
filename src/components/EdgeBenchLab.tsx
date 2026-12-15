import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { fetchEdgeTelemetry, measureEdgePing } from "../services/edgeApi";
import type { EdgeTelemetry } from "../types/blog";

interface PingSample {
  seq: number;
  rttMs: number;
  colo: string;
}

interface EdgeBenchLabProps {
  compact?: boolean;
  indexCode?: string;
}

function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx];
}

export function EdgeBenchLab({ compact = false, indexCode }: EdgeBenchLabProps) {
  const [telemetry, setTelemetry] = useState<EdgeTelemetry | null>(null);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(true);

  const [samples, setSamples] = useState<PingSample[]>([]);
  const [runningBench, setRunningBench] = useState(false);
  const [benchError, setBenchError] = useState<string | null>(null);
  const benchAbortRef = useRef<AbortController | null>(null);

  const loadTelemetry = useCallback(async (signal?: AbortSignal) => {
    setLoadingTelemetry(true);
    setTelemetryError(null);
    try {
      const data = await fetchEdgeTelemetry(signal);
      setTelemetry(data);
    } catch (err) {
      if (signal?.aborted) return;
      setTelemetryError(err instanceof Error ? err.message : "无法获取边缘节点信息");
    } finally {
      if (!signal?.aborted) {
        setLoadingTelemetry(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadTelemetry(controller.signal);
    return () => {
      controller.abort();
      benchAbortRef.current?.abort();
    };
  }, [loadTelemetry]);

  const runBenchmark = async () => {
    benchAbortRef.current?.abort();
    const controller = new AbortController();
    benchAbortRef.current = controller;

    setRunningBench(true);
    setBenchError(null);
    setSamples([]);

    try {
      for (let i = 1; i <= 8; i++) {
        if (controller.signal.aborted) return;
        const result = await measureEdgePing(controller.signal);
        setSamples((prev) => [...prev, { seq: i, rttMs: result.rttMs, colo: result.colo }]);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setBenchError(err instanceof Error ? err.message : "边缘往返探测失败");
    } finally {
      if (!controller.signal.aborted) {
        setRunningBench(false);
      }
    }
  };

  const sortedRtts = [...samples].map((s) => s.rttMs).sort((a, b) => a - b);
  const minRtt = sortedRtts.length > 0 ? sortedRtts[0] : null;
  const p50Rtt = sortedRtts.length > 0 ? calcPercentile(sortedRtts, 0.5) : null;
  const p95Rtt = sortedRtts.length > 0 ? calcPercentile(sortedRtts, 0.95) : null;

  const maxRtt = Math.max(10, ...samples.map((s) => s.rttMs));
  const chartW = 360;
  const chartH = 82;
  const padX = 8;
  const padY = 10;

  const polylinePoints = samples
    .map((sample, index) => {
      const x =
        samples.length === 1
          ? chartW / 2
          : padX + (index / Math.max(1, 7)) * (chartW - padX * 2);
      const y = chartH - padY - (sample.rttMs / maxRtt) * (chartH - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {indexCode && (
            <div className="font-mono text-scale-xs text-ink-muted">{indexCode}</div>
          )}
          <h3 className="mt-0.5 text-scale-lg font-semibold text-ink">
            Cloudflare 边缘节点探针
          </h3>
          {!compact && (
            <p className="mt-1 text-scale-sm text-ink-secondary">
              直连同域 Worker 接口，实时读取当前接入机房与多轮 HTTP 往返延迟。
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => void runBenchmark()}
          disabled={runningBench}
          className="ctrl-md inline-flex items-center gap-1.5 rounded-md border border-line-default bg-transparent px-3 text-scale-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-60 cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>{runningBench ? "探测中..." : "探测 8 轮"}</span>
        </button>
      </div>

      {telemetryError ? (
        <div className="flex items-center justify-between gap-3 border-y border-danger/30 py-3 text-scale-sm text-danger">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{telemetryError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadTelemetry()}
            className="ctrl-sm inline-flex items-center gap-1.5 text-scale-xs font-medium text-ink hover:text-accent cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            重试
          </button>
        </div>
      ) : (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line-subtle py-4 sm:grid-cols-4">
          <div>
            <dt className="text-scale-xs text-ink-muted">边缘机房</dt>
            <dd className="mt-0.5 font-mono text-scale-md font-semibold text-ink">
              {loadingTelemetry ? "..." : telemetry?.colo ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-scale-xs text-ink-muted">接入区域</dt>
            <dd className="mt-0.5 text-scale-base font-medium text-ink truncate">
              {loadingTelemetry
                ? "..."
                : [telemetry?.city, telemetry?.country].filter(Boolean).join(" · ") || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-scale-xs text-ink-muted">协议</dt>
            <dd className="mt-0.5 text-scale-base font-medium text-ink tabular-nums">
              {loadingTelemetry ? "..." : telemetry?.httpProtocol ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-scale-xs text-ink-muted">状态</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1.5 text-scale-sm font-medium text-ok">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {loadingTelemetry
                  ? "连接中"
                  : telemetry?.runtime === "cloudflare-workers"
                    ? "Edge 在线"
                    : "本地模拟"}
              </span>
            </dd>
          </div>
        </dl>
      )}

      {benchError && (
        <div className="flex items-center gap-2 text-scale-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{benchError}</span>
        </div>
      )}

      <div className="space-y-3">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="h-24 w-full overflow-visible"
          role="img"
          aria-label="边缘往返延迟折线图"
        >
          <line
            x1={padX}
            y1={chartH - padY}
            x2={chartW - padX}
            y2={chartH - padY}
            stroke="var(--border-default)"
            strokeWidth="1"
          />
          <line
            x1={padX}
            y1={chartH / 2}
            x2={chartW - padX}
            y2={chartH / 2}
            stroke="var(--border-subtle)"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          {samples.length > 1 && (
            <polyline
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}
          {samples.map((sample, index) => {
            const x =
              samples.length === 1
                ? chartW / 2
                : padX + (index / Math.max(1, 7)) * (chartW - padX * 2);
            const y = chartH - padY - (sample.rttMs / maxRtt) * (chartH - padY * 2);
            return (
              <circle
                key={sample.seq}
                cx={x}
                cy={y}
                r="3"
                fill="var(--chart-1)"
                stroke="var(--surface-canvas)"
                strokeWidth="1.5"
              />
            );
          })}
          {samples.length === 0 && (
            <text
              x={chartW / 2}
              y={chartH / 2 + 4}
              textAnchor="middle"
              fill="var(--text-muted)"
              className="text-scale-xs"
            >
              点击「探测 8 轮」实时绘制往返延迟分布
            </text>
          )}
        </svg>

        <dl className="grid grid-cols-3 gap-4 border-t border-line-subtle pt-3">
          <div>
            <dt className="text-scale-xs text-ink-muted">MIN</dt>
            <dd className="mt-0.5 text-scale-base font-semibold text-ink tabular-nums">
              {minRtt !== null ? `${minRtt.toFixed(1)} ms` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-scale-xs text-ink-muted">P50</dt>
            <dd className="mt-0.5 text-scale-base font-semibold text-ink tabular-nums">
              {p50Rtt !== null ? `${p50Rtt.toFixed(1)} ms` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-scale-xs text-ink-muted">P95</dt>
            <dd className="mt-0.5 text-scale-base font-semibold text-ink tabular-nums">
              {p95Rtt !== null ? `${p95Rtt.toFixed(1)} ms` : "—"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
