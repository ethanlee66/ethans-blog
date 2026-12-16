import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Columns2,
  ExternalLink,
  Eye,
  FileEdit,
  Loader2,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import type { BlogPost, PostCategory, PostInput, PostStatus, RouteView } from "../types/blog";
import { estimateReadingStats } from "../utils/markdown";
import { cn } from "../utils/cn";

export interface EditorDraft {
  originalSlug: string | null;
  title: string;
  slug: string;
  summary: string;
  category: PostCategory;
  tagsText: string;
  date: string;
  body: string;
  status: PostStatus;
}

type ViewMode = "split" | "write" | "preview";

interface AdminEditorProps {
  draft: EditorDraft;
  isDirty: boolean;
  saving: boolean;
  deleting: boolean;
  slugTouched: boolean;
  onChange: (patch: Partial<EditorDraft>, markSlugTouched?: boolean) => void;
  onSave: (targetStatus: PostStatus) => void;
  onDelete: () => void;
  onNavigate: (next: RouteView) => void;
}

export function slugifyTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function postToDraft(post: BlogPost): EditorDraft {
  return {
    originalSlug: post.slug,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    category: post.category,
    tagsText: post.tags.join(", "),
    date: post.date,
    body: post.body,
    status: post.status ?? "published",
  };
}

export function createEmptyDraft(): EditorDraft {
  return {
    originalSlug: null,
    title: "",
    slug: "",
    summary: "",
    category: "note",
    tagsText: "",
    date: new Date().toISOString().slice(0, 10),
    body: "",
    status: "draft",
  };
}

export function draftToPostInput(draft: EditorDraft, status: PostStatus): PostInput {
  const tags = draft.tagsText
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean);
  return {
    slug: draft.slug.trim() || slugifyTitle(draft.title) || `post-${Date.now()}`,
    title: draft.title.trim(),
    summary: draft.summary.trim(),
    category: draft.category,
    tags,
    body: draft.body,
    status,
    date: /^\d{4}-\d{2}-\d{2}$/.test(draft.date.trim())
      ? draft.date.trim()
      : new Date().toISOString().slice(0, 10),
  };
}

const VIEW_MODES: { value: ViewMode; label: string }[] = [
  { value: "split", label: "分栏预览" },
  { value: "write", label: "写作" },
  { value: "preview", label: "预览" },
];

