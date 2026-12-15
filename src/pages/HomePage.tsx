import { useEffect, useState, type MouseEvent } from "react";
import { ArrowRight, ArrowUpRight, FlaskConical, Globe, Radio, Sliders } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import {
  InteractiveFieldCanvas,
  type FieldTelemetry,
} from "../components/InteractiveFieldCanvas";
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
  const latestPosts = ALL_POSTS.slice(0, 4);
  const hasPosts = ALL_POSTS.length > 0;

  const handleLink = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  const edgeBadgeText = edge
    ? `${edge.colo} · ${edge.httpProtocol}`
    : "Cloudflare Workers";

  return (
    <div className="space-y-12">
      <section
        aria-label="主视觉与交互场"
        className="relative overflow-hidden rounded-xl border border-line-subtle bg-base"
      >
        <div className="absolute inset-0">
          <InteractiveFieldCanvas
            mode={fieldMode}
            theme={theme}
            onTelemetry={setFieldHud}
          />
        </div>

        <div className="pointer-events-none relative z-10 flex min-h-[360px] flex-col justify-between gap-10 px-6 py-8 sm:min-h-[410px] sm:px-10 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-[1fr_240px] lg:items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-line-default bg-base/90 px-3 py-1 text-scale-xs font-medium text-ink-secondary tabular-nums">
                <Radio className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{edgeBadgeText}</span>
              </div>

              <h1 className="text-scale-hero mt-5 font-bold text-ink">
                Ethan's Blog
              </h1>

              <p className="mt-3 text-scale-sm font-medium tracking-wide text-ink-muted">
                技术笔记 · 生活随笔 · 互动实验
              </p>

              <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3">
                {hasPosts ? (
                  <>
                    <a
                      href={routeToHref({ page: "writing", category: "all" })}
                      onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
                      className="ctrl-lg inline-flex items-center gap-2 rounded-md bg-accent px-4 text-scale-base font-medium text-on-accent transition-colors hover:bg-accent-hover"
                    >
                      <span>阅读全部文章</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={routeToHref({ page: "labs" })}
                      onClick={(e) => handleLink(e, { page: "labs" })}
                      className="ctrl-lg inline-flex items-center gap-2 rounded-md border border-line-default bg-base/90 px-4 text-scale-base font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle"
                    >
                      <FlaskConical className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                      <span>进入实验室</span>
                    </a>
                  </>
                ) : (
                  <>
                    <a
                      href={routeToHref({ page: "labs" })}
                      onClick={(e) => handleLink(e, { page: "labs" })}
                      className="ctrl-lg inline-flex items-center gap-2 rounded-md bg-accent px-4 text-scale-base font-medium text-on-accent transition-colors hover:bg-accent-hover"
                    >
                      <FlaskConical className="h-4 w-4" aria-hidden="true" />
                      <span>打开互动实验室</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <a
                      href={routeToHref({ page: "writing", category: "all" })}
                      onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
                      className="ctrl-lg inline-flex items-center gap-2 rounded-md border border-line-default bg-base/90 px-4 text-scale-base font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle"
                    >
                      <span>文章归档</span>
                    </a>
                  </>
                )}
              </div>
            </div>

            <dl className="hidden space-y-4 border-l border-line-subtle bg-base/80 pl-5 py-1 lg:block">
              <div>
                <dt className="text-scale-xs text-ink-muted">边缘节点</dt>
                <dd className="mt-0.5 font-mono text-scale-sm font-semibold text-ink tabular-nums">
                  {edge ? `${edge.colo} / ${edge.country}` : "连接中..."}
                </dd>
                <dd className="text-scale-xs text-ink-secondary tabular-nums">
                  {edge ? `${edge.httpProtocol} · ${edge.tlsVersion}` : "—"}
                </dd>
              </div>

              <div>
                <dt className="text-scale-xs text-ink-muted">物理场矩阵</dt>
                <dd className="mt-0.5 font-mono text-scale-sm font-medium text-ink tabular-nums">
                  {fieldHud.cols > 0 ? `${fieldHud.cols} × ${fieldHud.rows}` : "—"}
                </dd>
                <dd className="text-scale-xs text-ink-secondary tabular-nums">
                  {fieldHud.active && fieldHud.x !== null && fieldHud.y !== null
                    ? `坐标 ${fieldHud.x}, ${fieldHud.y}`
                    : fieldMode === "still"
                      ? "静默模式"
                      : "静止零算力休眠"}
                </dd>
              </div>

              <div>
                <dt className="text-scale-xs text-ink-muted">内容索引</dt>
                <dd className="mt-0.5 text-scale-sm font-medium text-ink tabular-nums">
                  笔记 {notesCount} · 随笔 {essaysCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-base/85 pt-3.5 -mx-6 px-6 sm:-mx-10 sm:px-10 -mb-8 pb-3.5 sm:-mb-12">
            <span className="text-scale-xs text-ink-muted">
              在画布移动光标或点击任意位置激发物理场
            </span>

            <div
              role="group"
              aria-label="交互画布模式切换"
              className="inline-flex flex-wrap items-center gap-1 rounded-md border border-line-subtle bg-canvas p-0.5"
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
                      "ctrl-sm rounded px-2.5 text-scale-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-accent-soft text-accent"
                        : "text-ink-secondary hover:text-ink"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="labs-teaser-heading">
        <div className="flex items-baseline justify-between gap-4 pb-4">
          <h2 id="labs-teaser-heading" className="text-scale-lg font-semibold text-ink">
            互动实验室
          </h2>
          <a
            href={routeToHref({ page: "labs" })}
            onClick={(e) => handleLink(e, { page: "labs" })}
            className="inline-flex items-center gap-1 text-scale-sm font-medium text-accent transition-colors hover:text-accent-hover"
          >
            <span>进入全部实验</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <a
            href={routeToHref({ page: "labs" })}
            onClick={(e) => handleLink(e, { page: "labs" })}
            className="group flex flex-col justify-between rounded-xl border border-line-subtle bg-base p-5 transition-colors hover:border-line-default"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                  <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Cloudflare 边缘节点探针</span>
                </div>
                <p className="mt-1.5 text-scale-sm text-ink-secondary">
                  实时读取接入机房、协商协议与多轮往返延迟分布。
                </p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                aria-hidden="true"
              />
            </div>

            <div className="mt-5 border-t border-line-subtle pt-4">
              <svg
                viewBox="0 0 280 56"
                className="h-14 w-full overflow-visible"
                aria-hidden="true"
              >
                <line
                  x1="4"
                  y1="48"
                  x2="276"
                  y2="48"
                  stroke="var(--border-subtle)"
                  strokeWidth="1"
                />
                <line
                  x1="4"
                  y1="26"
                  x2="276"
                  y2="26"
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <polyline
                  fill="none"
                  stroke="var(--chart-1)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="8,14 46,32 84,38 122,35 160,29 198,37 236,34 272,36"
                />
                <circle cx="8" cy="14" r="2.8" fill="var(--chart-1)" />
                <circle cx="160" cy="29" r="2.8" fill="var(--chart-1)" />
                <circle cx="272" cy="36" r="2.8" fill="var(--chart-1)" />
              </svg>
              <div className="mt-2 flex items-center justify-between text-scale-xs text-ink-muted tabular-nums">
                <span className="font-mono">/api/edge · /api/ping</span>
                <span>{edge ? `当前节点 ${edge.colo}` : "实时采样"}</span>
              </div>
            </div>
          </a>

          <a
            href={routeToHref({ page: "labs" })}
            onClick={(e) => handleLink(e, { page: "labs" })}
            className="group flex flex-col justify-between rounded-xl border border-line-subtle bg-base p-5 transition-colors hover:border-line-default"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                  <Sliders className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>二阶弹簧物理沙盒</span>
                </div>
                <p className="mt-1.5 text-scale-sm text-ink-secondary">
                  半隐式欧拉实时求解，动态调节刚度、阻尼与质量。
                </p>
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                aria-hidden="true"
              />
            </div>

            <div className="mt-5 border-t border-line-subtle pt-4">
              <svg
                viewBox="0 0 280 56"
                className="h-14 w-full overflow-visible"
                aria-hidden="true"
              >
                <line
                  x1="4"
                  y1="22"
                  x2="276"
                  y2="22"
                  stroke="var(--border-subtle)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <path
                  d="M 8 50 C 26 48, 42 6, 68 12 C 92 18, 108 28, 134 21 C 160 18, 188 23, 272 22"
                  fill="none"
                  stroke="var(--chart-2)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="68" cy="12" r="2.8" fill="var(--chart-2)" />
                <circle cx="272" cy="22" r="2.8" fill="var(--chart-2)" />
              </svg>
              <div className="mt-2 flex items-center justify-between text-scale-xs text-ink-muted tabular-nums">
                <span className="font-mono">k · c · m</span>
                <span>ζ = 0.56 · 欠阻尼回弹</span>
              </div>
            </div>
          </a>
        </div>
      </section>

      <section aria-labelledby="latest-writing-heading">
        <div className="flex items-baseline justify-between gap-4 pb-4">
          <h2 id="latest-writing-heading" className="text-scale-lg font-semibold text-ink">
            最新文章
          </h2>
          {hasPosts && (
            <a
              href={routeToHref({ page: "writing", category: "all" })}
              onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
              className="inline-flex items-center gap-1 text-scale-sm font-medium text-accent transition-colors hover:text-accent-hover"
            >
              <span>查看全部</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {!hasPosts ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line-subtle py-5 text-scale-sm text-ink-muted">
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
                  <div className="flex items-center gap-2 text-scale-xs text-ink-muted tabular-nums">
                    <time dateTime={post.date}>{post.date}</time>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center rounded px-1.5 py-0.5 text-scale-xs font-medium",
                          post.category === "note"
                            ? "bg-accent-soft text-accent"
                            : "bg-subtle text-ink-secondary"
                        )}
                      >
                        {post.category === "note" ? "技术笔记" : "生活随笔"}
                      </span>
                      <h3 className="text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                        {post.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-scale-base text-ink-secondary line-clamp-2">
                      {post.summary}
                    </p>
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
  );
}
