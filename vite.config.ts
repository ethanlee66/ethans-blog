import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function localEdgeApiPlugin(): Plugin {
  return {
    name: "local-edge-api",
    configureServer(server) {
      server.middlewares.use("/api/edge", (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(
          JSON.stringify({
            runtime: "vite-local-dev",
            colo: "LOCAL",
            city: "Localhost",
            country: "DEV",
            httpProtocol: "HTTP/1.1",
            tlsVersion: "Local",
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            serverTime: new Date().toISOString(),
          })
        );
      });

      server.middlewares.use("/api/ping", (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(
          JSON.stringify({
            ok: true,
            colo: "LOCAL",
            ts: Date.now(),
          })
        );
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localEdgeApiPlugin()],
  build: {
    target: "es2022",
    sourcemap: false,
  },
});
