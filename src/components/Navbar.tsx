import type { MouseEvent } from "react";
import { Command, Moon, Sun } from "lucide-react";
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
  { label: "实验室", target: { page: "labs" }, match: (r) => r.page === "labs" },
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
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, { page: "home" })}
          className="inline-flex items-center gap-2.5 text-scale-md font-semibold tracking-tight text-ink transition-colors hover:text-accent"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-accent"
          />
          <span>Ethan's Blog</span>
        </a>

        <nav aria-label="主导航" className="hidden h-full items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = item.match(route);
            return (
              <a
                key={item.label}
                href={routeToHref(item.target)}
                onClick={(e) => handleLinkClick(e, item.target)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-full items-center text-scale-base font-medium transition-colors",
                  active ? "text-ink" : "text-ink-muted hover:text-ink"
                )}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-accent"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenCommand}
            aria-label="打开命令面板"
            className="ctrl-md inline-flex items-center gap-1.5 rounded-md px-2.5 text-scale-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <Command className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono text-scale-sm text-ink-muted">⌘K</span>
          </button>

          <span aria-hidden="true" className="h-3.5 w-px bg-line-subtle" />

          <button
            type="button"
            onClick={handleThemeClick}
            aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
            className="ctrl-md inline-flex w-8 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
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
        className="flex items-center gap-6 overflow-x-auto border-t border-line-subtle px-5 md:hidden"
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
                "relative shrink-0 py-2.5 text-scale-base font-medium transition-colors",
                active ? "text-ink" : "text-ink-muted hover:text-ink"
              )}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-accent"
                />
              )}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
