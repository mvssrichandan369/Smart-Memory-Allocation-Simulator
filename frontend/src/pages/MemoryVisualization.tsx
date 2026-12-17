import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Loading, PageHeader, Panel } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { MemoryTable } from "@/components/MemoryTable";
import { RecentActivity } from "@/components/AllocationHistory";
import { ComparisonChart } from "@/components/ComparisonChart";
import { useMemory } from "@/hooks/useMemory";


export function MemoryVisualizationPage() {
  const { state, compact } = useMemory();
  const [zoom, setZoom] = useState(1);
  if (!state) return <Loading />;
  const blockData = state.blocks.map((b) => ({ name: b.processId ?? `${b.id}`, allocated: b.status === "allocated" ? b.size : 0, free: b.status === "free" ? b.size : 0 }));
  const allocHistory = state.history.filter((h) => ["MEMALLOC", "MEMFREE", "MEMMERGE", "MEMSPLIT", "FAIL"].includes(h.type)).slice(-20).reverse();

  return (
    <>
      <PageHeader title="Memory Visualization" description="Each rectangle is proportional to its size. Hover a block for its address range." />
      <div className="space-y-4">
        <Panel title="Address space" hint={`0 – ${state.totalMemory} KB`}
          actions={<><Button size="sm" variant="outline" onClick={() => compact()}>Compact memory</Button><div className="flex rounded-md border p-0.5">{[1, 2, 4].map((z) => (<button key={z} onClick={() => setZoom(z)} className={`h-7 rounded px-2 text-[12px] font-medium ${zoom === z ? "bg-accent text-foreground" : "text-muted-foreground"}`}>{z}×</button>))}</div></>}>
          <div className="overflow-x-auto p-4">
            <div style={{ width: `${zoom * 100}%` }}>
              <MemoryVisualizer blocks={state.blocks} total={state.totalMemory} highlightId={state.lastResult?.blockId} failed={state.lastResult} height="h-28" pointer={state.algorithm === "next-fit" ? state.nextFitPointer : undefined} />
            </div>
          </div>
        </Panel>
        <Panel title="Block distribution" hint="Size of each block in address order">
          <ComparisonChart data={blockData} unit=" KB" bars={[{ key: "allocated", name: "Allocated", color: "var(--alloc)" }, { key: "free", name: "Free", color: "var(--free)" }]} />
        </Panel>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Block table" hint={`${state.blocks.length} blocks`}><div className="max-h-96 overflow-y-auto"><MemoryTable blocks={state.blocks} highlightId={state.lastResult?.blockId} /></div></Panel>
          <Panel title="Allocation history"><div className="max-h-96 overflow-y-auto"><RecentActivity entries={allocHistory} /></div></Panel>
        </div>
      </div>
    </>
  );
}
