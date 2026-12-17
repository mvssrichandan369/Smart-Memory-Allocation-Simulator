import type { HistoryEntry } from "@/types/memory";
import { fmtTime } from "@/utils/format";
import { Tag, type Tone } from "@/components/Primitives";

export const OP_TONE: Record<HistoryEntry["type"], Tone> = {
  CREATE: "muted", MEMCHK: "muted", MEMALLOC: "info", MEMSPLIT: "warn", MEMFREE: "bull", MEMMERGE: "bull", FAIL: "bear", RESET: "muted", CONFIG: "muted", MEMCOMPACT: "warn",
};

export function RecentActivity({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ul className="divide-y">
      {entries.map((h) => (
        <li key={h.id} className="flex items-start gap-3 px-4 py-2.5">
          <Tag tone={OP_TONE[h.type]} className="num mt-0.5 w-[84px] justify-center">{h.type}</Tag>
          <span className="min-w-0 flex-1 text-[13px]">{h.message}</span>
          <span className="num shrink-0 text-[11.5px] text-muted-foreground">{fmtTime(h.time)}</span>
        </li>
      ))}
    </ul>
  );
}
