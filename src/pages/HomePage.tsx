import { useState, type MouseEvent } from "react";
import { ArrowRight, ArrowUpRight, Compass, Layers, Radio } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import { PROJECTS } from "../data/projects";
import { InteractiveFieldCanvas } from "../components/InteractiveFieldCanvas";
import type { FieldMode, RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { routeToHref } from "../hooks/useRouter";
import { cn } from "../utils/cn";

interface HomePageProps {
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
}

const FIELD_MODES: { value: FieldMode; label: string }[] = [
  { value: "vector", label: "磁场向量" },
  { value: "ripple", label: "等高波纹" },
  { value: "still", label: "静默" },
];

export function HomePage({ theme, onNavigate }: HomePageProps) {
  const [fieldMode, setFieldMode] = useState<FieldMode>("vector");

  const notesCount = ALL_POSTS.filter((p) => p.category === "note").length;
  const essaysCount = ALL_POSTS.filter((p) => p.category === "essay").length;
  const latestPosts = ALL_POSTS.slice(0, 4);

  const handleLink = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="space-y-14">
      <section
        aria-label="主视觉与交互场"
        className="relative overflow-hidden rounded-xl border border-line-subtle bg-base"
      >
        <div className="absolute inset-0">
          <InteractiveFieldCanvas mode={fieldMode} theme={theme} />
        </div>

        <div className="pointer-events-none relative z-10 flex flex-col justify-between gap-10 px-6 py-10 sm:px-10 sm:py-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-line-default bg-base/90 px-3 py-1 text-scale-xs font-medium text-ink-secondary">
              <Radio className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>运行于 Cloudflare Workers 全球边缘网络</span>
            </div>

            <h1 className="text-scale-hero mt-5 font-bold text-ink">
              写给工程与生活的
              <br />
              交互式数字工坊
            </h1>

            <p className="mt-4 max-w-xl text-scale-md text-ink-secondary">
              记录前端架构、边缘计算与物理交互笔记，偶尔写下生活随笔。每篇技术文章背后，都可以直接动手拆解可运行的实验。
            </p>

            <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-3">
              <a
                href={routeToHref({ page: "writing", category: "all" })}
                onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
                className="ctrl-lg inline-flex items-center gap-2 rounded-md bg-accent px-4 text-scale-base font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                <span>阅读全部文章</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={routeToHref({ page: "projects" })}
                onClick={(e) => handleLink(e, { page: "projects" })}
                className="ctrl-lg inline-flex items-center gap-2 rounded-md border border-line-default bg-base/90 px-4 text-scale-base font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle"
              >
                <Layers className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                <span>进入作品与实验室</span>
              </a>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-base/85 pt-4 -mx-6 px-6 sm:-mx-10 sm:px-10 -mb-10 pb-4 sm:-mb-14">
            <span className="text-scale-xs text-ink-muted">
              在画布移动光标或点击任意位置激发场波 · 静止后自动零算力休眠
            </span>

            <div
              role="group"
              aria-label="交互画布模式切换"
              className="inline-flex items-center gap-1 rounded-md border border-line-subtle bg-canvas p-0.5"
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

      <section aria-label="站点概览指标" className="border-y border-line-subtle py-5">
        <dl className="grid grid-cols-2 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-line-subtle">
          <div className="sm:pr-6">
            <dt className="text-scale-xs text-ink-muted">技术笔记</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              {notesCount}
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                篇
              </span>
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-scale-xs text-ink-muted">生活随笔</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              {essaysCount}
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                篇
              </span>
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-scale-xs text-ink-muted">开源与作品</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              {PROJECTS.length}
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                项
              </span>
            </dd>
          </div>
          <div className="sm:pl-6">
            <dt className="text-scale-xs text-ink-muted">互动实验室</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              2
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                个实时模块
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="latest-writing-heading">
        <div className="flex items-end justify-between gap-4 pb-4">
          <div>
            <h2 id="latest-writing-heading" className="text-scale-lg font-semibold text-ink">
              最新文章
            </h2>
            <p className="mt-1 text-scale-sm text-ink-secondary">
              技术笔记与生活随笔均以纯 Markdown 存放在仓库中。
            </p>
          </div>
          <a
            href={routeToHref({ page: "writing", category: "all" })}
            onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
            className="inline-flex items-center gap-1 text-scale-sm font-medium text-accent transition-colors hover:text-accent-hover"
          >
            <span>查看归档</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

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
      </section>

      <section aria-labelledby="featured-projects-heading">
        <div className="flex items-end justify-between gap-4 pb-4">
          <div>
            <h2 id="featured-projects-heading" className="text-scale-lg font-semibold text-ink">
              精选作品与互动实验
            </h2>
            <p className="mt-1 text-scale-sm text-ink-secondary">
              可直接在浏览器内实测的 Cloudflare 边缘探针与物理动效内核。
            </p>
          </div>
          <a
            href={routeToHref({ page: "projects" })}
            onClick={(e) => handleLink(e, { page: "projects" })}
            className="inline-flex items-center gap-1 text-scale-sm font-medium text-accent transition-colors hover:text-accent-hover"
          >
            <span>进入实验室</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-6 border-t border-line-subtle pt-6 md:grid-cols-3">
          {PROJECTS.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between border-l border-line-subtle pl-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-scale-xs text-ink-muted tabular-nums">
                  <span>{project.year}</span>
                  <span>
                    {project.metricLabel} ·{" "}
                    <strong className="font-semibold text-ink">{project.metricValue}</strong>
                  </span>
                </div>
                <h3 className="mt-2 text-scale-md font-semibold text-ink">{project.name}</h3>
                <p className="mt-1.5 text-scale-sm text-ink-secondary">{project.tagline}</p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line-subtle">
                <span className="font-mono text-scale-xs text-ink-muted">
                  {project.stack.slice(0, 2).join(" / ")}
                </span>
                <a
                  href={routeToHref({ page: "projects" })}
                  onClick={(e) => handleLink(e, { page: "projects" })}
                  className="inline-flex items-center gap-1 text-scale-xs font-medium text-accent hover:text-accent-hover"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{project.labId ? "在线交互" : "查看详情"}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
