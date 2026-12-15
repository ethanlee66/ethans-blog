import { useCallback, useEffect, useState } from "react";
import { Navbar } from "./components/Navbar";
import { CommandPalette } from "./components/CommandPalette";
import { HomePage } from "./pages/HomePage";
import { WritingPage } from "./pages/WritingPage";
import { ArticlePage } from "./pages/ArticlePage";
import { LabsPage } from "./pages/LabsPage";
import { AdminPage } from "./pages/AdminPage";
import { useTheme } from "./hooks/useTheme";
import { useRouter } from "./hooks/useRouter";
import { usePosts } from "./hooks/usePosts";

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { route, navigate } = useRouter();
  const { posts, loading: postsLoading, error: postsError, reload: reloadPosts } = usePosts();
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

      <main className="flex-1 w-full">
        {route.page === "home" ? (
          <HomePage
            theme={theme}
            posts={posts}
            postsLoading={postsLoading}
            postsError={postsError}
            onRetryPosts={() => {
              void reloadPosts();
            }}
            onNavigate={navigate}
          />
        ) : route.page === "admin" ? (
          <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-6 sm:py-10">
            <AdminPage
              onPostsChanged={reloadPosts}
              onNavigate={navigate}
              onNotify={showToast}
            />
          </div>
        ) : (
          <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-6 sm:py-12">
            {route.page === "writing" && (
              <WritingPage
                key={route.category ?? "all"}
                posts={posts}
                loading={postsLoading}
                error={postsError}
                onRetry={() => {
                  void reloadPosts();
                }}
                initialCategory={route.category}
                onNavigate={navigate}
              />
            )}
            {route.page === "article" && (
              <ArticlePage
                slug={route.slug}
                posts={posts}
                loading={postsLoading}
                onNavigate={navigate}
                onNotify={showToast}
              />
            )}
            {route.page === "labs" && <LabsPage />}
          </div>
        )}
      </main>

      <footer className="py-10">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 text-scale-xs text-ink-muted sm:px-6">
          <div className="tabular-nums">© {new Date().getFullYear()} Ethan's Blog</div>
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="text-scale-xs text-ink-secondary transition-colors hover:text-accent cursor-pointer"
          >
            按 ⌘K 快速检索
          </button>
        </div>
      </footer>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        posts={posts}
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
