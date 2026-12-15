import { useCallback, useEffect, useState } from "react";
import type { PostCategory, RouteView } from "../types/blog";

function parseLocation(pathname: string, search: string): RouteView {
  const normalized = pathname.replace(/\/+$/, "") || "/";

  if (normalized === "/") {
    return { page: "home" };
  }
  if (normalized === "/admin") {
    return { page: "admin" };
  }
  if (normalized === "/labs" || normalized === "/projects") {
    return { page: "labs" };
  }
  if (normalized === "/writing") {
    const params = new URLSearchParams(search);
    const cat = params.get("category");
    const category: PostCategory | "all" =
      cat === "note" || cat === "essay" ? cat : "all";
    return { page: "writing", category };
  }
  if (normalized.startsWith("/writing/")) {
    const slug = decodeURIComponent(normalized.slice("/writing/".length));
    if (slug) {
      return { page: "article", slug };
    }
  }
  return { page: "home" };
}

export function routeToHref(route: RouteView): string {
  switch (route.page) {
    case "home":
      return "/";
    case "admin":
      return "/admin";
    case "labs":
      return "/labs";
    case "writing":
      return route.category && route.category !== "all"
        ? `/writing?category=${route.category}`
        : "/writing";
    case "article":
      return `/writing/${encodeURIComponent(route.slug)}`;
  }
}

export function useRouter() {
  const [route, setRoute] = useState<RouteView>(() =>
    parseLocation(window.location.pathname, window.location.search)
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((next: RouteView) => {
    const href = routeToHref(next);
    if (`${window.location.pathname}${window.location.search}` !== href) {
      window.history.pushState(null, "", href);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return { route, navigate };
}
