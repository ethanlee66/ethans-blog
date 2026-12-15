import type { AuthState, BlogPost, PostInput } from "../types/blog";
import { estimateReadingStats, parseMarkdown } from "../utils/markdown";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readErrorMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.error === "string" && payload.error.trim()) {
    return payload.error;
  }
  return fallback;
}

function parseRemotePost(raw: unknown): BlogPost | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.slug !== "string" || typeof raw.title !== "string") return null;

  const body = typeof raw.body === "string" ? raw.body : "";
  const summary = typeof raw.summary === "string" ? raw.summary : "";
  const category = raw.category === "essay" ? "essay" : "note";
  const status = raw.status === "draft" ? "draft" : "published";
  const date =
    typeof raw.date === "string" && raw.date.trim()
      ? raw.date.slice(0, 10)
      : new Date().toISOString().slice(0, 10);
  const tags = Array.isArray(raw.tags)
    ? raw.tags.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  const updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : undefined;

  const { headings } = parseMarkdown(body);
  const { wordCount, readingMinutes } = estimateReadingStats(body);

  return {
    slug: raw.slug,
    title: raw.title,
    summary,
    category,
    date,
    tags,
    featured: false,
    readingMinutes,
    wordCount,
    body,
    headings,
    status,
    source: "d1",
    updatedAt,
  };
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function fetchAuthState(signal?: AbortSignal): Promise<AuthState> {
  const response = await fetch("/api/auth/me", {
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok || !isRecord(payload)) {
    throw new Error(readErrorMessage(payload, "无法校验登录状态"));
  }
  return {
    authenticated: payload.authenticated === true,
    configured: payload.configured !== false,
  };
}

export async function loginAdmin(password: string): Promise<void> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, "登录失败，请检查管理密码"));
  }
}

export async function logoutAdmin(): Promise<void> {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
  });
  if (!response.ok) {
    const payload = await parseJsonSafe(response);
    throw new Error(readErrorMessage(payload, "退出登录失败"));
  }
}

export async function fetchRemotePosts(options?: {
  includeDrafts?: boolean;
  signal?: AbortSignal;
}): Promise<BlogPost[]> {
  const query = options?.includeDrafts ? "?includeDrafts=1" : "";
  const response = await fetch(`/api/posts${query}`, {
    credentials: "same-origin",
    cache: "no-store",
    signal: options?.signal,
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, "读取文章列表失败"));
  }
  if (!isRecord(payload) || !Array.isArray(payload.posts)) {
    return [];
  }
  return payload.posts
    .map(parseRemotePost)
    .filter((post): post is BlogPost => post !== null);
}

export async function createRemotePost(input: PostInput): Promise<BlogPost> {
  const response = await fetch("/api/posts", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, "创建文章失败"));
  }
  const post = isRecord(payload) ? parseRemotePost(payload.post) : null;
  if (!post) {
    throw new Error("服务端返回的文章数据异常");
  }
  return post;
}

export async function updateRemotePost(
  originalSlug: string,
  input: PostInput
): Promise<BlogPost> {
  const response = await fetch(`/api/posts/${encodeURIComponent(originalSlug)}`, {
    method: "PUT",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, "更新文章失败"));
  }
  const post = isRecord(payload) ? parseRemotePost(payload.post) : null;
  if (!post) {
    throw new Error("服务端返回的文章数据异常");
  }
  return post;
}

export async function deleteRemotePost(slug: string): Promise<void> {
  const response = await fetch(`/api/posts/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    credentials: "same-origin",
  });
  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, "删除文章失败"));
  }
}
