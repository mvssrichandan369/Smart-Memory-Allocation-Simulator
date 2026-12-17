import { CheckCircle2, XCircle } from "lucide-react";
import { ALGORITHM_INFO } from "@/types/memory";
import type { AllocationResult as Result } from "@/types/memory";
import { fmtKB } from "@/utils/format";
import { Empty } from "@/components/Primitives";

export function AllocationResult({ result }: { result: Result | null }) {
  if (!result) return <Empty>No allocation yet in this view. Allocate a process to see the result.</Empty>;
  const ok = result.success;
  const rows: [string, string][] = [
    ["Process", result.processId],
    ["Requested", fmtKB(result.size)],
    ["Algorithm", ALGORITHM_INFO[result.algorithm].name],
    ["Selected block", result.blockId ?? "—"],
    ["Address range", ok ? `${result.start} – ${result.end} KB` : "—"],
    ["Block split", ok ? (result.split ? "Yes (MEMSPLIT)" : "No (exact fit)") : "—"],
    ["Remaining free", fmtKB(result.remainingFree)],
  ];
  return (
    <div className="p-4">
      <div className={`mb-3 flex items-start gap-2 rounded-md border px-3 py-2 text-[13px] ${ok ? "border-bull/30 bg-bull-muted text-bull" : "border-bear/30 bg-bear-muted text-bear"}`}>
        {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />}
        <div><div className="font-semibold">{ok ? "Allocation successful" : "Allocation failed"}</div><div className="opacity-90">{result.message}</div></div>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
        {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="num text-right font-medium">{v}</dd></div>))}
      </dl>
    </div>
  );
}
