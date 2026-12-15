---
title: 用 Cloudflare Workers Static Assets 打造毫秒级全栈个人站
summary: 不租 VPS、不配 Nginx，把静态博客与边缘 Worker API 合并为一次部署，同时拿到全球节点遥测与零运维体验。
category: note
date: 2026-12-12
tags: [Cloudflare, Workers, 架构]
featured: true
---

过去搭个人博客通常面临两难：纯静态托管（GitHub Pages / 早期 Pages）写起来省心，但想加一点实时交互——比如边缘延迟探测、访问统计、动态 OG 图——就得另起一台服务器。

现在通过 **Cloudflare Workers Static Assets**，前端产物 `dist/` 和边缘后端 `worker/index.ts` 可以打进同一个部署单元，既保留静态站点的零成本与全球分发，又拥有真正的边缘计算能力。

## 为什么选 Workers + Static Assets

核心优势在于请求路由的简洁度。静态资源直接由 Cloudflare 边缘节点零冷启动吐出，只有命中 `/api/*` 的请求才会进入你的 Worker 脚本。

```json
{
  "name": "my-craft-blog",
  "main": "worker/index.ts",
  "compatibility_date": "2026-01-01",
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application"
  }
}
```

这套配置带来三个直接收益：

- **同域无跨域**：前端直接请求 `/api/edge` 和 `/api/ping`，不需要折腾 CORS 预检。
- **SPA 路由原生支持**：刷新任意文章深链，边缘层会自动回落到 `index.html`。
- **免费额度极充裕**：静态资产分发不计入 Worker 请求配额，个人博客长期运行成本接近于零。

## 在边缘层暴露实时节点信息

Cloudflare 会在每次请求的 `request.cf` 上附带当前命中的边缘机房代码（`colo`，如 `NRT`、`HKG`、`SIN`）、协商协议与 TLS 版本。

```ts
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/edge") {
      const cf = (request as Request & { cf?: CfProperties }).cf;
      return Response.json({
        colo: cf?.colo ?? "EDGE",
        httpProtocol: cf?.httpProtocol ?? "HTTP/2",
        tlsVersion: cf?.tlsVersion ?? "TLSv1.3",
      });
    }
    return env.ASSETS.fetch(request);
  },
};
```

你可以切到本网站的 **作品集与实验室** 页面，亲自点一下「边缘测速」，看看当前请求是从哪座城市的节点返回的。

## 从本地到上线的最短路径

本地写完文章后，只需要做两件事：

1. 将仓库推送到 GitHub，并在 Cloudflare Dashboard 的 Workers & Pages 中关联该仓库，构建命令填 `npm run build`。
2. 或者在终端直接执行 `npx wrangler login` 与 `npm run cf:deploy`，十秒内即可发布到全球边缘网络。

> 好的个人基础设施应该像水电一样安静：写字时感觉不到它的存在，想折腾实验时随时能接上电源。
