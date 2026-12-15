import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Search,
} from "lucide-react";
import {
  AdminEditor,
  createEmptyDraft,
  draftToPostInput,
  postToDraft,
  type EditorDraft,
} from "../components/AdminEditor";
import {
  createRemotePost,
  deleteRemotePost,
  fetchAuthState,
  fetchRemotePosts,
  loginAdmin,
  logoutAdmin,
  updateRemotePost,
} from "../services/postsApi";
import type { AuthState, BlogPost, PostStatus, RouteView } from "../types/blog";
import { cn } from "../utils/cn";

interface AdminPageProps {
  onPostsChanged: () => Promise<void>;
  onNavigate: (next: RouteView) => void;
  onNotify: (message: string) => void;
}

function formatBackupMarkdown(posts: BlogPost[]): string {
  return posts
    .map((post) => {
      const tags = post.tags.map((tag) => `"${tag.replace(/"/g, '\\"')}"`).join(", ");
      const header = [
        "---",
        `title: "${post.title.replace(/"/g, '\\"')}"`,
        `slug: "${post.slug}"`,
        `category: "${post.category}"`,
        `status: "${post.status ?? "published"}"`,
        `date: "${post.date}"`,
        `tags: [${tags}]`,
        `summary: "${post.summary.replace(/"/g, '\\"')}"`,
        "---",
      ].join("\n");
      return `${header}\n\n${post.body.trim()}\n`;
    })
    .join("\n\n<!-- === POST SEPARATOR === -->\n\n");
}

