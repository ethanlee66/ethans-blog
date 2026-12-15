import { ArrowDown, CheckCircle2, ExternalLink, FlaskConical } from "lucide-react";
import { PROJECTS } from "../data/projects";
import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import type { ProjectItem } from "../types/blog";

function renderStatus(status: ProjectItem["status"]) {
  if (status === "production") {
    return (
      <span className="inline-flex items-center gap-1.5 text-scale-xs font-medium text-ok">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        生产运行中
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-scale-xs font-medium text-warn">
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
      互动实验
    </span>
  );
}

export function ProjectsPage() {
  const scrollToLab = (labId: string) => {
    const el = document.getElementById(labId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-14">
      <header className="border-b border-line-subtle pb-6">
        <h1 className="text-scale-xl font-bold text-ink">作品集与互动实验室</h1>
        <p className="mt-2 max-w-2xl text-scale-base text-ink-secondary">
          比起静态截图，更希望把工程细节直接放到页面里可触摸、可测量。下方包含代表项目清单与两个实时可交互实验台。
        </p>
      </header>

      <section aria-labelledby="projects-list-heading">
        <h2 id="projects-list-heading" className="text-scale-lg font-semibold text-ink pb-4">
          项目归档
        </h2>

        <div className="divide-y divide-line-subtle border-y border-line-subtle">
          {PROJECTS.map((project) => (
            <article
              key={project.id}
              className="grid gap-6 py-7 md:grid-cols-[180px_1fr]"
            >
              <div className="space-y-2">
                <div className="text-scale-xs text-ink-muted tabular-nums">{project.year}</div>
                <div>{renderStatus(project.status)}</div>
                <div className="pt-2">
                  <div className="text-scale-xs text-ink-muted">{project.metricLabel}</div>
                  <div className="text-scale-lg font-bold text-ink tabular-nums">
                    {project.metricValue}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-scale-lg font-semibold text-ink">{project.name}</h3>
                    <p className="mt-1 text-scale-sm text-ink-secondary">{project.tagline}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {project.labId ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (project.labId) scrollToLab(project.labId);
                        }}
                        className="ctrl-sm inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 text-scale-xs font-medium text-accent transition-colors hover:bg-accent hover:text-on-accent cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        体验实验台
                      </button>
                    ) : null}
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ctrl-sm inline-flex items-center gap-1 rounded-md border border-line-default bg-base px-2.5 text-scale-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <span>源码</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <p className="mt-3 text-scale-base text-ink">{project.summary}</p>

                <ul className="mt-3 space-y-1.5 text-scale-sm text-ink-secondary list-disc pl-5">
                  {project.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap gap-2">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-line-subtle bg-subtle/60 px-2 py-0.5 font-mono text-scale-xs text-ink-secondary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="labs-heading" className="space-y-6">
        <div>
          <h2 id="labs-heading" className="text-scale-lg font-semibold text-ink">
            实时工程实验室
          </h2>
          <p className="mt-1 text-scale-sm text-ink-secondary">
            所有计算与网络探测均在当前会话实时运行，无预录动画与假数据。
          </p>
        </div>

        <div id="edge-bench" className="scroll-mt-24">
          <EdgeBenchLab />
        </div>

        <div id="spring-sandbox" className="scroll-mt-24">
          <SpringSandboxLab />
        </div>
      </section>
    </div>
  );
}
