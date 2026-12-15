import { useEffect, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Link2 } from "lucide-react";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import type { BlogPost, RouteView } from "../types/blog";
import { routeToHref } from "../hooks/useRouter";
import { cn } from "../utils/cn";

interface ArticlePageProps {
  slug: string;
  posts: BlogPost[];
  loading: boolean;
  onNavigate: (next: RouteView) => void;
  onNotify: (message: string) => void;
}

export function ArticlePage({
  slug,
  posts,
  loading,
  onNavigate,
  onNotify,
}: ArticlePageProps) {
  const post = posts.find((item) => item.slug === slug);
  const [progress, setProgress] = useState(0);
  const [activeHeading, setActiveHeading] = useState<string>("");

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      setProgress(ratio);

      if (!post || post.headings.length === 0) return;
      let current = post.headings[0].id;
      for (const h of post.headings) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 120) {
          current = h.id;
        }
      }
      setActiveHeading(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [post]);

  const handleLink = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  if (!post && loading) {
    return (
      <div className="max-w-[68ch] space-y-4" aria-label="正在加载文章内容">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-base" />
        <div className="h-10 w-3/4 animate-pulse rounded-xl bg-base" />
        <div className="h-48 animate-pulse rounded-2xl bg-base" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="rounded-2xl bg-base px-6 py-12 text-center">
        <h1 className="text-scale-lg font-semibold text-ink">未找到这篇文章</h1>
        <p className="mt-2 text-scale-base text-ink-secondary">
          链接可能已变更或文章尚未发布。
        </p>
        <a
          href={routeToHref({ page: "writing", category: "all" })}
          onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
          className="ctrl-md mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 text-scale-sm font-medium text-on-accent hover:bg-accent-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回文章列表
        </a>
      </div>
    );
  }

  const currentIdx = posts.findIndex((item) => item.slug === post.slug);
  const newerPost = currentIdx > 0 ? posts[currentIdx - 1] : null;
  const olderPost =
    currentIdx >= 0 && currentIdx < posts.length - 1 ? posts[currentIdx + 1] : null;

  const copyShareUrl = () => {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => onNotify("已复制文章链接"))
      .catch(() => onNotify("复制失败，请手动复制地址栏链接"));
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 z-30 h-0.5 w-full origin-left bg-accent"
        style={{ transform: `scaleX(${progress})` }}
      />

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_220px]">
        <article className="min-w-0 max-w-[68ch]">
          <div className="flex items-center justify-between gap-4">
            <a
              href={routeToHref({ page: "writing", category: post.category })}
              onClick={(e) =>
                handleLink(e, { page: "writing", category: post.category })
              }
              className="inline-flex items-center gap-1.5 text-scale-sm font-medium text-ink-secondary transition-colors hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>返回{post.category === "note" ? "技术笔记" : "生活随笔"}</span>
            </a>

            <button
              type="button"
              onClick={copyShareUrl}
              className="ctrl-sm inline-flex items-center gap-1.5 rounded-full bg-base px-3 text-scale-xs font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>复制链接</span>
            </button>
          </div>

          <header className="mt-8 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-scale-xs text-ink-muted tabular-nums">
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
              <span>约 {post.readingMinutes} 分钟阅读</span>
              <span>·</span>
              <span>{post.wordCount} 字</span>
            </div>

            <h1 className="mt-3 text-scale-xl font-bold text-ink">{post.title}</h1>
            {post.summary && (
              <p className="mt-3 text-scale-md text-ink-secondary">{post.summary}</p>
            )}

            {post.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-base px-2.5 py-0.5 text-scale-xs text-ink-secondary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="mt-4">
            <MarkdownRenderer body={post.body} />
          </div>

          {(newerPost || olderPost) && (
            <nav
              aria-label="上下篇文章切换"
              className="mt-14 grid gap-4 rounded-2xl bg-base p-5 sm:grid-cols-2"
            >
              <div>
                {newerPost && (
                  <a
                    href={routeToHref({ page: "article", slug: newerPost.slug })}
                    onClick={(e) => handleLink(e, { page: "article", slug: newerPost.slug })}
                    className="group block"
                  >
                    <span className="inline-flex items-center gap-1 text-scale-xs text-ink-muted">
                      <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      较新文章
                    </span>
                    <div className="mt-1 text-scale-base font-medium text-ink transition-colors group-hover:text-accent">
                      {newerPost.title}
                    </div>
                  </a>
                )}
              </div>
              <div className="sm:text-right">
                {olderPost && (
                  <a
                    href={routeToHref({ page: "article", slug: olderPost.slug })}
                    onClick={(e) => handleLink(e, { page: "article", slug: olderPost.slug })}
                    className="group block"
                  >
                    <span className="inline-flex items-center justify-end gap-1 text-scale-xs text-ink-muted">
                      较早文章
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <div className="mt-1 text-scale-base font-medium text-ink transition-colors group-hover:text-accent">
                      {olderPost.title}
                    </div>
                  </a>
                )}
              </div>
            </nav>
          )}
        </article>

        {post.headings.length > 0 && (
          <aside className="hidden lg:block" aria-label="文章目录">
            <div className="sticky top-24 pl-4">
              <div className="text-scale-xs font-semibold text-ink-muted">目录</div>
              <ul className="mt-3 space-y-2">
                {post.headings.map((h) => {
                  const isActive = activeHeading === h.id;
                  return (
                    <li key={h.id} className={h.level === 3 ? "pl-3" : undefined}>
                      <a
                        href={`#${h.id}`}
                        className={cn(
                          "block text-scale-sm transition-colors",
                          isActive
                            ? "font-semibold text-accent"
                            : "text-ink-secondary hover:text-ink"
                        )}
                      >
                        {h.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
