import { useEffect, useState } from "react";
import { Download, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { ComparisonChart } from "@/components/ComparisonChart";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { useMemory } from "@/hooks/useMemory";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHM_INFO } from "@/types/memory";
import { SCENARIOS } from "@/types/memory";
import type { ComparisonResult, WorkloadOp } from "@/types/memory";
import { downloadText, fmtKB, fmtPct } from "@/utils/format";
import { toCsv } from "@/utils/workload";
import { RandomBenchmark } from "@/components/RandomBenchmark";


const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

export function ComparisonPage() {
  const { state } = useMemory();
  const [source, setSource] = useState("session");
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [workload, setWorkload] = useState<{ total: number; ops: WorkloadOp[] } | null>(null);

  const resolve = () => {
    if (source === "session" && state) return { total: state.totalMemory, ops: state.ops };
    const sc = SCENARIOS.find((s) => s.id === source)!;
    return { total: sc.totalMemory, ops: sc.ops };
  };
  const run = async () => { const w = resolve(); setWorkload(w); setResults(await memoryApi.compare(w.total, w.ops)); };
  useEffect(() => { if (state && !workload) run(); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!state) return <Loading />;

  const data = results.map((r) => ({
    name: ALGORITHM_INFO[r.algorithm].name,
    success: r.statistics.successfulAllocations, failed: r.statistics.failedAllocations,
    utilization: r.statistics.utilization, fragmentation: r.statistics.externalFragmentation,
    free: r.statistics.freeMemory, largest: r.statistics.largestFreeBlock, blocks: r.statistics.freeBlockCount,
  }));
  const best = (key: "utilization" | "fragmentation", dir: 1 | -1) => {
    if (!data.length) return [];
    const target = dir === 1 ? Math.max(...data.map((d) => d[key])) : Math.min(...data.map((d) => d[key]));
    return data.filter((d) => d[key] === target).map((d) => d.name);
  };

  return (
    <>
      <PageHeader title="Algorithm Comparison" description="Identical requests and memory size for every algorithm. Results depend on the workload — no algorithm wins every case." />
      <div className="space-y-4">
        <Panel title="Workload">
          <div className="flex flex-wrap items-end gap-3 p-4">
            <div className="w-72"><Field label="Request sequence">
              <select className="field" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="session">Current session ({state.ops.length} ops, {fmtKB(state.totalMemory)})</option>
                {SCENARIOS.map((s) => <option key={s.id} value={s.id}>Scenario: {s.title}</option>)}
              </select>
            </Field></div>
            <Button onClick={run} className="h-[38px]"><Play className="size-4" /> Run on all 4 algorithms</Button>
            {workload && <span className="text-[12.5px] text-muted-foreground">{workload.ops.filter((o) => o.type === "alloc").length} allocations, {workload.ops.filter((o) => o.type === "free").length} frees on {fmtKB(workload.total)}</span>}
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {results.map((r, i) => (
            <div key={r.algorithm} className="rounded-lg border bg-panel p-4">
              <div className="flex items-center justify-between"><span className="font-display text-[15px] font-semibold">{ALGORITHM_INFO[r.algorithm].name}</span><span className="size-2.5 rounded-full" style={{ background: COLORS[i] }} /></div>
              <p className="mt-1 text-[12px] text-muted-foreground">{ALGORITHM_INFO[r.algorithm].rule}</p>
              <div className="num mt-3 grid grid-cols-2 gap-2 text-[13px]">
                <span className="text-muted-foreground">Success</span><span className="text-right text-bull">{r.statistics.successfulAllocations}</span>
                <span className="text-muted-foreground">Failed</span><span className={`text-right ${r.statistics.failedAllocations ? "text-bear" : ""}`}>{r.statistics.failedAllocations}</span>
                <span className="text-muted-foreground">Utilization</span><span className="text-right">{fmtPct(r.statistics.utilization)}</span>
                <span className="text-muted-foreground">Ext. frag</span><span className="text-right">{fmtPct(r.statistics.externalFragmentation)}</span>
              </div>
              {workload && <div className="mt-3"><MemoryVisualizer blocks={r.blocks} total={workload.total} height="h-6" compact /></div>}
            </div>
          ))}
        </div>

        {data.length > 0 && (
          <div className="flex flex-wrap gap-2 text-[12.5px]">
            <Tag tone="info">Highest utilization on this workload: {best("utilization", 1).join(", ")}</Tag>
            <Tag tone="bull">Lowest fragmentation on this workload: {best("fragmentation", -1).join(", ")}</Tag>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Allocations"><ComparisonChart data={data} bars={[{ key: "success", name: "Successful", color: "var(--bull)" }, { key: "failed", name: "Failed", color: "var(--bear)" }]} /></Panel>
          <Panel title="Utilization vs fragmentation"><ComparisonChart data={data} unit="%" bars={[{ key: "utilization", name: "Utilization", color: "var(--chart-1)" }, { key: "fragmentation", name: "Ext. fragmentation", color: "var(--chart-3)" }]} /></Panel>
          <Panel title="Free memory"><ComparisonChart data={data} unit=" KB" bars={[{ key: "free", name: "Total free", color: "var(--chart-2)" }, { key: "largest", name: "Largest free block", color: "var(--chart-1)" }]} /></Panel>
          <Panel title="Free block count"><ComparisonChart data={data} bars={[{ key: "blocks", name: "Free blocks", color: "var(--chart-4)" }]} /></Panel>
        </div>

        <Panel title="Detailed comparison" actions={<Button size="sm" variant="outline" disabled={!results.length} onClick={() => downloadText("memsim-comparison.csv", toCsv([
            ["algorithm", "successful", "failed", "utilization_pct", "free_kb", "free_blocks", "largest_free_kb", "ext_fragmentation_pct"],
            ...results.map((r) => [ALGORITHM_INFO[r.algorithm].name, r.statistics.successfulAllocations, r.statistics.failedAllocations, r.statistics.utilization.toFixed(2), r.statistics.freeMemory, r.statistics.freeBlockCount, r.statistics.largestFreeBlock, r.statistics.externalFragmentation.toFixed(2)]),
          ]), "text/csv")}><Download className="size-3.5" /> CSV</Button>}>
          <table className="w-full">
            <thead><tr><Th>Algorithm</Th><Th right>Successful</Th><Th right>Failed</Th><Th right>Utilization</Th><Th right>Free memory</Th><Th right>Free blocks</Th><Th right>Largest free</Th><Th right>Ext. fragmentation</Th></tr></thead>
            <tbody>{results.map((r) => (
              <tr key={r.algorithm}>
                <Td className="font-medium">{ALGORITHM_INFO[r.algorithm].name}</Td>
                <Td right>{r.statistics.successfulAllocations}</Td><Td right>{r.statistics.failedAllocations}</Td>
                <Td right>{fmtPct(r.statistics.utilization)}</Td><Td right>{fmtKB(r.statistics.freeMemory)}</Td>
                <Td right>{r.statistics.freeBlockCount}</Td><Td right>{fmtKB(r.statistics.largestFreeBlock)}</Td>
                <Td right>{fmtPct(r.statistics.externalFragmentation)}</Td>
              </tr>
            ))}</tbody>
          </table>
        </Panel>
        <Panel title="Random workload benchmark" hint="Many random request sequences, identical for every algorithm — averages are stronger evidence than one workload">
          <RandomBenchmark defaultMemory={state.totalMemory} />
        </Panel>
      </div>
    </>
  );
}