export function AdminEditor({
  draft,
  isDirty,
  saving,
  deleting,
  slugTouched,
  onChange,
  onSave,
  onDelete,
  onNavigate,
}: AdminEditorProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const stats = useMemo(() => estimateReadingStats(draft.body), [draft.body]);
  const isEditingExisting = draft.originalSlug !== null;
  const canSubmit = draft.title.trim().length > 0 && !saving && !deleting;

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (draft.title.trim().length > 0 && !saving && !deleting) {
          onSave(draft.status);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleting, draft.status, draft.title, onSave, saving]);

  const handleTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    const target = event.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const nextBody = `${draft.body.slice(0, start)}  ${draft.body.slice(end)}`;
    onChange({ body: nextBody });
    window.requestAnimationFrame(() => {
      target.selectionStart = start + 2;
      target.selectionEnd = start + 2;
    });
  };

  const handleTitleChange = (value: string) => {
    if (!isEditingExisting && !slugTouched) {
      onChange({ title: value, slug: slugifyTitle(value) });
    } else {
      onChange({ title: value });
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-base px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-scale-xs font-medium text-ink-secondary">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                draft.status === "published" ? "bg-ok" : "bg-warn"
              )}
              aria-hidden="true"
            />
            {isEditingExisting
              ? draft.status === "published"
                ? "已发布"
                : "草稿"
              : "新建文章"}
          </span>

          {isDirty && (
            <span className="text-scale-xs text-ink-muted">有未保存改动 · ⌘S 保存</span>
          )}

          <span className="text-scale-xs text-ink-muted tabular-nums">
            {stats.wordCount} 字 · 约 {stats.readingMinutes} 分钟
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="编辑器视图切换"
            className="inline-flex items-center gap-0.5 rounded-full bg-canvas p-1"
          >
            {VIEW_MODES.map((mode) => {
              const active = viewMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMode(mode.value)}
                  className={cn(
                    "ctrl-sm inline-flex items-center gap-1.5 rounded-full px-3 text-scale-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-base font-semibold text-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  {mode.value === "split" && (
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {mode.value === "write" && (
                    <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {mode.value === "preview" && (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {isEditingExisting && draft.status === "published" && draft.originalSlug && (
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: "article", slug: draft.originalSlug ?? draft.slug })
              }
              className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-canvas px-3.5 text-scale-sm font-medium text-ink-secondary transition-colors hover:text-accent cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>查看</span>
            </button>
          )}

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSave("draft")}
            className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-canvas px-3.5 text-scale-sm font-medium text-ink transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>存为草稿</span>
          </button>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onSave("published")}
            className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-accent px-4 text-scale-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{draft.status === "published" && isEditingExisting ? "更新发布" : "立即发布"}</span>
          </button>

          {isEditingExisting && (
            <button
              type="button"
              disabled={saving || deleting}
              onClick={() => setDeleteDialogOpen(true)}
              aria-label="删除当前文章"
              className="ctrl-md inline-flex w-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl bg-base p-5">
        <div>
          <label htmlFor="post-title" className="sr-only">
            文章标题
          </label>
          <input
            id="post-title"
            type="text"
            value={draft.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="输入文章标题..."
            className="w-full rounded-xl bg-canvas px-4 py-3 text-scale-lg font-semibold text-ink placeholder:text-ink-muted"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5">
            <span className="block text-scale-xs font-medium text-ink-muted">分类</span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1">
              {(
                [
                  { value: "note", label: "技术笔记" },
                  { value: "essay", label: "生活随笔" },
                ] as const
              ).map((item) => {
                const active = draft.category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ category: item.value })}
                    className={cn(
                      "ctrl-sm rounded-lg text-scale-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-accent-soft font-semibold text-accent"
                        : "text-ink-secondary hover:text-ink"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-date" className="block text-scale-xs font-medium text-ink-muted">
              日期
            </label>
            <input
              id="post-date"
              type="date"
              value={draft.date}
              onChange={(e) => onChange({ date: e.target.value })}
              className="ctrl-lg w-full rounded-xl bg-canvas px-3.5 text-scale-sm text-ink tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-slug" className="block text-scale-xs font-medium text-ink-muted">
              路径标识 (Slug)
            </label>
            <input
              id="post-slug"
              type="text"
              value={draft.slug}
              onChange={(e) => onChange({ slug: e.target.value }, true)}
              placeholder="cloudflare-d1-notes"
              className="ctrl-lg w-full rounded-xl bg-canvas px-3.5 font-mono text-scale-sm text-ink placeholder:text-ink-muted"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="post-tags" className="block text-scale-xs font-medium text-ink-muted">
              标签（逗号分隔）
            </label>
            <input
              id="post-tags"
              type="text"
              value={draft.tagsText}
              onChange={(e) => onChange({ tagsText: e.target.value })}
              placeholder="Cloudflare, React, 随笔"
              className="ctrl-lg w-full rounded-xl bg-canvas px-3.5 text-scale-sm text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="post-summary" className="block text-scale-xs font-medium text-ink-muted">
            摘要（展示在首页与列表页）
          </label>
          <input
            id="post-summary"
            type="text"
            value={draft.summary}
            onChange={(e) => onChange({ summary: e.target.value })}
            placeholder="一句话概括这篇文章的核心内容..."
            className="ctrl-lg w-full rounded-xl bg-canvas px-3.5 text-scale-base text-ink placeholder:text-ink-muted"
          />
        </div>
      </div>

      <div
        className={cn(
          "grid gap-5",
          viewMode === "split" ? "lg:grid-cols-2" : "grid-cols-1"
        )}
      >
        {(viewMode === "split" || viewMode === "write") && (
          <div className="flex min-w-0 flex-col rounded-2xl bg-base p-4">
            <div className="mb-2.5 flex items-center justify-between px-1 text-scale-xs text-ink-muted">
              <span className="font-medium">Markdown 正文</span>
              <span>支持标题、列表、引用、代码块、图片与行内链接</span>
            </div>
            <textarea
              aria-label="Markdown 正文编辑器"
              value={draft.body}
              onChange={(e) => onChange({ body: e.target.value })}
              onKeyDown={handleTextareaKeyDown}
              placeholder={
                '## 小节标题\n\n在这里开始写作...\n\n![图片说明](/images/example.jpg "可选图注")\n\n```ts\nconsole.log(\'Hello Ethan\');\n```'
              }
              className="min-h-[480px] w-full flex-1 resize-y rounded-xl bg-canvas p-4 font-mono text-scale-base leading-relaxed text-ink placeholder:text-ink-muted"
            />
          </div>
        )}

        {(viewMode === "split" || viewMode === "preview") && (
          <div className="flex min-w-0 flex-col rounded-2xl bg-base p-5">
            <div className="mb-3 flex items-center justify-between text-scale-xs text-ink-muted">
              <span className="font-medium">实时渲染预览</span>
              <span>与前台排版一致</span>
            </div>
            <div className="min-h-[480px] flex-1 overflow-y-auto rounded-xl bg-canvas p-5">
              {draft.title.trim() && (
                <h2 className="mb-4 text-scale-xl font-bold text-ink">{draft.title}</h2>
              )}
              {draft.body.trim() ? (
                <MarkdownRenderer body={draft.body} />
              ) : (
                <p className="text-scale-sm text-ink-muted">
                  在左侧输入 Markdown 内容后，这里会同步渲染最终阅读效果。
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <Dialog.Root open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[var(--surface-overlay)]" />
          <Dialog.Content className="popover-surface fixed top-1/2 left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6">
            <Dialog.Title className="text-scale-md font-semibold text-ink">
              确定删除这篇文章？
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-scale-sm text-ink-secondary">
              将从 Cloudflare D1 数据库中永久删除「{draft.title || draft.originalSlug}」，此操作无法撤销。
            </Dialog.Description>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="ctrl-md rounded-full bg-base px-4 text-scale-sm font-medium text-ink transition-colors hover:bg-subtle cursor-pointer"
                >
                  取消
                </button>
              </Dialog.Close>
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteDialogOpen(false);
                  onDelete();
                }}
                className="ctrl-md inline-flex items-center gap-1.5 rounded-full bg-danger px-4 text-scale-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>确认删除</span>
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
