/**
 * Replay slider: drag to see memory exactly as it was after any step of the session.
 * Each position replays the first k steps through the engine without changing the live session.
 */
import { useEffect, useState } from "react";
import { memoryApi } from "@/services/memoryApi";
import { useMemory } from "@/hooks/useMemory";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { ALGORITHM_INFO, type MemoryState, type WorkloadOp } from "@/types/memory";
import { fmtKB, fmtPct } from "@/utils/format";

const describe = (op: WorkloadOp) =>
  op.type === "alloc" ? `Allocate ${op.processId} (${op.size} KB)`
  : op.type === "free" ? `Free ${op.processId}`
  : op.type === "compact" ? "Compact memory"
  : `Switch to ${ALGORITHM_INFO[op.algorithm].name}`;

export function HistoryReplay() {
  const { state, loadSession } = useMemory();
  const total = state?.ops.length ?? 0;
  const [step, setStep] = useState(total);
  const [snap, setSnap] = useState<MemoryState | null>(null);

  useEffect(() => { setStep(total); }, [total]);
  useEffect(() => {
    if (!state) return;
    let live = true;
    memoryApi.simulate(state.totalMemory, state.startAlgorithm, state.ops.slice(0, step)).then((s) => live && setSnap(s)).catch(() => {});
    return () => { live = false; };
  }, [state, step]);

  if (!state) return null;
  if (total === 0) return <Empty>No steps yet in this session.</Empty>;
  const op = step > 0 ? state.ops[step - 1] : undefined;

  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="range" min={0} max={total} value={step} onChange={(e) => setStep(Number(e.target.value))}
          className="min-w-48 flex-1 accent-primary" aria-label="Replay step" />
        <span className="num w-24 text-right text-[12.5px] text-muted-foreground">Step {step} / {total}</span>
        <Button size="sm" variant="outline" disabled={step === total}
          onClick={() => loadSession({ totalMemory: state.totalMemory, startAlgorithm: state.startAlgorithm, ops: state.ops.slice(0, step) }, `Session rewound to step ${step}`)}>
          Rewind session here
        </Button>
      </div>
      <p className="text-[13px]">{op ? <>After <b>{describe(op)}</b></> : "Initial empty memory"}</p>
      {snap && (
        <>
          <MemoryVisualizer blocks={snap.blocks} total={snap.totalMemory} highlightId={snap.lastResult?.blockId} height="h-14" />
          <div className="num flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-muted-foreground">
            <span>Utilization {fmtPct(snap.statistics.utilization)}</span>
            <span>Free {fmtKB(snap.statistics.freeMemory)}</span>
            <span>Largest free {fmtKB(snap.statistics.largestFreeBlock)}</span>
            <span>Ext. fragmentation {fmtPct(snap.statistics.externalFragmentation)}</span>
            <span>Algorithm {ALGORITHM_INFO[snap.algorithm].name}</span>
          </div>
        </>
      )}
    </div>
  );
}
