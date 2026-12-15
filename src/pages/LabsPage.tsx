import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";

export function LabsPage() {
  return (
    <div className="space-y-12">
      <header className="border-b border-line-subtle pb-5">
        <div className="font-mono text-scale-xs text-accent">LABS</div>
        <h1 className="mt-1 text-scale-xl font-bold text-ink">互动实验室</h1>
      </header>

      <div className="divide-y divide-line-subtle">
        <section id="edge-bench" className="scroll-mt-24 pb-12">
          <EdgeBenchLab indexCode="01.A" />
        </section>

        <section id="spring-sandbox" className="scroll-mt-24 pt-12">
          <SpringSandboxLab indexCode="01.B" />
        </section>
      </div>
    </div>
  );
}
