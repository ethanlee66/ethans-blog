export type PostCategory = "note" | "essay";
export type PostStatus = "draft" | "published";

export type RouteView =
  | { page: "home" }
  | { page: "writing"; category?: PostCategory | "all" }
  | { page: "article"; slug: string }
  | { page: "labs" }
  | { page: "admin" };

export interface HeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPost {
  slug: string;
  title: string;
  summary: string;
  category: PostCategory;
  date: string;
  tags: string[];
  featured: boolean;
  readingMinutes: number;
  wordCount: number;
  body: string;
  headings: HeadingItem[];
  status?: PostStatus;
  source?: "d1" | "static";
  updatedAt?: string;
}

export interface PostInput {
  slug: string;
  title: string;
  summary: string;
  category: PostCategory;
  tags: string[];
  body: string;
  status: PostStatus;
  date: string;
}

export interface AuthState {
  authenticated: boolean;
  configured: boolean;
}

export interface EdgeTelemetry {
  runtime: string;
  colo: string;
  city: string;
  country: string;
  httpProtocol: string;
  tlsVersion: string;
  timezone: string;
  serverTime: string;
}
