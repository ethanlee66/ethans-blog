import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  Link2,
  Moon,
  PenLine,
  Search,
  Sun,
} from "lucide-react";
import type { BlogPost, RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { cn } from "../utils/cn";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  posts: BlogPost[];
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onNotify: (message: string) => void;
}

interface PaletteItem {
  id: string;
  group: "导航" | "文章" | "快捷操作";
  title: string;
  subtitle: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  posts,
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
        subtitle: "最新文章与互动实验室",
        keywords: "home index 首页",
        run: () => onNavigate({ page: "home" }),
      },
      {
        id: "nav-notes",
        group: "导航",
        title: "技术笔记",
        subtitle: "按技术分类浏览文章",
        keywords: "notes tech 技术 笔记",
        run: () => onNavigate({ page: "writing", category: "note" }),
      },
      {
        id: "nav-essays",
        group: "导航",
        title: "生活随笔",
        subtitle: "按随笔分类浏览文章",
        keywords: "essay life 随笔 生活",
        run: () => onNavigate({ page: "writing", category: "essay" }),
      },
      {
        id: "nav-labs",
        group: "导航",
        title: "互动实验室",
        subtitle: "边缘节点探针 · 弹簧物理沙盒",
        keywords: "labs cloudflare spring 实验",
        run: () => onNavigate({ page: "labs" }),
      },
    ];

    const postItems: PaletteItem[] = posts.map((post) => ({
      id: `post-${post.slug}`,
      group: "文章",
      title: post.title,
      subtitle: `${post.category === "note" ? "技术笔记" : "生活随笔"} · ${post.date}`,
      keywords: `${post.title} ${post.summary} ${post.tags.join(" ")}`,
      run: () => onNavigate({ page: "article", slug: post.slug }),
    }));

    const actionItems: PaletteItem[] = [
      {
        id: "act-admin",
        group: "快捷操作",
        title: "写作后台",
        subtitle: "在线撰写、编辑与发布文章",
        keywords: "admin write editor edit 写作 后台 编辑 发布",
        run: () => onNavigate({ page: "admin" }),
      },
      {
        id: "act-theme",
        group: "快捷操作",
        title: theme === "dark" ? "切换为浅色主题" : "切换为深色主题",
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

    return [...navItems, ...postItems, ...actionItems];
  }, [onNavigate, onNotify, onToggleTheme, posts, theme]);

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
    if (id === "act-admin") {
      return <PenLine className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
    }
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
    if (id === "nav-labs") {
      return <FlaskConical className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
    }
    if (group === "文章") {
      return <BookOpen className="h-4 w-4 text-ink-muted" aria-hidden="true" />;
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

          <div className="command-shell group flex items-center gap-3 border-b border-line-subtle px-4 py-3.5 transition-colors">
            <Search
              className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-focus-within:text-accent"
              aria-hidden="true"
            />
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
              placeholder="搜索文章、实验室或输入指令..."
              aria-label="搜索命令或文章"
              className="w-full bg-transparent text-scale-base text-ink placeholder:text-ink-muted"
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
                      isActive ? "bg-subtle text-ink" : "text-ink hover:bg-subtle/60"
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
