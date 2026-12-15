import { useCallback, useEffect, useState } from "react";
import { Navbar } from "./components/Navbar";
import { CommandPalette } from "./components/CommandPalette";
import { HomePage } from "./pages/HomePage";
import { WritingPage } from "./pages/WritingPage";
import { ArticlePage } from "./pages/ArticlePage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { AboutPage } from "./pages/AboutPage";
import { useTheme } from "./hooks/useTheme";
import { useRouter } from "./hooks/useRouter";

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { route, navigate } = useRouter();
  const [commandOpen, setCommandOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas text-ink">
      <Navbar
        route={route}
        theme={theme}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onOpenCommand={() => setCommandOpen(true)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {route.page === "home" && <HomePage theme={theme} onNavigate={navigate} />}
        {route.page === "writing" && (
          <WritingPage
            key={route.category ?? "all"}
            initialCategory={route.category}
            onNavigate={navigate}
          />
        )}
        {route.page === "article" && (
          <ArticlePage
            slug={route.slug}
            onNavigate={navigate}
            onNotify={showToast}
          />
        )}
        {route.page === "projects" && <ProjectsPage />}
        {route.page === "about" && <AboutPage />}
      </main>

      <footer className="border-t border-line-subtle">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-scale-xs text-ink-muted sm:px-6">
          <div className="tabular-nums">
            © {new Date().getFullYear()} Ethan's Blog · Built with React + Vite + Cloudflare Workers
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="text-scale-xs text-ink-secondary transition-colors hover:text-accent cursor-pointer"
            >
              按 ⌘K 快速检索
            </button>
            <span>·</span>
            <span>Markdown 驱动 · 零追踪脚本</span>
          </div>
        </div>
      </footer>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        theme={theme}
        onNavigate={navigate}
        onToggleTheme={toggleTheme}
        onNotify={showToast}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="popover-surface fixed right-5 bottom-5 z-50 rounded-lg border border-line-default px-4 py-2.5 text-scale-sm font-medium text-ink"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
