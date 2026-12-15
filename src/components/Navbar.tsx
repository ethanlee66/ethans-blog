import type { MouseEvent } from "react";
import { Command, Moon, Sun, Terminal } from "lucide-react";
import type { RouteView } from "../types/blog";
import type { ThemeMode } from "../hooks/useTheme";
import { routeToHref } from "../hooks/useRouter";
import { cn } from "../utils/cn";

interface NavbarProps {
  route: RouteView;
  theme: ThemeMode;
  onNavigate: (next: RouteView) => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
  onOpenCommand: () => void;
}

const NAV_ITEMS: { label: string; target: RouteView; match: (r: RouteView) => boolean }[] = [
  { label: "首页", target: { page: "home" }, match: (r) => r.page === "home" },
  {
    label: "文章",
    target: { page: "writing", category: "all" },
    match: (r) => r.page === "writing" || r.page === "article",
  },
  { label: "作品与实验", target: { page: "projects" }, match: (r) => r.page === "projects" },
  { label: "关于", target: { page: "about" }, match: (r) => r.page === "about" },
];

export function Navbar({
  route,
  theme,
  onNavigate,
  onToggleTheme,
  onOpenCommand,
}: NavbarProps) {
  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, target: RouteView) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(target);
  };

  const handleThemeClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    onToggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <header className="nav-glass sticky top-0 z-40 border-b border-line-subtle">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, { page: "home" })}
          className="inline-flex items-center gap-2 text-scale-base font-semibold tracking-tight text-ink transition-colors hover:text-accent"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-line-default bg-base text-accent">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>Ethan's Blog</span>
        </a>

        <nav aria-label="主导航" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = item.match(route);
            return (
              <a
                key={item.label}
                href={routeToHref(item.target)}
                onClick={(e) => handleLinkClick(e, item.target)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "ctrl-md inline-flex items-center rounded-md px-3 text-scale-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-ink-secondary hover:bg-subtle hover:text-ink"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommand}
            aria-label="打开命令面板"
            className="ctrl-md inline-flex items-center gap-2 rounded-md border border-line-default bg-base px-2.5 text-scale-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
          >
            <Command className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">命令面板</span>
            <kbd className="rounded border border-line-subtle bg-subtle px-1.5 py-0.5 font-mono text-scale-xs text-ink-muted">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleThemeClick}
            aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
            className="ctrl-md inline-flex w-8 items-center justify-center rounded-md border border-line-default bg-base text-ink-secondary transition-colors hover:border-line-strong hover:text-ink cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <nav
        aria-label="移动端主导航"
        className="flex items-center gap-1 overflow-x-auto border-t border-line-subtle px-4 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.match(route);
          return (
            <a
              key={item.label}
              href={routeToHref(item.target)}
              onClick={(e) => handleLinkClick(e, item.target)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "ctrl-sm inline-flex shrink-0 items-center rounded-md px-2.5 text-scale-sm font-medium transition-colors",
                active ? "bg-accent-soft text-accent" : "text-ink-secondary hover:text-ink"
              )}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
