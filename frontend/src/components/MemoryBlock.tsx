/** One rectangle in the memory map. Width is proportional to the block size. */
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { MemoryBlock as Block } from "@/types/memory";
import { fmtKB } from "@/utils/format";

export function MemoryBlock({ block: b, widthPct, highlighted, scanning, selected, showLabel, onSelect }: {
  block: Block; widthPct: number; highlighted: boolean; scanning?: boolean; selected?: boolean; showLabel: boolean; onSelect?: () => void;
}) {
  const isAlloc = b.status === "allocated";
  const label = `${isAlloc ? `Process ${b.processId}` : "Free block"} ${b.id}, ${b.start} to ${b.start + b.size} KB, ${fmtKB(b.size)}`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" style={{ width: `${widthPct}%` }} onClick={onSelect} aria-label={label} aria-pressed={selected}
          className={cn("relative min-w-[3px] border-r border-background/60 text-left transition-colors last:border-r-0 focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            isAlloc ? "bg-alloc pattern-alloc text-alloc-foreground hover:brightness-110" : "bg-free-muted text-free hover:bg-free/25",
            highlighted && "z-10 ring-2 ring-inset ring-warn",
            scanning && "z-10 ring-[3px] ring-inset ring-info animate-pulse",
            selected && "z-10 outline-2 -outline-offset-2 outline-foreground")}>
          {showLabel && (
            <span className="absolute inset-0 flex flex-col justify-center overflow-hidden px-2">
              <span className="truncate text-[12.5px] font-semibold">{isAlloc ? b.processId : "Free"}</span>
              <span className="num truncate text-[11px] opacity-80">{fmtKB(b.size)}</span>
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent>
        <div className="space-y-0.5 text-[12px]">
          <div className="font-semibold">{isAlloc ? `Process ${b.processId}` : "Free block"} · {b.id}</div>
          <div className="num">Start {b.start} KB → End {b.start + b.size} KB</div>
          <div className="num">Size {fmtKB(b.size)} · {isAlloc ? "Allocated" : "Free"}</div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
