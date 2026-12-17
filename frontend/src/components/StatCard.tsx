import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({ label, value, sub, icon: Icon, valueClass }: { label: string; value: ReactNode; sub?: ReactNode; icon?: LucideIcon; valueClass?: string }) {
  return (
    <div className="min-w-0 rounded-lg border bg-panel p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="label-xs truncate">{label}</span>
        {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
      </div>
      <div className={cn("num mt-1 truncate text-[18px] font-semibold sm:text-[22px]", valueClass)}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-[12px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
