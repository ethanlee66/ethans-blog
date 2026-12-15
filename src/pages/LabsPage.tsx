import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";

export function LabsPage() {
  return (
    <div className="space-y-8">
      <header className="border-b border-line-subtle pb-5">
        <h1 className="text-scale-xl font-bold text-ink">互动实验室</h1>
      </header>

      <div className="space-y-6">
        <section id="edge-bench" className="scroll-mt-24">
          <EdgeBenchLab />
        </section>

        <section id="spring-sandbox" className="scroll-mt-24">
          <SpringSandboxLab />
        </section>
      </div>
    </div>
  );
}
