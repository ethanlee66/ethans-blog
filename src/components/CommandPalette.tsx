import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Link2,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { ALL_POSTS } from "../data/posts";
import { PROJECTS } from "../data/projects";
import type { RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { cn } from "../utils/cn";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onNotify: (message: string) => void;
}

interface PaletteItem {
  id: string;
  group: "导航" | "文章" | "作品" | "快捷操作";
  title: string;
  subtitle: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  theme,
  onNavigate,
  onToggleTheme,
  onNotify,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const items = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = [
      {
        id: "nav-home",
        group: "导航",
        title: "返回首页",
        subtitle: "交互场画布与最新动态",
        keywords: "home index 首页",
        run: () => onNavigate({ page: "home" }),
      },
      {
        id: "nav-notes",
        group: "导航",
        title: "技术笔记",
        subtitle: "前端工程、Cloudflare 与交互动效",
        keywords: "notes tech 技术 笔记",
        run: () => onNavigate({ page: "writing", category: "note" }),
      },
      {
        id: "nav-essays",
        group: "导航",
        title: "生活随笔",
        subtitle: "日常记录与长期主义思考",
        keywords: "essay life 随笔 生活",
        run: () => onNavigate({ page: "writing", category: "essay" }),
      },
      {
        id: "nav-projects",
        group: "导航",
        title: "作品集与互动实验室",
        subtitle: "边缘测速探针 · 弹簧物理沙盒",
        keywords: "projects lab portfolio 作品 实验",
        run: () => onNavigate({ page: "projects" }),
      },
      {
        id: "nav-about",
        group: "导航",
        title: "关于与部署说明",
        subtitle: "站点架构与 Cloudflare 上线指南",
        keywords: "about deploy cloudflare 关于",
        run: () => onNavigate({ page: "about" }),
      },
    ];

    const postItems: PaletteItem[] = ALL_POSTS.map((post) => ({
      id: `post-${post.slug}`,
      group: "文章",
      title: post.title,
      subtitle: `${post.category === "note" ? "技术笔记" : "生活随笔"} · ${post.date}`,
      keywords: `${post.title} ${post.summary} ${post.tags.join(" ")}`,
      run: () => onNavigate({ page: "article", slug: post.slug }),
    }));

    const projectItems: PaletteItem[] = PROJECTS.map((project) => ({
      id: `proj-${project.id}`,
      group: "作品",
      title: project.name,
      subtitle: project.tagline,
      keywords: `${project.name} ${project.tagline} ${project.stack.join(" ")}`,
      run: () => onNavigate({ page: "projects" }),
    }));

    const actionItems: PaletteItem[] = [
      {
        id: "act-theme",
        group: "快捷操作",
        title: theme === "dark" ? "切换为浅色编辑纸张主题" : "切换为深色曜石主题",
        subtitle: "View Transitions 主题切换",
        keywords: "theme dark light 主题 深色 浅色",
        run: () =>
          onToggleTheme({
            x: window.innerWidth / 2,
            y: window.innerHeight / 3,
          }),
      },
      {
        id: "act-copy-url",
        group: "快捷操作",
        title: "复制当前页面链接",
        subtitle: window.location.href,
        keywords: "copy url share 复制 链接",
        run: () => {
          navigator.clipboard
            .writeText(window.location.href)
            .then(() => onNotify("已复制当前页面链接"))
            .catch(() => onNotify("复制失败，请手动复制地址栏链接"));
        },
      },
    ];

    return [...navItems, ...postItems, ...projectItems, ...actionItems];
  }, [onNavigate, onNotify, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  const boundedIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  const executeItem = (item: PaletteItem) => {
    onOpenChange(false);
    setQuery("");
    item.run();
  };

  const renderGroupIcon = (group: PaletteItem["group"], id: string) => {
    if (id === "act-theme") {
      return theme === "dark" ? (
        <Sun className="h-4 w-4 text-ink-muted" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
      );
    }
    if (id === "act-copy-url") {
      return <Link2 className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
    }
    if (group === "文章") {
      return <BookOpen className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
    }
    if (group === "作品") {
      return <FlaskConical className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
    }
    return <Compass className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setQuery("");
          setActiveIndex(0);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--surface-overlay)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="popover-surface fixed top-[14vh] left-1/2 z-50 w-[min(92vw,36rem)] -translate-x-1/2 overflow-hidden rounded-xl border border-line-default"
        >
          <Dialog.Title className="sr-only">站点命令面板</Dialog.Title>

          <div className="input-shell flex items-center gap-2.5 border-b border-line-subtle px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filtered.length > 0 ? (prev + 1) % filtered.length : 0
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
                  );
                } else if (e.key === "Enter" && filtered[boundedIndex]) {
                  e.preventDefault();
                  executeItem(filtered[boundedIndex]);
                }
              }}
              placeholder="搜索文章、作品、实验或输入指令..."
              aria-label="搜索命令或文章"
              className="w-full bg-transparent text-scale-base text-ink placeholder:text-ink-muted focus-visible:outline-none"
            />
            <kbd className="shrink-0 rounded border border-line-subtle bg-subtle px-1.5 py-0.5 font-mono text-scale-xs text-ink-muted">
              ESC
            </kbd>
          </div>

          <div className="max-h-[52vh] overflow-y-auto p-2" role="listbox" aria-label="匹配结果">
            {filtered.length === 0 ? (
              <div className="px-4 py-10 text-center text-scale-sm text-ink-muted">
                未找到与「{query}」匹配的内容
              </div>
            ) : (
              filtered.map((item, idx) => {
                const isActive = idx === boundedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeItem(item)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer",
                      isActive ? "bg-accent-soft text-ink" : "text-ink hover:bg-subtle"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0">{renderGroupIcon(item.group, item.id)}</span>
                      <div className="min-w-0">
                        <div className="truncate text-scale-base font-medium text-ink">
                          {item.title}
                        </div>
                        <div className="truncate text-scale-xs text-ink-secondary">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-scale-xs text-ink-muted">{item.group}</span>
                      {isActive && (
                        <ArrowRight className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-line-subtle bg-subtle/40 px-4 py-2 text-scale-xs text-ink-muted">
            <span>↑ ↓ 选择 · Enter 打开</span>
            <span className="tabular-nums">{filtered.length} 项可用</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
