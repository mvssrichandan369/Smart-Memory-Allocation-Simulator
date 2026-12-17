/** Buddy system allocator page — power-of-two blocks, split into buddies, merged on free. */
import { useEffect, useState, type FormEvent } from "react";
import { Settings2, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Field, Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { StatCard } from "@/components/StatCard";
import { RecentActivity } from "@/components/AllocationHistory";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { memoryApi } from "@/services/memoryApi";
import type { BuddyState, MemoryBlock } from "@/types/memory";
import { fmtKB, fmtPct } from "@/utils/format";
import { toast } from "sonner";

export function BuddyPage() {
  const [state, setState] = useState<BuddyState | null>(null);
  const [total, setTotal] = useState("1024");
  const [minBlock, setMinBlock] = useState("16");
  const [pid, setPid] = useState("");
  const [size, setSize] = useState("100");

  const run = async (fn: () => Promise<BuddyState>) => {
    try { setState(await fn()); return true; } catch (e) { toast.error(e instanceof Error ? e.message : "Operation failed"); return false; }
  };
  useEffect(() => { run(() => memoryApi.buddyState()); }, []);
  if (!state) return <Loading />;

  const st = state.statistics;
  const used = state.blocks.filter((b) => !b.free);
  const asBlocks: MemoryBlock[] = state.blocks.map((b) => ({
    id: `@${b.start}`, start: b.start, size: b.size, status: b.free ? "free" : "allocated", ...(b.processId ? { processId: b.processId } : {}),
  }));
  let n = 1;
  while (used.some((b) => b.processId === `B${n}`)) n++;
  const nextId = pid.trim() || `B${n}`;

  const allocate = async (e: FormEvent) => {
    e.preventDefault();
    const before = state.requests.failed;
    try {
      const after = await memoryApi.buddyAllocate(nextId, Number(size));
      setState(after);
      if (after.requests.failed > before) toast.error(`${nextId} could not be placed`, { description: after.history.at(-1)?.message });
      else { setPid(""); toast.success(after.history.at(-1)?.message ?? "Allocated"); }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operation failed");
    }
  };

  return (
    <>
      <PageHeader title="Buddy System" description="Memory is split into power-of-two blocks. A request is rounded up to a power of two; blocks split into two equal buddies and merge back when both are free. Rounding up causes internal fragmentation." />
      <div className="space-y-4">
        <Panel title="Configuration" hint="Total memory and minimum block must be powers of two">
          <form className="flex flex-wrap items-end gap-2 p-4" onSubmit={(e) => { e.preventDefault(); run(() => memoryApi.buddyInit(Number(total), Number(minBlock))); }}>
            <div className="w-40"><Field label="Total memory (KB)">
              <select className="field num" value={total} onChange={(e) => setTotal(e.target.value)}>{[256, 512, 1024, 2048, 4096].map((v) => <option key={v} value={v}>{v}</option>)}</select>
            </Field></div>
            <div className="w-40"><Field label="Minimum block (KB)">
              <select className="field num" value={minBlock} onChange={(e) => setMinBlock(e.target.value)}>{[4, 8, 16, 32, 64].map((v) => <option key={v} value={v}>{v}</option>)}</select>
            </Field></div>
            <Button type="submit" className="h-[38px]"><Settings2 className="size-4" /> Apply & reset</Button>
          </form>
          <form className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4" onSubmit={allocate}>
            <Field label="Process ID"><input className="field num" value={pid} placeholder={nextId} maxLength={12} onChange={(e) => setPid(e.target.value)} /></Field>
            <Field label="Required memory (KB)" hint={Number(size) > 0 ? `→ block of ${fmtKB(Math.max(state.minBlock, 2 ** Math.ceil(Math.log2(Number(size)))))}` : undefined}>
              <input className="field num" type="number" min={1} value={size} onChange={(e) => setSize(e.target.value)} />
            </Field>
            <div className="flex items-end"><Button type="submit" className="w-full"><Zap className="size-4" /> Allocate</Button></div>
          </form>
        </Panel>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Total memory" value={fmtKB(st.totalMemory)} />
          <StatCard label="Allocated (blocks)" value={fmtKB(st.allocatedMemory)} valueClass="text-info" sub={`requested ${fmtKB(st.requestedMemory)}`} />
          <StatCard label="Internal fragmentation" value={fmtKB(st.internalFragmentation)} valueClass="text-warn" sub={`${fmtPct(st.internalFragmentationPct)} of allocated`} />
          <StatCard label="Free" value={fmtKB(st.freeMemory)} valueClass="text-bull" sub={`largest ${fmtKB(st.largestFreeBlock)}`} />
          <StatCard label="External fragmentation" value={fmtPct(st.externalFragmentation)} />
          <StatCard label="Requests" value={`${state.requests.success} / ${state.requests.success + state.requests.failed}`} sub={`${state.requests.failed} failed`} />
        </div>
        <Panel title="Memory map"><div className="p-4"><MemoryVisualizer blocks={asBlocks} total={state.totalMemory} /></div></Panel>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Allocated blocks">
            {used.length === 0 ? <Empty>No processes in memory.</Empty> : (
              <table className="w-full">
                <thead><tr><Th>PID</Th><Th right>Requested</Th><Th right>Block</Th><Th right>Wasted</Th><Th right>Range</Th><Th /></tr></thead>
                <tbody>{used.map((b) => (
                  <tr key={b.start}>
                    <Td className="font-medium">{b.processId}</Td><Td right>{fmtKB(b.requested ?? 0)}</Td><Td right>{fmtKB(b.size)}</Td>
                    <Td right className="text-warn">{fmtKB(b.size - (b.requested ?? 0))}</Td><Td right>{b.start}–{b.start + b.size} KB</Td>
                    <Td right><Button size="sm" variant="ghost" onClick={() => run(() => memoryApi.buddyFree(b.processId!))}><Trash2 className="size-3.5" /> Free</Button></Td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </Panel>
          <Panel title="Operation log" hint="Most recent first"><div className="max-h-80 overflow-y-auto"><RecentActivity entries={state.history.slice(-14).reverse()} /></div></Panel>
        </div>
        <p className="text-[12.5px] text-muted-foreground"><Tag tone="info" className="mr-2">Note</Tag>Unlike the four variable-partition algorithms, the buddy system trades internal fragmentation (rounding up) for very fast splitting and merging: a block's buddy address is simply start XOR size.</p>
      </div>
    </>
  );
}