export function AdminPage({ onPostsChanged, onNavigate, onNotify }: AdminPageProps) {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState("");

  const [draft, setDraft] = useState<EditorDraft>(() => createEmptyDraft());
  const [baselineSnapshot, setBaselineSnapshot] = useState<string>(() =>
    JSON.stringify(createEmptyDraft())
  );
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== baselineSnapshot,
    [draft, baselineSnapshot]
  );

  const loadAdminPosts = useCallback(async (selectSlug?: string | null) => {
    setLoadingPosts(true);
    setLoadError(null);
    try {
      const list = await fetchRemotePosts({ includeDrafts: true });
      setPosts(list);
      if (selectSlug !== undefined) {
        const matched = selectSlug ? list.find((item) => item.slug === selectSlug) : null;
        if (matched) {
          const nextDraft = postToDraft(matched);
          setDraft(nextDraft);
          setBaselineSnapshot(JSON.stringify(nextDraft));
          setSlugTouched(true);
        }
      } else if (list.length > 0) {
        const firstDraft = postToDraft(list[0]);
        setDraft(firstDraft);
        setBaselineSnapshot(JSON.stringify(firstDraft));
        setSlugTouched(true);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "读取后台文章失败");
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAuthState(controller.signal)
      .then((state) => {
        setAuth(state);
        if (state.authenticated) {
          void loadAdminPosts();
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setAuth({ authenticated: false, configured: true });
        setAuthError(err instanceof Error ? err.message : "无法连接服务");
      });
    return () => controller.abort();
  }, [loadAdminPosts]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password.trim() || loggingIn) return;
    setLoggingIn(true);
    setAuthError(null);
    try {
      await loginAdmin(password);
      setPassword("");
      setAuth({ authenticated: true, configured: true });
      onNotify("已进入写作后台");
      await loadAdminPosts();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
      setAuth({ authenticated: false, configured: true });
      setPosts([]);
      const empty = createEmptyDraft();
      setDraft(empty);
      setBaselineSnapshot(JSON.stringify(empty));
      onNotify("已退出写作后台");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "退出登录失败");
    }
  };

  const handleSelectPost = (post: BlogPost) => {
    const nextDraft = postToDraft(post);
    setDraft(nextDraft);
    setBaselineSnapshot(JSON.stringify(nextDraft));
    setSlugTouched(true);
  };

  const handleCreateNew = () => {
    const empty = createEmptyDraft();
    setDraft(empty);
    setBaselineSnapshot(JSON.stringify(empty));
    setSlugTouched(false);
  };

  const handleDraftChange = (patch: Partial<EditorDraft>, markSlugTouched?: boolean) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    if (markSlugTouched) {
      setSlugTouched(true);
    }
  };

  const handleSave = useCallback(
    async (targetStatus: PostStatus) => {
      if (!draft.title.trim()) {
        onNotify("请先填写文章标题");
        return;
      }
      setSaving(true);
      try {
        const input = draftToPostInput(draft, targetStatus);
        const saved = draft.originalSlug
          ? await updateRemotePost(draft.originalSlug, input)
          : await createRemotePost(input);

        const nextDraft = postToDraft(saved);
        setDraft(nextDraft);
        setBaselineSnapshot(JSON.stringify(nextDraft));
        setSlugTouched(true);

        await Promise.all([loadAdminPosts(saved.slug), onPostsChanged()]);
        onNotify(targetStatus === "published" ? "文章已发布并实时上线" : "草稿已保存");
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "保存失败");
      } finally {
        setSaving(false);
      }
    },
    [draft, loadAdminPosts, onNotify, onPostsChanged]
  );

  const handleDelete = async () => {
    if (!draft.originalSlug) return;
    setDeleting(true);
    try {
      await deleteRemotePost(draft.originalSlug);
      const empty = createEmptyDraft();
      setDraft(empty);
      setBaselineSnapshot(JSON.stringify(empty));
      setSlugTouched(false);
      await Promise.all([loadAdminPosts(null), onPostsChanged()]);
      onNotify("文章已删除");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "删除失败");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportAll = () => {
    if (posts.length === 0) {
      onNotify("当前没有可导出的文章");
      return;
    }
    const content = formatBackupMarkdown(posts);
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ethans-blog-backup-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`已导出 ${posts.length} 篇文章备份`);
  };

  const filteredPosts = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) =>
      `${post.title} ${post.slug} ${post.tags.join(" ")}`.toLowerCase().includes(q)
    );
  }, [posts, searchKeyword]);

  if (!auth) {
    return (
      <div className="mx-auto max-w-md py-16">
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-base py-12 text-scale-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>正在检查登录状态...</span>
        </div>
      </div>
    );
  }

  if (!auth.authenticated) {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="rounded-2xl bg-base p-7 sm:p-8">
          <div className="flex items-center gap-2.5 text-ink">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-scale-lg font-semibold text-ink">写作后台</h1>
              <p className="text-scale-xs text-ink-muted">输入管理密码以撰写和发布文章</p>
            </div>
          </div>

          {!auth.configured && (
            <div className="mt-5 rounded-xl bg-warn-soft px-4 py-3 text-scale-xs text-warn">
              服务端尚未设置管理密码密钥，请先在 Cloudflare Workers 中配置 ADMIN_PASSWORD。
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-scale-xs font-medium text-ink-secondary"
              >
                管理密码
              </label>
              <div className="input-shell flex items-center rounded-xl bg-canvas pr-2">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="请输入管理密码"
                  className="ctrl-lg w-full bg-transparent px-3.5 text-scale-base text-ink placeholder:text-ink-muted"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                  className="ctrl-sm inline-flex w-7 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p role="alert" className="text-scale-xs text-danger">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={!password.trim() || loggingIn || !auth.configured}
              className="ctrl-lg inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent text-scale-base font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>进入写作后台</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-scale-xl font-bold text-ink">写作后台</h1>
          <p className="mt-1 text-scale-sm text-ink-muted tabular-nums">
            共 {posts.length} 篇文章 · 发布后立即同步至全站
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-base px-3.5 text-scale-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>导出备份</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-base px-3.5 text-scale-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>退出登录</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-3 rounded-2xl bg-base p-4" aria-label="文章管理列表">
          <button
            type="button"
            onClick={handleCreateNew}
            className="ctrl-md inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-canvas text-scale-sm font-semibold text-accent transition-colors hover:bg-accent-soft cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>新建文章</span>
          </button>

          <div className="input-shell ctrl-md flex items-center gap-2 rounded-full bg-canvas px-3.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              placeholder="搜索文章..."
              aria-label="搜索后台文章"
              className="w-full bg-transparent text-scale-sm text-ink placeholder:text-ink-muted"
            />
          </div>

          {loadError && (
            <div className="rounded-xl bg-danger-soft px-3 py-2 text-scale-xs text-danger">
              {loadError}
            </div>
          )}

          {loadingPosts && posts.length === 0 ? (
            <div className="space-y-2 py-2">
              <div className="h-14 animate-pulse rounded-xl bg-canvas" />
              <div className="h-14 animate-pulse rounded-xl bg-canvas" />
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="rounded-xl bg-canvas px-3 py-8 text-center text-scale-xs text-ink-muted">
              {posts.length === 0 ? "还没有文章，点击上方开始写作" : "没有匹配的文章"}
            </div>
          ) : (
            <div className="max-h-[62vh] space-y-1.5 overflow-y-auto pr-0.5">
              {filteredPosts.map((post) => {
                const selected = draft.originalSlug === post.slug;
                const isPublished = post.status !== "draft";
                return (
                  <button
                    key={post.slug}
                    type="button"
                    onClick={() => handleSelectPost(post)}
                    className={cn(
                      "w-full rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer",
                      selected ? "bg-canvas" : "hover:bg-canvas/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-scale-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isPublished ? "bg-ok" : "bg-warn"
                          )}
                          aria-hidden="true"
                        />
                        {isPublished ? "已发布" : "草稿"}
                      </span>
                      <span className="text-ink-muted tabular-nums">{post.date}</span>
                    </div>
                    <div
                      className={cn(
                        "mt-1 truncate text-scale-sm",
                        selected ? "font-semibold text-accent" : "font-medium text-ink"
                      )}
                    >
                      {post.title}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <AdminEditor
          draft={draft}
          isDirty={isDirty}
          saving={saving}
          deleting={deleting}
          slugTouched={slugTouched}
          onChange={handleDraftChange}
          onSave={handleSave}
          onDelete={handleDelete}
          onNavigate={onNavigate}
        />
      </div>
    </div>
  );
}
