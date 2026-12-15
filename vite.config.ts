import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

interface LocalPostRecord {
  slug: string;
  title: string;
  summary: string;
  category: "note" | "essay";
  tags: string[];
  body: string;
  status: "draft" | "published";
  date: string;
  createdAt: string;
  updatedAt: string;
}

interface ReadableRequestLike {
  url?: string;
  method?: string;
  on: (event: string, listener: (chunk?: Uint8Array | string) => void) => void;
}

function readNodeBody(req: ReadableRequestLike): Promise<string> {
  return new Promise((resolve) => {
    const parts: string[] = [];
    req.on("data", (chunk) => {
      if (typeof chunk === "string") {
        parts.push(chunk);
      } else if (chunk instanceof Uint8Array) {
        parts.push(Array.from(chunk, (b) => String.fromCharCode(b)).join(""));
      }
    });
    req.on("end", () => {
      try {
        resolve(decodeURIComponent(escape(parts.join(""))));
      } catch {
        resolve(parts.join(""));
      }
    });
  });
}

function splitUrl(rawUrl: string): { pathname: string; query: string } {
  const qIndex = rawUrl.indexOf("?");
  if (qIndex === -1) return { pathname: rawUrl, query: "" };
  return { pathname: rawUrl.slice(0, qIndex), query: rawUrl.slice(qIndex + 1) };
}

function localEdgeApiPlugin(): Plugin {
  const localPosts = new Map<string, LocalPostRecord>();
  let localAuthed = false;

  return {
    name: "local-edge-api",
    configureServer(server) {
      server.middlewares.use(async (rawReq, res, next) => {
        const req = rawReq as unknown as ReadableRequestLike;
        const rawUrl = req.url ?? "/";
        if (!rawUrl.startsWith("/api/")) {
          next();
          return;
        }

        const { pathname, query } = splitUrl(rawUrl);
        const sendJson = (data: unknown, status = 200) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(data));
        };

        if (pathname === "/api/edge") {
          sendJson({
            runtime: "vite-local-dev",
            colo: "LOCAL",
            city: "Localhost",
            country: "DEV",
            httpProtocol: "HTTP/1.1",
            tlsVersion: "Local",
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            serverTime: new Date().toISOString(),
          });
          return;
        }

        if (pathname === "/api/ping") {
          sendJson({ ok: true, colo: "LOCAL", ts: Date.now() });
          return;
        }

        if (pathname === "/api/auth/me" && req.method === "GET") {
          sendJson({ authenticated: localAuthed, configured: true });
          return;
        }

        if (pathname === "/api/auth/login" && req.method === "POST") {
          const text = await readNodeBody(req);
          const parsed = JSON.parse(text || "{}") as { password?: string };
          if (!parsed.password) {
            sendJson({ error: "请输入密码" }, 401);
            return;
          }
          localAuthed = true;
          sendJson({ ok: true });
          return;
        }

        if (pathname === "/api/auth/logout" && req.method === "POST") {
          localAuthed = false;
          sendJson({ ok: true });
          return;
        }

        if (pathname === "/api/posts" && req.method === "GET") {
          const includeDrafts = /(?:^|&)includeDrafts=1(?:&|$)/.test(query);
          if (includeDrafts && !localAuthed) {
            sendJson({ error: "需要管理员登录" }, 401);
            return;
          }
          const list = [...localPosts.values()]
            .filter((p) => includeDrafts || p.status === "published")
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          sendJson({ posts: list });
          return;
        }

        if (pathname === "/api/posts" && req.method === "POST") {
          if (!localAuthed) {
            sendJson({ error: "需要管理员登录" }, 401);
            return;
          }
          const text = await readNodeBody(req);
          const body = JSON.parse(text || "{}") as Partial<LocalPostRecord>;
          const title = (body.title ?? "").trim();
          if (!title) {
            sendJson({ error: "标题不能为空" }, 400);
            return;
          }
          const slug =
            (body.slug || title)
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fff-]+/g, "-")
              .replace(/^-|-$/g, "") || `post-${Date.now()}`;
          if (localPosts.has(slug)) {
            sendJson({ error: `路径标识「${slug}」已存在` }, 409);
            return;
          }
          const now = new Date().toISOString();
          const date = body.date || now.slice(0, 10);
          const record: LocalPostRecord = {
            slug,
            title,
            summary: (body.summary ?? "").trim(),
            category: body.category === "essay" ? "essay" : "note",
            tags: Array.isArray(body.tags) ? body.tags : [],
            body: body.body ?? "",
            status: body.status === "draft" ? "draft" : "published",
            date,
            createdAt: `${date}T${now.slice(11)}`,
            updatedAt: now,
          };
          localPosts.set(slug, record);
          sendJson({ post: record }, 201);
          return;
        }

        if (pathname.startsWith("/api/posts/")) {
          const slug = decodeURIComponent(pathname.slice("/api/posts/".length));
          if (req.method === "GET") {
            const post = localPosts.get(slug);
            if (!post || (post.status !== "published" && !localAuthed)) {
              sendJson({ error: "文章不存在" }, 404);
              return;
            }
            sendJson({ post });
            return;
          }
          if (!localAuthed) {
            sendJson({ error: "需要管理员登录" }, 401);
            return;
          }
          if (req.method === "PUT") {
            const existing = localPosts.get(slug);
            if (!existing) {
              sendJson({ error: "文章不存在" }, 404);
              return;
            }
            const text = await readNodeBody(req);
            const body = JSON.parse(text || "{}") as Partial<LocalPostRecord>;
            const nextSlug = (body.slug || existing.slug)
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fff-]+/g, "-")
              .replace(/^-|-$/g, "");
            const now = new Date().toISOString();
            const date = body.date || existing.date;
            const updated: LocalPostRecord = {
              ...existing,
              slug: nextSlug || existing.slug,
              title: (body.title ?? existing.title).trim(),
              summary: (body.summary ?? existing.summary).trim(),
              category: body.category === "essay" ? "essay" : "note",
              tags: Array.isArray(body.tags) ? body.tags : existing.tags,
              body: body.body ?? existing.body,
              status: body.status === "draft" ? "draft" : "published",
              date,
              updatedAt: now,
            };
            if (updated.slug !== slug) {
              localPosts.delete(slug);
            }
            localPosts.set(updated.slug, updated);
            sendJson({ post: updated });
            return;
          }
          if (req.method === "DELETE") {
            localPosts.delete(slug);
            sendJson({ ok: true });
            return;
          }
        }

        next();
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
