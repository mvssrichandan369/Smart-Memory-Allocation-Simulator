import { useEffect, useState } from "react";
import { Minimize2, Play, RotateCcw, Settings2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Field, Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { AlgorithmSelector } from "@/components/AlgorithmSelector";
import { ProcessForm } from "@/components/ProcessForm";
import { AllocationResult } from "@/components/AllocationResult";
import { SplitMergeView, type FreedInfo } from "@/components/SplitMergeView";
import { StepThrough } from "@/components/StepThrough";
import { SessionControls } from "@/components/SessionControls";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { RecentActivity } from "@/components/AllocationHistory";
import { StatCard } from "@/components/StatCard";
import { useMemory } from "@/hooks/useMemory";
import { SCENARIOS } from "@/types/memory";
import { ALGORITHM_INFO } from "@/types/memory";
import { fmtKB, fmtPct } from "@/utils/format";
import { cn } from "@/lib/utils";


export function SimulatorPage() {
  const { state, stats, setAlgorithm, configure, reset, compact, deallocate, loadScenario, activeScenario } = useMemory();
  const [total, setTotal] = useState("1024");
  const [scanId, setScanId] = useState<string | undefined>();
  const [freed, setFreed] = useState<FreedInfo | null>(null);
  useEffect(() => { if (state) setTotal(String(state.totalMemory)); }, [state?.totalMemory]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state?.lastResult) setFreed(null); }, [state?.lastResult]); // a new allocation replaces the merge view
  if (!state || !stats) return <Loading />;
  const freeProcess = (id: string) => {
    const p = state.processes.find((x) => x.id === id);
    if (p?.status === "allocated" && p.start !== null) setFreed({ processId: id, start: p.start, size: p.allocated });
    deallocate(id);
  };
  const allocated = state.processes.filter((p) => p.status === "allocated");
  const scenario = SCENARIOS.find((s) => s.id === activeScenario);

  return (
    <>
      <PageHeader title="Memory Simulator" description="Every action runs MEMCHK → MEMSPLIT → MEMALLOC, or MEMFREE → MEMMERGE, and updates the memory map immediately." />
      <div className="space-y-4">
        <Panel title="Configuration" hint="Changing total memory clears all processes · your session is saved in this browser">
          <div className="space-y-4 p-4">
            <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); configure(Number(total), state.algorithm); }}>
              <div className="w-48"><Field label="Total memory (KB)"><input className="field num" type="number" value={total} onChange={(e) => setTotal(e.target.value)} /></Field></div>
              {[512, 1024, 4096].map((v) => (<Button key={v} type="button" variant="outline" size="sm" className="h-[38px]" onClick={() => { setTotal(String(v)); configure(v, state.algorithm); }}>{fmtKB(v)}</Button>))}
              <Button type="submit" className="h-[38px]"><Settings2 className="size-4" /> Apply</Button>
              <Button type="button" variant="outline" className="h-[38px]" onClick={() => reset()}><RotateCcw className="size-4" /> Reset memory</Button>
              <Button type="button" variant="outline" className="h-[38px]" onClick={() => compact()} title="MEMCOMPACT: move allocated blocks together"><Minimize2 className="size-4" /> Compact</Button>
              <SessionControls />
            </form>
            <AlgorithmSelector value={state.algorithm} onChange={setAlgorithm} />
          </div>
        </Panel>

        <Panel title="Create & allocate process" hint={`Algorithm: ${ALGORITHM_INFO[state.algorithm].name}`}>
          <ProcessForm allowCreateOnly />
        </Panel>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Allocated" value={fmtKB(stats.allocatedMemory)} valueClass="text-info" />
          <StatCard label="Remaining free" value={fmtKB(stats.freeMemory)} valueClass="text-bull" />
          <StatCard label="Utilization" value={fmtPct(stats.utilization)} />
          <StatCard label="Requests" value={`${stats.successfulAllocations} / ${stats.totalRequests}`} sub={`${stats.failedAllocations} failed`} />
        </div>

        <Panel title="Memory distribution">
          <div className="p-4"><MemoryVisualizer blocks={state.blocks} total={state.totalMemory} highlightId={scanId ? undefined : state.lastResult?.blockId} scanId={scanId} failed={state.lastResult} pointer={state.algorithm === "next-fit" ? state.nextFitPointer : undefined} /></div>
          {(state.lastResult?.success || freed) && (
            <div className="border-t"><SplitMergeView result={state.lastResult} freed={freed} blocks={state.blocks} /></div>
          )}
        </Panel>

        <Panel title="Memory statistics" hint="All values recomputed by the engine after every operation · External fragmentation = (total free − largest free) / total free × 100">
          <div className="num grid grid-cols-2 gap-x-6 gap-y-1.5 p-4 text-[13px] sm:grid-cols-3 lg:grid-cols-5">
            <span className="text-muted-foreground">Total memory</span><span className="text-right sm:text-left">{fmtKB(stats.totalMemory)}</span>
            <span className="text-muted-foreground">Allocated</span><span className="text-right text-info sm:text-left">{fmtKB(stats.allocatedMemory)}</span>
            <span className="text-muted-foreground">Free</span><span className="text-right text-bull sm:text-left">{fmtKB(stats.freeMemory)}</span>
            <span className="text-muted-foreground">Allocated blocks</span><span className="text-right sm:text-left">{stats.allocatedBlockCount}</span>
            <span className="text-muted-foreground">Free blocks</span><span className="text-right sm:text-left">{stats.freeBlockCount}</span>
            <span className="text-muted-foreground">Largest free block</span><span className="text-right sm:text-left">{fmtKB(stats.largestFreeBlock)}</span>
            <span className="text-muted-foreground">Utilization</span><span className="text-right sm:text-left">{fmtPct(stats.utilization)}</span>
            <span className="text-muted-foreground">Allocations succeeded</span><span className="text-right text-bull sm:text-left">{stats.successfulAllocations}</span>
            <span className="text-muted-foreground">Allocations failed</span><span className={`text-right sm:text-left ${stats.failedAllocations ? "text-bear" : ""}`}>{stats.failedAllocations}</span>
            <span className="text-muted-foreground">External fragmentation</span><span className="text-right sm:text-left">{fmtPct(stats.externalFragmentation)}</span>
          </div>
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Last allocation result"><AllocationResult result={state.lastResult} /></Panel>
          <Panel title="Step-by-step search" hint="Replays MEMCHK block by block on the memory map above"><StepThrough result={state.lastResult} onStep={setScanId} /></Panel>
          <Panel title="Allocated processes" hint="Deallocate to trigger MEMFREE and MEMMERGE">
            {allocated.length === 0 ? <Empty>No processes in memory.</Empty> : (
              <table className="w-full">
                <thead><tr><Th>PID</Th><Th right>Size</Th><Th right>Range</Th><Th /></tr></thead>
                <tbody>{allocated.map((p) => (
                  <tr key={p.id}><Td className="font-medium">{p.id}</Td><Td right>{fmtKB(p.allocated)}</Td><Td right>{p.start}–{(p.start ?? 0) + p.allocated} KB</Td>
                    <Td right><Button size="sm" variant="ghost" onClick={() => freeProcess(p.id)}><Trash2 className="size-3.5" /> Free</Button></Td></tr>
                ))}</tbody>
              </table>
            )}
          </Panel>
        </div>

        <Panel title="Test scenarios" hint="Loads the scenario's memory size and algorithm, then replays its requests">
          <div className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-4">
            {SCENARIOS.map((s, i) => (
              <div key={s.id} className={cn("flex flex-col rounded-lg border p-3", activeScenario === s.id && "border-primary bg-info-muted")}>
                <div className="flex items-center justify-between gap-2"><span className="font-display text-[13.5px] font-semibold">{i + 1}. {s.title}</span><Tag>{ALGORITHM_INFO[s.algorithm].short}</Tag></div>
                <p className="mt-1 flex-1 text-[12.5px] text-muted-foreground">{s.description}</p>
                <Button size="sm" variant={activeScenario === s.id ? "default" : "outline"} className="mt-2" onClick={() => loadScenario(s.id)}><Play className="size-3.5" /> Run</Button>
              </div>
            ))}
          </div>
          {scenario && (
            <div className="grid gap-3 border-t p-4 md:grid-cols-2">
              <div><div className="label-xs mb-1">Expected behavior</div><p className="text-[13px]">{scenario.expected}</p></div>
              <div><div className="label-xs mb-1">Actual simulation result</div>
                <p className="text-[13px]">{stats.successfulAllocations} succeeded, {stats.failedAllocations} failed · {stats.freeBlockCount} free block(s), {fmtKB(stats.freeMemory)} free, largest {fmtKB(stats.largestFreeBlock)} · fragmentation {fmtPct(stats.externalFragmentation)} · utilization {fmtPct(stats.utilization)}</p>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Operation log" hint="Most recent first">
          <div className="max-h-80 overflow-y-auto"><RecentActivity entries={state.history.slice(-14).reverse()} /></div>
        </Panel>
      </div>
    </>
  );
}
