import { EdgeBenchLab } from "../components/EdgeBenchLab";
import { SpringSandboxLab } from "../components/SpringSandboxLab";
import { LiquidGlassSurface } from "../components/LiquidGlassSurface";

export function LabsPage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-scale-xl font-bold text-ink">实验室</h1>
      </header>

      <div className="space-y-6">
        <section id="edge-bench" className="scroll-mt-24">
          <LiquidGlassSurface variant="panel" className="p-6 sm:p-8">
            <EdgeBenchLab />
          </LiquidGlassSurface>
        </section>

        <section id="spring-sandbox" className="scroll-mt-24">
          <LiquidGlassSurface variant="panel" className="p-6 sm:p-8">
            <SpringSandboxLab />
          </LiquidGlassSurface>
        </section>
      </div>
    </div>
  );
}
