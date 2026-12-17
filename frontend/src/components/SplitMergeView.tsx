/**
 * Split & merge explainer — visualizes what the engine just did.
 * After an allocation: the chosen free block's original size, the allocated portion
 * and the leftover free portion. After a deallocation: the released block and the
 * merged free block it became part of. All values come from engine state.
 */
import type { AllocationResult, MemoryBlock } from "@/types/memory";
import { fmtKB } from "@/utils/format";

export interface FreedInfo {
  processId: string;
  start: number;
  size: number;
}

function Bar({ parts, total }: { parts: { size: number; cls: string; label: string }[]; total: number }) {
  return (
    <div className="flex h-7 w-full overflow-hidden rounded-md border">
      {parts.filter((p) => p.size > 0).map((p, i) => (
        <div key={i} className={`flex min-w-0 items-center justify-center overflow-hidden px-1 text-[11px] font-medium ${p.cls}`}
          style={{ width: `${(p.size / total) * 100}%` }} title={p.label}>
          <span className="truncate">{p.label}</span>
        </div>
      ))}
    </div>
  );
}

export function SplitMergeView({ result, freed, blocks }: { result: AllocationResult | null; freed: FreedInfo | null; blocks: MemoryBlock[] }) {
  if (!result && !freed) return null;

  // Allocation: the chosen scan step carries the block's size BEFORE the split.
  const chosen = result?.success ? result.checked.find((c) => c.chosen) : undefined;
  const original = chosen?.size ?? 0;
  const leftover = result ? original - result.size : 0;

  // Deallocation: the free block that now contains the released range is the merge result.
  const merged = freed ? blocks.find((b) => b.status === "free" && freed.start >= b.start && freed.start < b.start + b.size) : undefined;
  const neighbors = merged ? merged.size - freed!.size : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {result?.success && chosen && (
        <div className="space-y-2 p-4">
          <div className="label-xs">Block split — last allocation</div>
          <p className="text-[13px] text-muted-foreground">
            {result.algorithm === "best-fit" ? "Best Fit" : result.algorithm === "worst-fit" ? "Worst Fit" : result.algorithm === "next-fit" ? "Next Fit" : "First Fit"} selected
            the <b className="text-foreground">{fmtKB(original)}</b> free block at <b className="num text-foreground">{chosen.start} KB</b>.
            {result.split
              ? <> It was larger than the {fmtKB(result.size)} request, so MEMSPLIT cut it into two:</>
              : <> The request fits it exactly — no split was needed.</>}
          </p>
          <Bar total={original} parts={[
            { size: result.size, cls: "pattern-alloc bg-alloc text-white", label: `${result.processId} · ${fmtKB(result.size)}` },
            { size: leftover, cls: "bg-free-muted text-foreground", label: leftover > 0 ? `free ${fmtKB(leftover)}` : "" },
          ]} />
          <div className="num flex gap-4 text-[12px] text-muted-foreground">
            <span>Before: 1 free block of {fmtKB(original)}</span>
            <span>After: {result.split ? `${fmtKB(result.size)} allocated + ${fmtKB(leftover)} free` : "fully allocated"}</span>
          </div>
        </div>
      )}
      {freed && (
        <div className="space-y-2 p-4">
          <div className="label-xs">Block merge — last deallocation</div>
          <p className="text-[13px] text-muted-foreground">
            MEMFREE released <b className="text-foreground">{freed.processId}</b> ({fmtKB(freed.size)} at <b className="num text-foreground">{freed.start} KB</b>).
            {neighbors > 0
              ? <> The block(s) next to it were also free, so MEMMERGE joined them into one <b className="text-foreground">{fmtKB(merged!.size)}</b> free block — adjacent free blocks are always merged to fight fragmentation.</>
              : <> Its neighbours are allocated, so it stays a separate {fmtKB(freed.size)} free block.</>}
          </p>
          <Bar total={merged?.size ?? freed.size} parts={[
            { size: freed.start - (merged?.start ?? freed.start), cls: "bg-free-muted/60 text-foreground", label: neighbors > 0 ? "free" : "" },
            { size: freed.size, cls: "bg-warn/25 text-foreground", label: `released ${fmtKB(freed.size)}` },
            { size: merged ? merged.start + merged.size - (freed.start + freed.size) : 0, cls: "bg-free-muted/60 text-foreground", label: neighbors > 0 ? "free" : "" },
          ]} />
          <div className="num flex gap-4 text-[12px] text-muted-foreground">
            <span>Released: {fmtKB(freed.size)}</span>
            <span>{neighbors > 0 ? `Merged with ${fmtKB(neighbors)} of adjacent free space → ${fmtKB(merged!.size)}` : "No merge possible"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
