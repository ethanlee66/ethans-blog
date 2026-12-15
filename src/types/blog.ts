export type PostCategory = "note" | "essay";

export type FieldMode = "vector" | "gravity" | "ripple" | "still";

export type RouteView =
  | { page: "home" }
  | { page: "writing"; category?: PostCategory | "all" }
  | { page: "article"; slug: string }
  | { page: "labs" };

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
