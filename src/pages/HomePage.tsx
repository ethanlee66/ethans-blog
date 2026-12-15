import type { MouseEvent } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import { EdgeGlobeCanvas } from "../components/EdgeGlobeCanvas";
import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import type { RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { routeToHref } from "../hooks/useRouter";

interface HomePageProps {
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
}

export function HomePage({ theme, onNavigate }: HomePageProps) {
  const notesCount = ALL_POSTS.filter((p) => p.category === "note").length;
  const essaysCount = ALL_POSTS.filter((p) => p.category === "essay").length;
  const latestPosts = ALL_POSTS.slice(0, 5);
  const hasPosts = ALL_POSTS.length > 0;

  const handleLink = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  return (
    <div>
      <section
        aria-label="首页主视觉"
        className="relative w-full overflow-hidden border-b border-line-subtle bg-canvas"
      >
        <div className="absolute inset-0">
          <EdgeGlobeCanvas theme={theme} />
        </div>

        <div className="pointer-events-none relative z-10 mx-auto flex min-h-[380px] max-w-6xl flex-col justify-center px-5 py-16 sm:min-h-[440px] sm:px-8">
          <h1 className="text-scale-hero max-w-lg font-bold text-ink">
            Ethan's Blog
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <section aria-labelledby="home-labs-heading" className="py-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line-subtle pb-4">
            <h2 id="home-labs-heading" className="text-scale-lg font-semibold text-ink">
              实验室
            </h2>
            <a
              href={routeToHref({ page: "labs" })}
              onClick={(e) => handleLink(e, { page: "labs" })}
              className="inline-flex items-center gap-1 text-scale-sm font-medium text-ink-secondary transition-colors hover:text-accent"
            >
              <span>完整实验室</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid divide-y divide-line-subtle lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            <div className="py-8 lg:pr-10">
              <EdgeBenchLab compact />
            </div>
            <div className="py-8 lg:pl-10">
              <SpringSandboxLab compact />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="home-writing-heading"
          className="border-t border-line-subtle py-14"
        >
          <div className="flex items-baseline justify-between gap-4 pb-6">
            <h2 id="home-writing-heading" className="text-scale-lg font-semibold text-ink">
              最新文章
            </h2>
            <div className="flex items-center gap-4 text-scale-xs text-ink-muted tabular-nums">
              <span>
                技术笔记 {notesCount} · 生活随笔 {essaysCount}
              </span>
              {hasPosts && (
                <a
                  href={routeToHref({ page: "writing", category: "all" })}
                  onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
                  className="inline-flex items-center gap-1 text-scale-sm font-medium text-ink-secondary transition-colors hover:text-accent"
                >
                  <span>全部</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {!hasPosts ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line-subtle py-6 text-scale-base text-ink-muted">
              <span>暂无已发布文章</span>
              <span className="font-mono text-scale-xs">
                src/content/notes/ · src/content/essays/
              </span>
            </div>
          ) : (
            <div className="divide-y divide-line-subtle border-y border-line-subtle">
              {latestPosts.map((post) => (
                <article key={post.slug} className="group py-5">
                  <a
                    href={routeToHref({ page: "article", slug: post.slug })}
                    onClick={(e) => handleLink(e, { page: "article", slug: post.slug })}
                    className="grid gap-2 sm:grid-cols-[120px_1fr_auto] sm:items-baseline sm:gap-6"
                  >
                    <time
                      dateTime={post.date}
                      className="text-scale-xs text-ink-muted tabular-nums"
                    >
                      {post.date}
                    </time>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-scale-xs text-accent">
                          {post.category === "note" ? "技术笔记" : "生活随笔"}
                        </span>
                        <h3 className="text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                          {post.title}
                        </h3>
                      </div>
                      {post.summary && (
                        <p className="mt-1 text-scale-base text-ink-secondary line-clamp-1">
                          {post.summary}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-scale-xs text-ink-muted tabular-nums sm:justify-end">
                      <span>{post.readingMinutes} 分钟</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        aria-hidden="true"
                      />
                    </div>
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
