import {
  clearSessionCookie,
  createSessionCookie,
  isAdminRequest,
  verifyPassword,
} from "./auth";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  ADMIN_PASSWORD?: string;
}

interface CfProperties {
  colo?: string;
  city?: string;
  country?: string;
  httpProtocol?: string;
  tlsVersion?: string;
  timezone?: string;
}

interface PostRow {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string;
  body: string;
  status: string;
  created_at: string;
  updated_at: string;
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function parseTagsJson(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    }
  } catch {
    // 忽略损坏的标签 JSON
  }
  return [];
}

function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `post-${Date.now()}`;
}

function serializeRow(row: PostRow) {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: row.category === "essay" ? "essay" : "note",
    tags: parseTagsJson(row.tags),
    body: row.body,
    status: row.status === "draft" ? "draft" : "published",
    date: row.created_at.slice(0, 10),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed: unknown = await request.json();
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizePostPayload(body: Record<string, unknown>) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return { error: "标题不能为空" as const };
  }

  const rawSlug = typeof body.slug === "string" && body.slug.trim() ? body.slug : title;
  const slug = sanitizeSlug(rawSlug);
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  const category = body.category === "essay" ? "essay" : "note";
  const status = body.status === "draft" ? "draft" : "published";
  const content = typeof body.body === "string" ? body.body : "";

  const tags: string[] = Array.isArray(body.tags)
    ? body.tags
        .filter((item): item is string => typeof item === "string")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  const dateInput = typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date.trim())
    ? body.date.trim()
    : new Date().toISOString().slice(0, 10);

  return {
    data: {
      slug,
      title,
      summary,
      category,
      tags: JSON.stringify(tags),
      body: content,
      status,
      date: dateInput,
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname === "www.ethanforu.blog") {
      url.hostname = "ethanforu.blog";
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    const cf = (request as Request & { cf?: CfProperties }).cf;
    const isHttps = url.protocol === "https:";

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

    if (url.pathname === "/api/auth/me" && request.method === "GET") {
      const authenticated = await isAdminRequest(request, env.ADMIN_PASSWORD);
      return jsonResponse({
        authenticated,
        configured: Boolean(env.ADMIN_PASSWORD),
      });
    }

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      if (!env.ADMIN_PASSWORD) {
        return jsonResponse({ error: "服务端尚未配置管理密码（ADMIN_PASSWORD）" }, 503);
      }
      const payload = await readJsonBody(request);
      const password = payload && typeof payload.password === "string" ? payload.password : "";
      const valid = await verifyPassword(password, env.ADMIN_PASSWORD);
      if (!valid) {
        return jsonResponse({ error: "管理密码不正确" }, 401);
      }
      const cookie = await createSessionCookie(env.ADMIN_PASSWORD, isHttps);
      return jsonResponse({ ok: true }, 200, { "Set-Cookie": cookie });
    }

    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      return jsonResponse({ ok: true }, 200, {
        "Set-Cookie": clearSessionCookie(isHttps),
      });
    }

    if (url.pathname === "/api/posts" && request.method === "GET") {
      const includeDrafts = url.searchParams.get("includeDrafts") === "1";
      if (includeDrafts) {
        const authed = await isAdminRequest(request, env.ADMIN_PASSWORD);
        if (!authed) {
          return jsonResponse({ error: "需要管理员登录" }, 401);
        }
        const result = await env.DB.prepare(
          "SELECT slug, title, summary, category, tags, body, status, created_at, updated_at FROM posts ORDER BY created_at DESC, updated_at DESC"
        ).all<PostRow>();
        return jsonResponse({ posts: result.results.map(serializeRow) });
      }

      const result = await env.DB.prepare(
        "SELECT slug, title, summary, category, tags, body, status, created_at, updated_at FROM posts WHERE status = 'published' ORDER BY created_at DESC, updated_at DESC"
      ).all<PostRow>();
      return jsonResponse({ posts: result.results.map(serializeRow) });
    }

    if (url.pathname === "/api/posts" && request.method === "POST") {
      const authed = await isAdminRequest(request, env.ADMIN_PASSWORD);
      if (!authed) {
        return jsonResponse({ error: "需要管理员登录" }, 401);
      }

      const payload = await readJsonBody(request);
      if (!payload) {
        return jsonResponse({ error: "请求体格式无效" }, 400);
      }

      const normalized = normalizePostPayload(payload);
      if ("error" in normalized) {
        return jsonResponse({ error: normalized.error }, 400);
      }

      const { data } = normalized;
      const now = new Date().toISOString();
      const createdAt = `${data.date}T${now.slice(11)}`;

      const existing = await env.DB.prepare("SELECT slug FROM posts WHERE slug = ?")
        .bind(data.slug)
        .first<{ slug: string }>();

      if (existing) {
        return jsonResponse({ error: `路径标识「${data.slug}」已存在，请换一个` }, 409);
      }

      await env.DB.prepare(
        "INSERT INTO posts (slug, title, summary, category, tags, body, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
        .bind(
          data.slug,
          data.title,
          data.summary,
          data.category,
          data.tags,
          data.body,
          data.status,
          createdAt,
          now
        )
        .run();

      const saved = await env.DB.prepare(
        "SELECT slug, title, summary, category, tags, body, status, created_at, updated_at FROM posts WHERE slug = ?"
      )
        .bind(data.slug)
        .first<PostRow>();

      return jsonResponse({ post: saved ? serializeRow(saved) : null }, 201);
    }

    if (url.pathname.startsWith("/api/posts/")) {
      const targetSlug = decodeURIComponent(url.pathname.slice("/api/posts/".length));
      if (!targetSlug) {
        return jsonResponse({ error: "缺少文章标识" }, 400);
      }

      if (request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT slug, title, summary, category, tags, body, status, created_at, updated_at FROM posts WHERE slug = ?"
        )
          .bind(targetSlug)
          .first<PostRow>();
        if (!row) {
          return jsonResponse({ error: "文章不存在" }, 404);
        }
        if (row.status !== "published") {
          const authed = await isAdminRequest(request, env.ADMIN_PASSWORD);
          if (!authed) {
            return jsonResponse({ error: "文章不存在" }, 404);
          }
        }
        return jsonResponse({ post: serializeRow(row) });
      }

      if (request.method === "PUT") {
        const authed = await isAdminRequest(request, env.ADMIN_PASSWORD);
        if (!authed) {
          return jsonResponse({ error: "需要管理员登录" }, 401);
        }

        const existing = await env.DB.prepare(
          "SELECT slug, created_at FROM posts WHERE slug = ?"
        )
          .bind(targetSlug)
          .first<{ slug: string; created_at: string }>();

        if (!existing) {
          return jsonResponse({ error: "文章不存在" }, 404);
        }

        const payload = await readJsonBody(request);
        if (!payload) {
          return jsonResponse({ error: "请求体格式无效" }, 400);
        }

        const normalized = normalizePostPayload(payload);
        if ("error" in normalized) {
          return jsonResponse({ error: normalized.error }, 400);
        }

        const { data } = normalized;
        const now = new Date().toISOString();
        const createdAt = `${data.date}${existing.created_at.slice(10)}`;

        if (data.slug !== targetSlug) {
          const conflict = await env.DB.prepare("SELECT slug FROM posts WHERE slug = ?")
            .bind(data.slug)
            .first<{ slug: string }>();
          if (conflict) {
            return jsonResponse({ error: `路径标识「${data.slug}」已被占用` }, 409);
          }
        }

        await env.DB.prepare(
          "UPDATE posts SET slug = ?, title = ?, summary = ?, category = ?, tags = ?, body = ?, status = ?, created_at = ?, updated_at = ? WHERE slug = ?"
        )
          .bind(
            data.slug,
            data.title,
            data.summary,
            data.category,
            data.tags,
            data.body,
            data.status,
            createdAt,
            now,
            targetSlug
          )
          .run();

        const updated = await env.DB.prepare(
          "SELECT slug, title, summary, category, tags, body, status, created_at, updated_at FROM posts WHERE slug = ?"
        )
          .bind(data.slug)
          .first<PostRow>();

        return jsonResponse({ post: updated ? serializeRow(updated) : null });
      }

      if (request.method === "DELETE") {
        const authed = await isAdminRequest(request, env.ADMIN_PASSWORD);
        if (!authed) {
          return jsonResponse({ error: "需要管理员登录" }, 401);
        }
        await env.DB.prepare("DELETE FROM posts WHERE slug = ?").bind(targetSlug).run();
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ error: "不支持的请求方法" }, 405);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
