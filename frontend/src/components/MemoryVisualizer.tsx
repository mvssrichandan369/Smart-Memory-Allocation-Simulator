/** Horizontal, proportional map of the whole address space. Tap/click a block to see its details. */
import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { AllocationResult, MemoryBlock as Block } from "@/types/memory";
import { fmtKB } from "@/utils/format";
import { MemoryBlock } from "@/components/MemoryBlock";

export function MemoryVisualizer({ blocks, total, highlightId, scanId, failed, pointer, height = "h-20", compact = false }: {
  blocks: Block[]; total: number; highlightId?: string | undefined; scanId?: string | undefined; failed?: AllocationResult | null | undefined;
  pointer?: number | undefined; height?: string; compact?: boolean;
}) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = blocks.find((b) => b.id === selectedId);
  return (
    <TooltipProvider delayDuration={80}>
      <div className="space-y-2">
        {failed && !failed.success && (
          <div role="alert" className="flex items-center gap-2 rounded-md border border-bear/30 bg-bear-muted px-3 py-2 text-[13px] text-bear">
            <span className="size-2 shrink-0 rounded-full bg-bear" />
            {failed.processId} ({failed.size} KB) could not be placed — {failed.message}
          </div>
        )}
        <div className="relative">
          <div className={cn("flex w-full overflow-hidden rounded-md border", height, failed && !failed.success && "border-bear/60")}>
            {blocks.map((b) => {
              const pct = (b.size / total) * 100;
              return (
                <MemoryBlock key={b.id + b.start} block={b} widthPct={pct} highlighted={highlightId === b.id} scanning={scanId === b.id}
                  selected={!compact && selectedId === b.id} showLabel={pct > 7 && !compact}
                  {...(compact ? {} : { onSelect: () => setSelectedId((cur) => (cur === b.id ? null : b.id)) })} />
              );
            })}
          </div>
          {pointer !== undefined && (
            <div className="pointer-events-none absolute -top-1.5 bottom-[-6px] w-0.5 bg-warn" style={{ left: `min(calc(100% - 2px), ${(pointer / total) * 100}%)` }} title="Next Fit pointer" />
          )}
        </div>
        {!compact && <>
        <div className="num relative h-4 text-[11px] text-muted-foreground">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${t * 100}%` }}>{Math.round(t * total)} KB</span>
          ))}
        </div>
        {selected && (
          <div className="num flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border bg-muted px-3 py-2 text-[12.5px]">
            <span className="font-semibold">{selected.status === "allocated" ? `Process ${selected.processId}` : "Free block"} · {selected.id}</span>
            <span>Start {selected.start} KB</span><span>End {selected.start + selected.size} KB</span><span>Size {fmtKB(selected.size)}</span>
            <button type="button" className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => setSelectedId(null)}>Close</button>
          </div>
        )}
        <div className="flex flex-wrap gap-4 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="pattern-alloc size-2.5 rounded-sm bg-alloc" />Allocated</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-free/40 bg-free-muted" />Free</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm ring-2 ring-warn" />Last selected</span>
          {scanId && <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm ring-2 ring-info" />Being checked</span>}
          {pointer !== undefined && <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-warn" />Next Fit pointer ({pointer} KB)</span>}
          <span className="hidden sm:inline">· Click a block for details</span>
        </div>
        </>}
      </div>
    </TooltipProvider>
  );
}
