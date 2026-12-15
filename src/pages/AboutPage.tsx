import { Cloud, Code2, GitBranch, Terminal } from "lucide-react";

const DEPLOY_STEPS = [
  {
    step: "01",
    title: "修改个人信息与首篇文章",
    detail:
      "在 src/content/notes/ 或 src/content/essays/ 中增删 Markdown 文件，在 src/data/projects.ts 替换你的项目经历。",
  },
  {
    step: "02",
    title: "推送代码到 GitHub 仓库",
    detail:
      "执行 git init && git add . && git commit 后推送到你的 GitHub 仓库，所有文字与代码均由 Git 版本管理。",
  },
  {
    step: "03",
    title: "连接 Cloudflare Workers & Pages",
    detail:
      "在 Cloudflare Dashboard 导入仓库（自动读取 wrangler.jsonc），或在终端执行 npx wrangler login 与 npm run cf:deploy 一键上线。",
  },
  {
    step: "04",
    title: "绑定自定义域名与按需扩展",
    detail:
      "在 Cloudflare 为 Worker 绑定自有域名即可自动签发 HTTPS；后续按需接入 R2 图床、D1 数据库或 Giscus 评论。",
  },
];

export function AboutPage() {
  return (
    <div className="space-y-12 max-w-3xl">
      <header className="border-b border-line-subtle pb-6">
        <h1 className="text-scale-xl font-bold text-ink">关于本站与部署架构</h1>
        <p className="mt-3 text-scale-md text-ink-secondary">
          这是一套面向开发者打造的个人博客与作品集起点：既保留纯 Markdown
          写作的克制与持久，又借助 Cloudflare Workers 把边缘计算和交互实验融进同一个仓库。
        </p>
      </header>

      <section aria-labelledby="stack-heading" className="space-y-4">
        <h2 id="stack-heading" className="text-scale-lg font-semibold text-ink">
          核心技术选型
        </h2>
        <div className="grid gap-6 border-t border-line-subtle pt-5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-scale-base font-semibold text-ink">
              <Code2 className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>React 19 + TypeScript + Vite</span>
            </div>
            <p className="text-scale-sm text-ink-secondary">
              构建期通过 import.meta.glob 静态索引全部 Markdown，搭配零重型依赖的语法高亮与目录追踪。
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-scale-base font-semibold text-ink">
              <Cloud className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Cloudflare Workers Static Assets</span>
            </div>
            <p className="text-scale-sm text-ink-secondary">
              静态资源全球边缘零冷启动分发，同时内置 worker/index.ts 提供实时 /api/edge 与 /api/ping 边缘接口。
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-scale-base font-semibold text-ink">
              <Terminal className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>键盘优先与高阶交互细节</span>
            </div>
            <p className="text-scale-sm text-ink-secondary">
              全局 ⌘K 命令面板（Radix Dialog）、View Transitions 径向主题切换、可交互向量场画布与二阶弹簧物理沙盒。
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-scale-base font-semibold text-ink">
              <GitBranch className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Git 即发布流水线</span>
            </div>
            <p className="text-scale-sm text-ink-secondary">
              所有内容均为纯文本文件，不绑定第三方 CMS 数据库；push 到主分支即可自动完成构建与全球生效。
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="deploy-heading" className="space-y-4">
        <h2 id="deploy-heading" className="text-scale-lg font-semibold text-ink">
          4 步上线到 Cloudflare
        </h2>
        <ol className="divide-y divide-line-subtle border-y border-line-subtle">
          {DEPLOY_STEPS.map((item) => (
            <li key={item.step} className="grid gap-2 py-4 sm:grid-cols-[56px_1fr]">
              <span className="font-mono text-scale-sm font-semibold text-accent tabular-nums">
                {item.step}
              </span>
              <div>
                <h3 className="text-scale-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-scale-sm text-ink-secondary">{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
