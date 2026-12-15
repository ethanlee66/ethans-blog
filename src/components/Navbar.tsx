import type { MouseEvent } from "react";
import { Command, Moon, Sun } from "lucide-react";
import { LiquidGlassSurface } from "./LiquidGlassSurface";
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
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <LiquidGlassSurface
          variant="nav"
          radius={28}
          innerClassName="flex h-14 items-center justify-between gap-3 px-4"
        >
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, { page: "home" })}
            className="inline-flex shrink-0 items-center rounded-full px-2 py-1 text-scale-md font-semibold tracking-tight text-ink transition-colors hover:text-accent"
          >
            Ethan's Blog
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
                    "ctrl-md inline-flex shrink-0 items-center rounded-full px-4 text-scale-base font-medium transition-all",
                    active
                      ? "glass-pill-active text-ink"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="打开命令面板"
              className="ctrl-md inline-flex items-center gap-1.5 rounded-full px-3 text-scale-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <Command className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono text-scale-sm text-ink-muted">⌘K</span>
            </button>

            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
              className="ctrl-md inline-flex w-8 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </LiquidGlassSurface>
      </div>

      <div className="mx-auto mt-2 max-w-5xl md:hidden">
        <LiquidGlassSurface
          variant="nav"
          radius={24}
          innerClassName="p-1"
        >
          <nav aria-label="移动端主导航" className="flex w-full items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(route);
              return (
                <a
                  key={item.label}
                  href={routeToHref(item.target)}
                  onClick={(e) => handleLinkClick(e, item.target)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "ctrl-sm inline-flex flex-1 items-center justify-center rounded-full px-3 text-scale-sm font-medium transition-all",
                    active ? "glass-pill-active text-ink" : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </LiquidGlassSurface>
      </div>
    </header>
  );
}
