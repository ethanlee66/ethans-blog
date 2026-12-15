---
title: View Transitions 主题切换与语义令牌架构实践
summary: 不靠第三方主题库，用纯 CSS 语义变量配合浏览器原生 View Transitions API 实现丝滑的深浅主题径向切换。
category: note
date: 2026-11-06
tags: [CSS, 设计系统, 无障碍]
featured: false
---

实现深浅主题切换最容易踩的坑，是把色值散落在几十个组件里，切换时不仅容易遗漏，还会导致深色模式出现刺眼的纯黑底色与纯白文字。

## 单一真源：表面层级优先于反色

在 `tokens.css` 中，我们将表面拆分为 `canvas`、`base`、`subtle`、`elevated` 四个层级。浅色模式靠微妙暖灰区分层次，深色模式则由低到高逐级提亮，并用 1px 发丝线替代脏黑阴影。

```ts
export function toggleThemeWithRipple(
  nextTheme: "light" | "dark",
  origin: { x: number; y: number },
  apply: (theme: "light" | "dark") => void
): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> };
  };

  if (reduced || !doc.startViewTransition) {
    apply(nextTheme);
    return;
  }

  const radius = Math.hypot(
    Math.max(origin.x, window.innerWidth - origin.x),
    Math.max(origin.y, window.innerHeight - origin.y)
  );

  const transition = doc.startViewTransition(() => apply(nextTheme));
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      {
        duration: 360,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  });
}
```

## 别忘了无障碍与防闪烁

为了让体验完整，还需要补上两道保险：

1. **首屏防闪烁脚本**：在 `index.html` 的 `<head>` 里同步读取 `localStorage` 与系统偏好，在 React 挂载前设置好 `data-theme`。
2. **减弱动态尊重**：当用户开启系统级 `prefers-reduced-motion` 时，直接跳过径向裁剪动画，瞬时完成切换。
