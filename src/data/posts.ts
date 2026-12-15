import type { BlogPost } from "../types/blog";
import {
  estimateReadingStats,
  parseFrontmatter,
  parseMarkdown,
} from "../utils/markdown";

const rawModules = import.meta.glob<string>("../content/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

function extractSlug(filePath: string): string {
  const filename = filePath.split("/").pop() ?? "untitled.md";
  return filename.replace(/\.md$/i, "");
}

export const ALL_POSTS: BlogPost[] = Object.entries(rawModules)
  .map(([filePath, raw]) => {
    const slug = extractSlug(filePath);
    const { meta, body } = parseFrontmatter(raw);
    const { headings } = parseMarkdown(body);
    const { wordCount, readingMinutes } = estimateReadingStats(body);

    return {
      slug,
      title: meta.title,
      summary: meta.summary,
      category: meta.category,
      date: meta.date,
      tags: meta.tags,
      featured: meta.featured,
      readingMinutes,
      wordCount,
      body,
      headings,
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

export function getPostBySlug(slug: string): BlogPost | undefined {
  return ALL_POSTS.find((post) => post.slug === slug);
}

export function getAllTags(): string[] {
  const counts = new Map<string, number>();
  for (const post of ALL_POSTS) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag);
}
