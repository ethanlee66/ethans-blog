interface Env {
  ASSETS: Fetcher;
}

interface CfProperties {
  colo?: string;
  city?: string;
  country?: string;
  httpProtocol?: string;
  tlsVersion?: string;
  timezone?: string;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cf = (request as Request & { cf?: CfProperties }).cf;

    if (url.pathname === "/api/edge") {
      return jsonResponse({
        runtime: "cloudflare-workers",
        colo: cf?.colo ?? "EDGE",
        city: cf?.city ?? "Unknown",
        country: cf?.country ?? "XX",
        httpProtocol: cf?.httpProtocol ?? "HTTP/2",
        tlsVersion: cf?.tlsVersion ?? "TLSv1.3",
        timezone: cf?.timezone ?? "UTC",
        serverTime: new Date().toISOString(),
      });
    }

    if (url.pathname === "/api/ping") {
      return jsonResponse({
        ok: true,
        colo: cf?.colo ?? "EDGE",
        ts: Date.now(),
      });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
