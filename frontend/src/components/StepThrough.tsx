/**
 * Step-by-step view of the last MEMCHK: walks through the blocks in the order the algorithm
 * inspected them (recorded by the engine) and highlights each one on the memory map.
 */
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Tag } from "@/components/Primitives";
import { ALGORITHM_INFO, type AllocationResult } from "@/types/memory";
import { fmtKB } from "@/utils/format";
import { cn } from "@/lib/utils";

export function StepThrough({ result, onStep }: { result: AllocationResult | null; onStep: (blockId: string | undefined) => void }) {
  const steps = result?.checked ?? [];
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);

  // New allocation → start over.
  useEffect(() => { setIndex(-1); setPlaying(false); }, [result]);
  useEffect(() => { onStep(index >= 0 ? steps[index]?.blockId : undefined); }, [index, steps, onStep]);
  useEffect(() => {
    if (!playing) return;
    if (index >= steps.length - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setIndex((i) => i + 1), 700);
    return () => clearTimeout(t);
  }, [playing, index, steps.length]);

  if (!result) return <Empty>Allocate a process, then step through how the algorithm searched.</Empty>;
  const current = steps[index];
  const done = index === steps.length - 1;
  const verdict = (s: (typeof steps)[number]) =>
    !s.free ? "allocated — skip" : !s.fits ? `free but ${fmtKB(s.size)} < ${fmtKB(result.size)}` : s.chosen ? "SELECTED" : "fits — candidate";

  return (
    <div className="space-y-3 p-4">
      <p className="text-[13px] text-muted-foreground">
        {ALGORITHM_INFO[result.algorithm].name} looking for {fmtKB(result.size)} for {result.processId}: {steps.length} block(s) inspected.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => setIndex((i) => Math.max(-1, i - 1))} disabled={index < 0} aria-label="Previous step"><ChevronLeft className="size-4" /></Button>
        <Button size="sm" onClick={() => { if (done) setIndex(-1); setPlaying((p) => !p); }}>
          {playing ? <><Pause className="size-3.5" /> Pause</> : <><Play className="size-3.5" /> {done ? "Replay" : "Play"}</>}
        </Button>
        <Button size="sm" variant="outline" onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))} disabled={done} aria-label="Next step"><ChevronRight className="size-4" /></Button>
        <span className="num text-[12.5px] text-muted-foreground">Step {Math.max(0, index + 1)} / {steps.length}</span>
      </div>
      {current && (
        <div className="rounded-md border bg-muted px-3 py-2 text-[13px]">
          Block <b>{current.blockId}</b> @{current.start} KB ({fmtKB(current.size)}): {verdict(current)}
        </div>
      )}
      <ol className="max-h-48 space-y-1 overflow-y-auto text-[12.5px]">
        {steps.map((s, i) => (
          <li key={s.blockId + i}>
            <button type="button" onClick={() => { setPlaying(false); setIndex(i); }}
              className={cn("num flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-muted", i === index && "bg-info-muted", i > index && "opacity-50")}>
              <span className="w-5 text-muted-foreground">{i + 1}.</span>
              <span className="w-10 font-medium">{s.blockId}</span>
              <span className="w-28">@{s.start} · {fmtKB(s.size)}</span>
              {s.chosen ? <Tag tone="bull">selected</Tag> : !s.free ? <Tag>allocated</Tag> : s.fits ? <Tag tone="info">fits</Tag> : <Tag tone="bear">too small</Tag>}
            </button>
          </li>
        ))}
      </ol>
      {done && result.success && (
        <p className="text-[13px] text-bull">
          {result.algorithm === "first-fit" && `Why this block: it is the first free block (scanning from address 0) big enough for ${fmtKB(result.size)} — everything before it was allocated or too small.`}
          {result.algorithm === "best-fit" && `Why this block: of all free blocks that fit ${fmtKB(result.size)}, it is the smallest, so it leaves the tiniest leftover.`}
          {result.algorithm === "next-fit" && `Why this block: scanning resumed from the last allocation point (not from address 0), and this was the first block that fit ${fmtKB(result.size)}.`}
          {result.algorithm === "worst-fit" && `Why this block: it is the largest free block in memory, so it leaves the biggest usable leftover after placing ${fmtKB(result.size)}.`}
          {result.split ? " The block was split — the remainder stays free." : " Exact fit — no split needed."}
        </p>
      )}
      {done && !result.success && <p className="text-[13px] text-bear">No block fits — {result.message}</p>}
    </div>
  );
}
