import { ALGORITHMS, ALGORITHM_INFO } from "@/types/memory";
import type { AlgorithmType } from "@/types/memory";
import { cn } from "@/lib/utils";

export function AlgorithmSelector({ value, onChange }: { value: AlgorithmType; onChange: (a: AlgorithmType) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {ALGORITHMS.map((a) => {
        const info = ALGORITHM_INFO[a];
        const active = value === a;
        return (
          <button key={a} type="button" onClick={() => onChange(a)} aria-pressed={active}
            className={cn("rounded-lg border bg-panel p-3 text-left transition-colors hover:border-primary/50", active && "border-primary bg-info-muted")}>
            <div className="flex items-center justify-between">
              <span className="font-display text-[14px] font-semibold">{info.name}</span>
              <span className={cn("num rounded px-1.5 text-[11px] font-semibold", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{info.short}</span>
            </div>
            <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{info.rule}</p>
          </button>
        );
      })}
    </div>
  );
}
