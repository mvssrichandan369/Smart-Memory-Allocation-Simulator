/**
 * Test Results — every scenario is executed LIVE against the engine on page load
 * (memoryApi.simulate, no session side effects). A scenario shows "Verified" only
 * when the engine's actual statistics match the concrete assertions in scenarioChecks.
 * Nothing here is hardcoded.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { useMemory } from "@/hooks/useMemory";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHM_INFO, SCENARIOS, type MemoryState, type Scenario } from "@/types/memory";
import { checkScenario, type ScenarioCheck } from "@/utils/scenarioChecks";
import { fmtKB } from "@/utils/format";

interface Row { sc: Scenario; state: MemoryState; check: ScenarioCheck }

const opsSummary = (sc: Scenario) =>
  sc.ops.map((o) => (o.type === "alloc" ? `+${o.processId} ${o.size}K` : o.type === "free" ? `−${o.processId}` : o.type)).join(", ");

export function TestResultsPage() {
  const { loadScenario } = useMemory();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let on = true;
    Promise.all(SCENARIOS.map(async (sc) => {
      const state = await memoryApi.simulate(sc.totalMemory, sc.algorithm, sc.ops);
      return { sc, state, check: checkScenario(sc, state) };
    })).then((r) => { if (on) setRows(r); }).catch((e) => on && setError(e instanceof Error ? e.message : "Engine unavailable"));
    return () => { on = false; };
  }, []);

  if (error) return (<><PageHeader title="Test Results" /><Panel><div className="p-6 text-[13.5px] text-bear">Could not run the tests — {error}</div></Panel></>);
  if (!rows) return (<><PageHeader title="Test Results" /><Loading /></>);

  const passed = rows.filter((r) => r.check.ok).length;

  return (
    <>
      <PageHeader title="Test Results"
        description="Each scenario is executed against the engine right now — the 'Actual' column is real output, compared against concrete assertions. Open any scenario in the Simulator to replay it interactively." />
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={passed === rows.length ? "bull" : "bear"} className="h-7 px-3 text-[12.5px]">{passed} / {rows.length} verified</Tag>
          <span className="text-[12.5px] text-muted-foreground">Executed just now against the running engine — not stored or fabricated results.</span>
        </div>
        {rows.map(({ sc, state, check }, i) => (
          <Panel key={sc.id} title={`${i + 1}. ${sc.title}`}
            hint={`${ALGORITHM_INFO[sc.algorithm].name} · ${fmtKB(sc.totalMemory)} · ${sc.description}`}
            actions={<>
              {check.ok
                ? <Tag tone="bull"><CheckCircle2 className="size-3.5" /> Verified</Tag>
                : <Tag tone="bear"><XCircle className="size-3.5" /> Mismatch</Tag>}
              <Button size="sm" variant="outline" onClick={() => loadScenario(sc.id)}><Play className="size-3.5" /> Open in Simulator</Button>
            </>}>
            <div className="grid gap-4 p-4 lg:grid-cols-3">
              <div>
                <div className="label-xs mb-1">Input</div>
                <p className="num text-[12.5px] leading-relaxed text-muted-foreground">{opsSummary(sc)}</p>
              </div>
              <div>
                <div className="label-xs mb-1">Expected behaviour</div>
                <p className="text-[13px] leading-relaxed">{sc.expected}</p>
              </div>
              <div>
                <div className="label-xs mb-1">Actual result (engine)</div>
                <p className="num text-[12.5px] leading-relaxed">{check.actual}</p>
              </div>
            </div>
            <div className="border-t px-4 pb-4 pt-3">
              <MemoryVisualizer blocks={state.blocks} total={state.totalMemory} height="h-8" compact />
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
