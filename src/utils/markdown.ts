import type { HeadingItem, PostCategory } from "../types/blog";

export interface Frontmatter {
  title: string;
  summary: string;
  category: PostCategory;
  date: string;
  tags: string[];
  featured: boolean;
}

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "em"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; label: string; href: string }
  | { type: "image"; alt: string; src: string; title?: string };

export type MarkdownBlock =
  | { type: "heading"; level: 2 | 3; id: string; text: string }
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "image"; alt: string; src: string; title?: string }
  | { type: "code"; lang: string; code: string }
  | { type: "blockquote"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "hr" };

const IMAGE_TOKEN_RE =
  /^!\[([^\]]*)\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:\s+(?:"([^"\n]*)"|'([^'\n]*)'))?\s*\)$/;

export function isSafeImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return false;
  }
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  if (trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  return false;
}

function parseImageToken(
  token: string
): { alt: string; src: string; title?: string } | null {
  const match = token.match(IMAGE_TOKEN_RE);
  if (!match) return null;

  const alt = match[1];
  const rawSrc = (match[2] ?? match[3] ?? "").trim();
  if (!isSafeImageUrl(rawSrc)) {
    return null;
  }

  const rawTitle = match[4] ?? match[5];
  const title = rawTitle?.trim();
  return title ? { alt, src: rawSrc, title } : { alt, src: rawSrc };
}

export function slugifyHeading(text: string): string {
  const cleaned = text
    .trim()
    .toLowerCase()
    .replace(/[`*_~()[\]{}.,:;!?'"/\\]/g, "")
    .replace(/\s+/g, "-");
  return cleaned || "section";
}

export function parseFrontmatter(raw: string): { meta: Frontmatter; body: string } {
  const normalized = raw.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  const fallback: Frontmatter = {
    title: "未命名文章",
    summary: "",
    category: "note",
    date: "2026-01-01",
    tags: [],
    featured: false,
  };

  if (!match) {
    return { meta: fallback, body: normalized.trim() };
  }

  const headerLines = match[1].split("\n");
  const body = match[2].trim();
  const values: Record<string, string> = {};

  for (const line of headerLines) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const rawVal = line.slice(idx + 1).trim();
    values[key] = rawVal.replace(/^["']|["']$/g, "");
  }

  const rawTags = values.tags ?? "";
  const tags = rawTags
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((item) => item.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);

  const category: PostCategory = values.category === "essay" ? "essay" : "note";

  return {
    meta: {
      title: values.title || fallback.title,
      summary: values.summary || "",
      category,
      date: values.date || fallback.date,
      tags,
      featured: values.featured === "true",
    },
    body,
  };
}

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  const pattern =
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|!\[[^\]]*\]\(\s*(?:<[^>\n]+>|[^\s)]+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)|!\[[^\]]*\]\([^)\n]*\)|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      nodes.push({ type: "text", value: text.slice(lastIndex, idx) });
    }

    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push({ type: "code", value: token.slice(1, -1) });
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push({ type: "strong", value: token.slice(2, -2) });
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push({ type: "em", value: token.slice(1, -1) });
    } else if (token.startsWith("![")) {
      const image = parseImageToken(token);
      if (image) {
        nodes.push({ type: "image", ...image });
      } else {
        nodes.push({ type: "text", value: token });
      }
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        nodes.push({ type: "link", label: linkMatch[1], href: linkMatch[2] });
      } else {
        nodes.push({ type: "text", value: token });
      }
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push({ type: "text", value: text.slice(lastIndex) });
  }

  return nodes;
}

export function parseMarkdown(body: string): {
  blocks: MarkdownBlock[];
  headings: HeadingItem[];
} {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const headings: HeadingItem[] = [];
  const idCount = new Map<string, number>();

  const uniqueId = (text: string): string => {
    const base = slugifyHeading(text);
    const seen = idCount.get(base) ?? 0;
    idCount.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim() || "text";
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    if (trimmed === "---" || trimmed === "***") {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      const text = h2[1].trim();
      const id = uniqueId(text);
      headings.push({ id, text, level: 2 });
      blocks.push({ type: "heading", level: 2, id, text });
      i++;
      continue;
    }

    const h3 = trimmed.match(/^###\s+(.+)$/);
    if (h3) {
      const text = h3[1].trim();
      const id = uniqueId(text);
      headings.push({ id, text, level: 3 });
      blocks.push({ type: "heading", level: 3, id, text });
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", children: parseInline(quoteLines.join(" ")) });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: InlineNode[][] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(parseInline(lines[i].trim().replace(/^[-*]\s+/, "")));
        i++;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: InlineNode[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInline(lines[i].trim().replace(/^\d+\.\s+/, "")));
        i++;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    const standaloneImage = parseImageToken(trimmed);
    if (standaloneImage) {
      blocks.push({ type: "image", ...standaloneImage });
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("##") &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      lines[i].trim() !== "---" &&
      !parseImageToken(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", children: parseInline(paraLines.join(" ")) });
  }

  return { blocks, headings };
}

export function estimateReadingStats(body: string): {
  wordCount: number;
  readingMinutes: number;
} {
  const cleaned = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(
      /!\[[^\]]*\]\(\s*(?:<[^>\n]+>|[^\s)]+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)/g,
      " "
    )
    .replace(/!\[[^\]]*\]\([^)\n]*\)/g, " ")
    .replace(/[#>*`[\]()\-_]/g, " ");
  const cjkChars = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latinWords = cleaned
    .replace(/[\u4e00-\u9fff]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const totalUnits = cjkChars + latinWords;
  const minutes = Math.max(1, Math.ceil(cjkChars / 320 + latinWords / 200));
  return { wordCount: totalUnits, readingMinutes: minutes };
}
