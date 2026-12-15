export type PostCategory = "note" | "essay";

export type FieldMode = "vector" | "ripple" | "still";

export type RouteView =
  | { page: "home" }
  | { page: "writing"; category?: PostCategory | "all" }
  | { page: "article"; slug: string }
  | { page: "projects" }
  | { page: "about" };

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

export interface ProjectItem {
  id: string;
  name: string;
  tagline: string;
  year: string;
  status: "production" | "experiment" | "archived";
  stack: string[];
  metricLabel: string;
  metricValue: string;
  summary: string;
  highlights: string[];
  repoUrl: string;
  demoUrl?: string;
  labId?: "edge-bench" | "spring-sandbox";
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
