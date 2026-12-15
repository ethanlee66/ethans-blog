import type { ProjectItem } from "../types/blog";

export const PROJECTS: ProjectItem[] = [
  {
    id: "edge-telemetry-kit",
    name: "EdgePulse / Cloudflare 边缘探针",
    tagline: "零冷启动静态资源 + 边缘 PoP 实时往返延迟诊断工具",
    year: "2026",
    status: "production",
    stack: ["Cloudflare Workers", "TypeScript", "SVG Sparkline"],
    metricLabel: "边缘冷启动",
    metricValue: "< 5 ms",
    summary:
      "基于 Cloudflare Workers Static Assets 与 request.cf 元数据，在单次部署内同时提供前端交互面板与全球边缘节点探测接口。",
    highlights: [
      "实时采样多轮往返延迟并计算 Min / P50 / P95 抖动分布",
      "自动识别当前命中的边缘机房代码、HTTP 协议与 TLS 版本",
      "本地开发提供同名 Vite 中间件，无需线上账号即可联调",
    ],
    repoUrl: "https://github.com/ethanlee66/ethans-blog",
    labId: "edge-bench",
  },
  {
    id: "spring-motion-kernel",
    name: "Harmonic / 二阶弹簧物理内核",
    tagline: "面向微交互的轻量阻尼谐振子求解器与可视化调参台",
    year: "2026",
    status: "experiment",
    stack: ["React 19", "Canvas / SVG", "Semi-implicit Euler"],
    metricLabel: "核心体积",
    metricValue: "1.4 KB",
    summary:
      "不依赖重型动画库，用半隐式欧拉积分与自动休眠能量阈值驱动可打断、保动量的 UI 交互物理反馈。",
    highlights: [
      "实时计算阻尼比并可视化欠阻尼、临界阻尼与过阻尼曲线",
      "支持直接拖拽振子施加初速度，静止后自动停止动画循环",
      "完整响应系统 prefers-reduced-motion 无障碍偏好",
    ],
    repoUrl: "https://github.com/your-handle/harmonic-spring",
    labId: "spring-sandbox",
  },
  {
    id: "markdown-craft-engine",
    name: "FolioMD / 零依赖 Markdown 排版引擎",
    tagline: "构建期静态索引、自动目录追踪与语义令牌代码高亮",
    year: "2025",
    status: "production",
    stack: ["Vite Glob", "TypeScript AST", "CSS Variables"],
    metricLabel: "运行时依赖",
    metricValue: "0 deps",
    summary:
      "直接将仓库中的 Markdown 文件转化为结构化文章列表、阅读时长估算与随主题联动的语法高亮代码块。",
    highlights: [
      "支持 YAML Frontmatter 解析与多维分类 / 标签检索",
      "代码块基于语义 CSS 令牌着色，切换深浅主题零重绘闪烁",
      "内置标题锚点提取与滚动高亮目录（Scrollspy TOC）",
    ],
    repoUrl: "https://github.com/your-handle/foliomd",
  },
];
