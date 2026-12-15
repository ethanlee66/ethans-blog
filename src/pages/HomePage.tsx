import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import {
  TopographicCanvas,
  type TopoTelemetry,
} from "../components/TopographicCanvas";
import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import { fetchEdgeTelemetry } from "../services/edgeApi";
import type { EdgeTelemetry, RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { routeToHref } from "../hooks/useRouter";

interface HomePageProps {
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
}

export function HomePage({ theme, onNavigate }: HomePageProps) {
  const [edge, setEdge] = useState<EdgeTelemetry | null>(null);
  const [topoHud, setTopoHud] = useState<TopoTelemetry>({
    x: null,
    y: null,
    elevation: null,
    levels: 9,
    active: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchEdgeTelemetry(controller.signal)
      .then((data) => setEdge(data))
      .catch(() => {
        // 首页遥测为增强展示，失败时安静降级
      });
    return () => controller.abort();
  }, []);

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
        aria-label="等高线地形交互主视觉"
        className="relative w-full overflow-hidden border-b border-line-subtle bg-canvas"
      >
        <div className="absolute inset-0">
          <TopographicCanvas theme={theme} onTelemetry={setTopoHud} />
        </div>

        <div className="pointer-events-none relative z-10 mx-auto flex min-h-[420px] max-w-6xl flex-col justify-end px-5 pt-20 pb-14 sm:min-h-[480px] sm:px-8 sm:pt-24 sm:pb-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_240px] lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-scale-xs text-ink-secondary tabular-nums">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ok" />
                <span>
                  {edge
                    ? `EDGE ${edge.colo} · ${edge.httpProtocol} · ${edge.tlsVersion}`
                    : "CLOUDFLARE WORKERS"}
                </span>
              </div>

              <h1 className="text-scale-hero mt-4 font-bold text-ink">
                Ethan's Blog
              </h1>

              <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-6">
                <a
                  href={routeToHref({ page: "writing", category: "all" })}
                  onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
                  className="group inline-flex items-center gap-2 text-scale-base font-medium text-ink transition-colors hover:text-accent"
                >
                  <span className="font-mono text-scale-xs text-ink-muted">01</span>
                  <span className="border-b border-line-strong pb-0.5 transition-colors group-hover:border-accent">
                    文章归档
                  </span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>

                <a
                  href={routeToHref({ page: "labs" })}
                  onClick={(e) => handleLink(e, { page: "labs" })}
                  className="group inline-flex items-center gap-2 text-scale-base font-medium text-ink transition-colors hover:text-accent"
                >
                  <span className="font-mono text-scale-xs text-ink-muted">02</span>
                  <span className="border-b border-line-strong pb-0.5 transition-colors group-hover:border-accent">
                    互动实验室
                  </span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>

            <dl className="hidden space-y-3.5 border-l border-line-subtle pl-5 lg:block">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-scale-xs text-ink-muted">EDGE</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {edge ? `${edge.colo} / ${edge.country}` : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-scale-xs text-ink-muted">CONTOUR</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {topoHud.levels} ISO
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-scale-xs text-ink-muted">ELEV</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {topoHud.active && topoHud.elevation !== null
                    ? `${topoHud.elevation >= 0 ? "+" : ""}${topoHud.elevation.toFixed(2)}`
                    : "REST"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-scale-xs text-ink-muted">INDEX</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {notesCount}N · {essaysCount}E
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <section aria-labelledby="home-labs-heading" className="py-14">
          <div className="flex items-baseline justify-between gap-4 border-b border-line-subtle pb-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-scale-xs text-accent">01</span>
              <h2 id="home-labs-heading" className="text-scale-lg font-semibold text-ink">
                实时工程实验
              </h2>
            </div>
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
              <EdgeBenchLab compact indexCode="01.A" />
            </div>
            <div className="py-8 lg:pl-10">
              <SpringSandboxLab compact indexCode="01.B" />
            </div>
          </div>
        </section>

        <section
          aria-labelledby="home-writing-heading"
          className="border-t border-line-subtle py-14"
        >
          <div className="flex items-baseline justify-between gap-4 pb-6">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-scale-xs text-accent">02</span>
              <h2 id="home-writing-heading" className="text-scale-lg font-semibold text-ink">
                最新文章
              </h2>
            </div>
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
                        <span className="font-mono text-scale-xs text-accent">
                          {post.category === "note" ? "NOTE" : "ESSAY"}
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
                      <span>{post.readingMinutes} min</span>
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
