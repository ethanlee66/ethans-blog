# Cloudflare 交互式个人博客与作品集模板

集 **技术笔记**、**生活随笔**、**个人作品集** 与 **实时互动工程实验室** 于一体的个人站点，原生配置 **Cloudflare Workers Static Assets** 与边缘 API。

## 特性一览

- **交互式场画布（Hero Canvas）**：支持磁场向量、等高波纹与静默模式，点击激发扩散场波，静止后自动停止 `requestAnimationFrame` 实现零算力休眠。
- **Cloudflare 边缘节点探针**：内置 `worker/index.ts`，提供 `/api/edge` 与 `/api/ping`，实时显示当前接入的 Cloudflare 机房代码（`colo`）、协议版本与多轮往返延迟折线图。
- **二阶弹簧物理沙盒**：实时半隐式欧拉求解器，可调节刚度、阻尼、质量并观察阶跃响应曲线与阻尼比。
- **Markdown 原生写作引擎**：在 `src/content/notes/` 或 `src/content/essays/` 新增 `.md` 文件即自动索引，内置自动目录追踪（Scrollspy TOC）、阅读进度条与主题联动代码高亮。
- **高阶细节**：全局 `⌘K` / `Ctrl+K` 命令面板（Radix Dialog）、View Transitions 径向深浅主题切换、完整键盘无障碍与 `prefers-reduced-motion` 适配。

## 本地开发

```bash
npm install
npm run dev
```

访问终端输出的本地地址即可预览（本地开发自动启用 Vite 边缘接口模拟，无需登录 Cloudflare）。

## 新增文章

在以下目录新建 `.md` 文件即可自动出现在网站中：

- 技术笔记：`src/content/notes/your-article.md`
- 生活随笔：`src/content/essays/your-essay.md`

文件头部 Frontmatter 格式：

```markdown
---
title: 文章标题
summary: 一句话摘要
category: note # note（技术笔记）或 essay（生活随笔）
date: 2026-12-15
tags: [Cloudflare, 前端]
featured: true
---

正文内容...
```

## 部署到 Cloudflare（两种方式任选）

### 方式 A：关联 GitHub 自动部署（推荐）

1. 将本项目推送到你的 GitHub 仓库。
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → 选择连接 GitHub 仓库。
3. 构建命令填写 `npm run build`，部署命令填写 `npx wrangler deploy`（Cloudflare 会自动识别 `wrangler.jsonc`）。
4. 之后每次写完文章 `git push`，几秒内自动构建并发布到全球边缘网络。

### 方式 B：命令行一键部署

```bash
npx wrangler login
npm run cf:deploy
```
