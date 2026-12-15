import { useState, type MouseEvent } from "react";
import { ArrowRight, ArrowUpRight, FlaskConical, Globe, Radio, Sliders } from "lucide-react";
import { ALL_POSTS } from "../data/posts";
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
              <span>Cloudflare Workers</span>
            </div>

            <h1 className="text-scale-hero mt-5 font-bold text-ink">
              Ethan's Blog
            </h1>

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
                href={routeToHref({ page: "labs" })}
                onClick={(e) => handleLink(e, { page: "labs" })}
                className="ctrl-lg inline-flex items-center gap-2 rounded-md border border-line-default bg-base/90 px-4 text-scale-base font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle"
              >
                <FlaskConical className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                <span>打开互动实验室</span>
              </a>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-base/85 pt-4 -mx-6 px-6 sm:-mx-10 sm:px-10 -mb-10 pb-4 sm:-mb-14">
            <span className="text-scale-xs text-ink-muted">
              在画布移动光标或点击任意位置激发场波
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
        <dl className="grid grid-cols-3 gap-y-5 divide-x divide-line-subtle">
          <div className="pr-4 sm:pr-6">
            <dt className="text-scale-xs text-ink-muted">技术笔记</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              {notesCount}
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                篇
              </span>
            </dd>
          </div>
          <div className="px-4 sm:px-6">
            <dt className="text-scale-xs text-ink-muted">生活随笔</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              {essaysCount}
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                篇
              </span>
            </dd>
          </div>
          <div className="pl-4 sm:pl-6">
            <dt className="text-scale-xs text-ink-muted">互动实验室</dt>
            <dd className="text-scale-xl mt-1 font-bold text-ink tabular-nums">
              2
              <span className="ml-1 text-scale-sm font-normal tracking-normal text-ink-muted">
                个模块
              </span>
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="latest-writing-heading">
        <div className="flex items-baseline justify-between gap-4 pb-4">
          <h2 id="latest-writing-heading" className="text-scale-lg font-semibold text-ink">
            最新文章
          </h2>
          <a
            href={routeToHref({ page: "writing", category: "all" })}
            onClick={(e) => handleLink(e, { page: "writing", category: "all" })}
            className="inline-flex items-center gap-1 text-scale-sm font-medium text-accent transition-colors hover:text-accent-hover"
          >
            <span>查看全部</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        {latestPosts.length === 0 ? (
          <div className="border-y border-line-subtle py-10 text-center">
            <p className="text-scale-base font-medium text-ink">暂无文章</p>
            <p className="mt-1 text-scale-sm text-ink-muted">
              在 <code className="font-mono">src/content/notes/</code> 或{" "}
              <code className="font-mono">src/content/essays/</code> 添加 Markdown 文件即可发布。
            </p>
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
            <span>进入实验室</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid gap-6 border-t border-line-subtle pt-6 sm:grid-cols-2">
          <a
            href={routeToHref({ page: "labs" })}
            onClick={(e) => handleLink(e, { page: "labs" })}
            className="group flex items-start justify-between gap-4 border-l border-line-subtle pl-4"
          >
            <div>
              <div className="flex items-center gap-2 text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Cloudflare 边缘节点探针</span>
              </div>
              <p className="mt-1.5 text-scale-sm text-ink-secondary">
                实时读取当前接入的边缘机房、协议版本与多轮往返延迟曲线。
              </p>
            </div>
            <ArrowUpRight
              className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </a>

          <a
            href={routeToHref({ page: "labs" })}
            onClick={(e) => handleLink(e, { page: "labs" })}
            className="group flex items-start justify-between gap-4 border-l border-line-subtle pl-4"
          >
            <div>
              <div className="flex items-center gap-2 text-scale-md font-semibold text-ink transition-colors group-hover:text-accent">
                <Sliders className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>二阶弹簧物理沙盒</span>
              </div>
              <p className="mt-1.5 text-scale-sm text-ink-secondary">
                在线调节刚度、阻尼与质量，实时观察振子运动与阻尼比响应曲线。
              </p>
            </div>
            <ArrowUpRight
              className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </a>
        </div>
      </section>
    </div>
  );
}
