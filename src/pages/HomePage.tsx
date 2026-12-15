import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import {
  InteractiveFieldCanvas,
  type FieldTelemetry,
} from "../components/InteractiveFieldCanvas";
import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import { fetchEdgeTelemetry } from "../services/edgeApi";
import type { EdgeTelemetry, FieldMode, RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { routeToHref } from "../hooks/useRouter";
import { cn } from "../utils/cn";

interface HomePageProps {
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
}

const FIELD_MODES: { value: FieldMode; label: string }[] = [
  { value: "gravity", label: "引力点阵" },
  { value: "vector", label: "磁场向量" },
  { value: "ripple", label: "等高波纹" },
  { value: "still", label: "静默" },
];

export function HomePage({ theme, onNavigate }: HomePageProps) {
  const [fieldMode, setFieldMode] = useState<FieldMode>("gravity");
  const [edge, setEdge] = useState<EdgeTelemetry | null>(null);
  const [fieldHud, setFieldHud] = useState<FieldTelemetry>({
    x: null,
    y: null,
    cols: 0,
    rows: 0,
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
        aria-label="全宽交互主视觉"
        className="relative w-full overflow-hidden border-b border-line-subtle bg-canvas"
      >
        <div className="absolute inset-0">
          <InteractiveFieldCanvas
            mode={fieldMode}
            theme={theme}
            onTelemetry={setFieldHud}
          />
        </div>

        <div className="pointer-events-none relative z-10 mx-auto flex min-h-[430px] max-w-6xl flex-col justify-between px-5 pt-12 pb-6 sm:min-h-[500px] sm:px-8 sm:pt-16">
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
                <dt className="text-scale-xs text-ink-muted">MATRIX</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {fieldHud.cols > 0 ? `${fieldHud.cols} × ${fieldHud.rows}` : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-scale-xs text-ink-muted">CURSOR</dt>
                <dd className="font-mono text-scale-xs font-medium text-ink tabular-nums">
                  {fieldHud.active && fieldHud.x !== null && fieldHud.y !== null
                    ? `${fieldHud.x}, ${fieldHud.y}`
                    : "IDLE"}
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

          <div className="pointer-events-auto mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line-subtle pt-4">
            <span className="text-scale-xs text-ink-muted">
              移动光标或点击任意区域激发物理场
            </span>

            <div
              role="group"
              aria-label="交互画布模式切换"
              className="flex flex-wrap items-center gap-4"
            >
              {FIELD_MODES.map((item) => {
                const active = fieldMode === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFieldMode(item.value)}
                    className={cn(
                      "relative pb-1 text-scale-sm font-medium transition-colors cursor-pointer",
                      active ? "text-accent" : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[1.5px] bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>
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
