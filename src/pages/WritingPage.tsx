import { useMemo, useState, type MouseEvent } from "react";
import { ArrowUpRight, RotateCcw, Search } from "lucide-react";
import type { BlogPost, PostCategory, RouteView } from "../types/blog";
import { routeToHref } from "../hooks/useRouter";
import { cn } from "../utils/cn";

interface WritingPageProps {
  posts: BlogPost[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  initialCategory?: PostCategory | "all";
  onNavigate: (next: RouteView) => void;
}

const TABS: { value: PostCategory | "all"; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "note", label: "技术笔记" },
  { value: "essay", label: "生活随笔" },
];

export function WritingPage({
  posts,
  loading,
  error,
  onRetry,
  initialCategory = "all",
  onNavigate,
}: WritingPageProps) {
  const [category, setCategory] = useState<PostCategory | "all">(initialCategory);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return posts.filter((post) => {
      if (category !== "all" && post.category !== category) return false;
      if (selectedTag && !post.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = `${post.title} ${post.summary} ${post.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, category, selectedTag, keyword]);

  const handleLink = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  const resetFilters = () => {
    setCategory("all");
    setSelectedTag(null);
    setKeyword("");
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-scale-xl font-bold text-ink">技术笔记与生活随笔</h1>
      </header>

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="文章分类筛选" className="inline-flex items-center gap-1">
            {TABS.map((tab) => {
              const active = category === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.value)}
                  className={cn(
                    "ctrl-md rounded-full px-3.5 text-scale-base font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-base font-semibold text-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="input-shell ctrl-md flex w-full items-center gap-2 rounded-full bg-base px-4 sm:w-72">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="筛选标题、摘要或标签..."
              aria-label="筛选文章关键词"
              className="w-full bg-transparent text-scale-base text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="按标签筛选">
            <button
              type="button"
              aria-pressed={selectedTag === null}
              onClick={() => setSelectedTag(null)}
              className={cn(
                "ctrl-sm rounded-full px-3 text-scale-xs font-medium transition-colors cursor-pointer",
                selectedTag === null
                  ? "bg-base font-semibold text-ink"
                  : "text-ink-muted hover:bg-base hover:text-ink"
              )}
            >
              全部标签
            </button>
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={cn(
                    "ctrl-sm rounded-full px-3 text-scale-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-ink-secondary hover:bg-base hover:text-ink"
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loading && posts.length === 0 ? (
        <div className="space-y-2.5" aria-label="正在加载文章">
          <div className="h-24 animate-pulse rounded-2xl bg-base" />
          <div className="h-24 animate-pulse rounded-2xl bg-base" />
        </div>
      ) : error && posts.length === 0 ? (
        <div className="rounded-2xl bg-base px-6 py-12 text-center">
          <p className="text-scale-base font-medium text-ink">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="ctrl-md mt-4 inline-flex items-center gap-1.5 rounded-full bg-subtle px-4 text-scale-sm font-medium text-ink hover:bg-accent-soft hover:text-accent cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重新加载
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl bg-base px-6 py-12 text-center">
          <p className="text-scale-base font-medium text-ink">暂无文章</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-base px-6 py-12 text-center">
          <p className="text-scale-base font-medium text-ink">没有符合当前条件的文章</p>
          <p className="mt-1 text-scale-sm text-ink-secondary">
            可以清空关键词或切换分类查看全部归档。
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="ctrl-md mt-4 inline-flex items-center gap-1.5 rounded-full bg-subtle px-4 text-scale-sm font-medium text-ink hover:bg-accent-soft hover:text-accent cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重置筛选条件
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((post) => (
            <article key={post.slug} className="group">
              <a
                href={routeToHref({ page: "article", slug: post.slug })}
                onClick={(e) => handleLink(e, { page: "article", slug: post.slug })}
                className="block rounded-2xl px-5 py-5 -mx-5 transition-colors hover:bg-base"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-scale-xs text-ink-muted tabular-nums">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-medium",
                        post.category === "note"
                          ? "bg-accent-soft text-accent"
                          : "bg-subtle text-ink-secondary"
                      )}
                    >
                      {post.category === "note" ? "技术笔记" : "生活随笔"}
                    </span>
                    <time dateTime={post.date}>{post.date}</time>
                    <span>·</span>
                    <span>约 {post.readingMinutes} 分钟</span>
                    <span>·</span>
                    <span>{post.wordCount} 字</span>
                  </div>

                  <ArrowUpRight
                    className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </div>

                <h2 className="mt-2 text-scale-lg font-semibold text-ink transition-colors group-hover:text-accent">
                  {post.title}
                </h2>
                {post.summary && (
                  <p className="mt-1.5 text-scale-base text-ink-secondary">{post.summary}</p>
                )}

                {post.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <span key={tag} className="text-scale-xs text-ink-muted">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
