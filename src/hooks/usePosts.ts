import { useCallback, useEffect, useRef, useState } from "react";
import { ALL_POSTS } from "../data/posts";
import { fetchRemotePosts } from "../services/postsApi";
import type { BlogPost } from "../types/blog";

function mergePosts(remote: BlogPost[]): BlogPost[] {
  const merged = new Map<string, BlogPost>();
  for (const post of ALL_POSTS) {
    merged.set(post.slug, { ...post, status: "published", source: "static" });
  }
  for (const post of remote) {
    merged.set(post.slug, post);
  }
  return [...merged.values()].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "");
  });
}

export function usePosts() {
  const [posts, setPosts] = useState<BlogPost[]>(() => mergePosts([]));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const reload = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const remote = await fetchRemotePosts({ signal: controller.signal });
      setPosts(mergePosts(remote));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(err instanceof Error ? err.message : "加载文章列表失败");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void reload();
    return () => {
      abortRef.current?.abort();
    };
  }, [reload]);

  return { posts, loading, error, reload };
}
