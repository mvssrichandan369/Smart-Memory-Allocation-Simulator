import { Link } from "@/components/Link";
import { ArrowRight, Cpu, FlaskConical, GitCompare } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { MemoryStats } from "@/components/MemoryStats";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { RecentActivity } from "@/components/AllocationHistory";
import { DistributionPie, UtilizationChart } from "@/components/ComparisonChart";
import { useMemory } from "@/hooks/useMemory";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHM_INFO } from "@/types/memory";
import type { ComparisonResult } from "@/types/memory";
import { fmtKB, fmtPct } from "@/utils/format";


export function DashboardPage() {
  const { state, stats, isDemoData, loadScenario } = useMemory();
  const [cmp, setCmp] = useState<ComparisonResult[]>([]);
  useEffect(() => {
    if (state) memoryApi.compare(state.totalMemory, state.ops).then(setCmp);
  }, [state]);
  if (!state || !stats) return <Loading />;

  const dist = [
    { name: "Allocated", value: stats.allocatedMemory, color: "var(--alloc)" },
    { name: "Largest free block", value: stats.largestFreeBlock, color: "var(--free)" },
    { name: "Other free blocks", value: stats.freeMemory - stats.largestFreeBlock, color: "var(--chart-3)" },
  ].filter((d) => d.value > 0);

  return (
    <>
      <PageHeader title="Overview" description="Current state of the simulated memory space."
        actions={isDemoData && <Tag tone="warn">Demonstration data — sample workload preloaded</Tag>} />
      <div className="space-y-4">
        <MemoryStats stats={stats} />
        <Panel title="Memory map" hint={`${state.blocks.length} blocks · ${ALGORITHM_INFO[state.algorithm].name}`}
          actions={<Button asChild variant="outline" size="sm"><Link to="/visualization">Details <ArrowRight className="size-3.5" /></Link></Button>}>
          <div className="p-4"><MemoryVisualizer blocks={state.blocks} total={state.totalMemory} highlightId={state.lastResult?.blockId} pointer={state.algorithm === "next-fit" ? state.nextFitPointer : undefined} /></div>
        </Panel>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Utilization over time" hint="Utilization and external fragmentation after each operation" className="lg:col-span-2">
            <UtilizationChart samples={state.samples} />
          </Panel>
          <Panel title="Memory distribution">
            <DistributionPie data={dist} />
            <ul className="space-y-1.5 px-4 pb-4 text-[13px]">
              {dist.map((d) => (<li key={d.name} className="flex items-center justify-between"><span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: d.color }} />{d.name}</span><span className="num">{fmtKB(d.value)}</span></li>))}
            </ul>
          </Panel>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Algorithm summary" hint="Current session's requests replayed on each algorithm" className="lg:col-span-2">
            <table className="w-full">
              <thead><tr><Th>Algorithm</Th><Th right>Success</Th><Th right>Failed</Th><Th right>Utilization</Th><Th right>Largest free</Th><Th right>Ext. frag</Th></tr></thead>
              <tbody>
                {cmp.map((c) => (
                  <tr key={c.algorithm}>
                    <Td className="font-medium">{ALGORITHM_INFO[c.algorithm].name}{c.algorithm === state.algorithm && <Tag tone="info" className="ml-2">active</Tag>}</Td>
                    <Td right className="text-bull">{c.statistics.successfulAllocations}</Td>
                    <Td right className={c.statistics.failedAllocations ? "text-bear" : ""}>{c.statistics.failedAllocations}</Td>
                    <Td right>{fmtPct(c.statistics.utilization)}</Td>
                    <Td right>{fmtKB(c.statistics.largestFreeBlock)}</Td>
                    <Td right>{fmtPct(c.statistics.externalFragmentation)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel title="Quick actions">
            <div className="grid gap-2 p-4">
              <Button asChild><Link to="/simulator"><Cpu className="size-4" /> Open simulator</Link></Button>
              <Button asChild variant="outline"><Link to="/comparison"><GitCompare className="size-4" /> Compare algorithms</Link></Button>
              <Button variant="outline" onClick={() => loadScenario("fragmentation")}><FlaskConical className="size-4" /> Load fragmentation scenario</Button>
              <Button variant="outline" onClick={() => loadScenario("nextfit")}><FlaskConical className="size-4" /> Load Next Fit scenario</Button>
            </div>
          </Panel>
        </div>
        <Panel title="Recent activity" actions={<Button asChild variant="ghost" size="sm"><Link to="/history">Full history <ArrowRight className="size-3.5" /></Link></Button>}>
          <RecentActivity entries={state.history.slice(-8).reverse()} />
        </Panel>
      </div>
    </>
  );
}
