import type { MouseEvent } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import { EdgeGlobeCanvas } from "../components/EdgeGlobeCanvas";
import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import { LiquidGlassSurface } from "../components/LiquidGlassSurface";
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
      <section aria-label="首页主视觉" className="relative w-full overflow-hidden">
        <div className="absolute inset-0">
          <EdgeGlobeCanvas theme={theme} />
        </div>

        <div className="pointer-events-none relative z-10 mx-auto flex min-h-[360px] max-w-5xl flex-col justify-center px-5 py-14 sm:min-h-[430px] sm:px-6">
          <h1 className="text-scale-hero max-w-lg font-bold text-ink">
            Ethan's Blog
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-16 px-5 pb-12 sm:px-6">
        <section aria-labelledby="home-labs-heading">
          <div className="mb-6 flex items-baseline justify-between gap-4">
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

          <div className="grid gap-6 lg:grid-cols-2">
            <LiquidGlassSurface variant="panel" className="p-6 sm:p-7">
              <EdgeBenchLab compact />
            </LiquidGlassSurface>
            <LiquidGlassSurface variant="panel" className="p-6 sm:p-7">
              <SpringSandboxLab compact />
            </LiquidGlassSurface>
          </div>
        </section>

        <section aria-labelledby="home-writing-heading">
          <div className="mb-5 flex items-baseline justify-between gap-4">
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
            <LiquidGlassSurface
              variant="panel"
              radius={20}
              innerClassName="flex flex-wrap items-center justify-between gap-3 px-6 py-5 text-scale-base text-ink-secondary"
            >
              <span>暂无已发布文章</span>
              <span className="font-mono text-scale-xs text-ink-muted">
                src/content/notes/ · src/content/essays/
              </span>
            </LiquidGlassSurface>
          ) : (
            <div className="space-y-1.5">
              {latestPosts.map((post) => (
                <article key={post.slug} className="group">
                  <a
                    href={routeToHref({ page: "article", slug: post.slug })}
                    onClick={(e) => handleLink(e, { page: "article", slug: post.slug })}
                    className="grid gap-2 rounded-2xl px-4 py-4 -mx-4 transition-colors hover:bg-base sm:grid-cols-[120px_1fr_auto] sm:items-baseline sm:gap-6"
                  >
                    <time
                      dateTime={post.date}
                      className="text-scale-xs text-ink-muted tabular-nums"
                    >
                      {post.date}
                    </time>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-scale-xs font-medium text-accent">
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
