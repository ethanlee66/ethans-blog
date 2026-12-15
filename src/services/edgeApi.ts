import type { EdgeTelemetry } from "../types/blog";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(obj: Record<string, unknown>, key: string, fallback: string): string {
  const val = obj[key];
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

export async function fetchEdgeTelemetry(signal?: AbortSignal): Promise<EdgeTelemetry> {
  const response = await fetch("/api/edge", {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`边缘接口响应异常（HTTP ${response.status}）`);
  }

  const raw: unknown = await response.json();
  if (!isRecord(raw)) {
    throw new Error("边缘接口返回格式无效");
  }

  return {
    runtime: readString(raw, "runtime", "unknown"),
    colo: readString(raw, "colo", "EDGE"),
    city: readString(raw, "city", "Unknown"),
    country: readString(raw, "country", "XX"),
    httpProtocol: readString(raw, "httpProtocol", "HTTP/2"),
    tlsVersion: readString(raw, "tlsVersion", "TLSv1.3"),
    timezone: readString(raw, "timezone", "UTC"),
    serverTime: readString(raw, "serverTime", new Date().toISOString()),
  };
}

export async function measureEdgePing(
  signal?: AbortSignal
): Promise<{ rttMs: number; colo: string }> {
  const start = performance.now();
  const response = await fetch(`/api/ping?t=${Date.now()}`, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const end = performance.now();

  if (!response.ok) {
    throw new Error(`探测失败（HTTP ${response.status}）`);
  }

  const raw: unknown = await response.json();
  const colo = isRecord(raw) ? readString(raw, "colo", "EDGE") : "EDGE";

  return {
    rttMs: Math.max(0.1, Number((end - start).toFixed(1))),
    colo,
  };
}
