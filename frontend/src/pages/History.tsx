import { useState } from "react";
import { Empty, Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { HistoryReplay } from "@/components/HistoryReplay";
import { OP_TONE } from "@/components/AllocationHistory";
import { useMemory } from "@/hooks/useMemory";
import type { OperationType } from "@/types/memory";
import { fmtTime } from "@/utils/format";


const TYPES: ("ALL" | OperationType)[] = ["ALL", "CREATE", "MEMCHK", "MEMALLOC", "FAIL", "MEMSPLIT", "MEMFREE", "MEMMERGE", "RESET", "CONFIG", "MEMCOMPACT"];

export function HistoryPage() {
  const { state } = useMemory();
  const [type, setType] = useState<(typeof TYPES)[number]>("ALL");
  if (!state) return <Loading />;
  const rows = state.history.filter((h) => type === "ALL" || h.type === type).slice().reverse();
  return (
    <>
      <PageHeader title="Allocation History" description="Complete operation timeline for this session." />
      <Panel title="Replay" hint="Drag to see memory after any step" className="mb-4"><HistoryReplay /></Panel>
      <Panel title="Timeline" hint={`${rows.length} entries`}
        actions={<div className="flex flex-wrap rounded-md border p-0.5">{TYPES.map((t) => (<button key={t} onClick={() => setType(t)} className={`num h-7 rounded px-2 text-[11.5px] font-medium ${type === t ? "bg-accent text-foreground" : "text-muted-foreground"}`}>{t}</button>))}</div>}>
        {rows.length === 0 ? <Empty>No entries for this filter.</Empty> : (
          <table className="w-full">
            <thead><tr><Th>#</Th><Th>Time</Th><Th>Operation</Th><Th>Process</Th><Th right>Size</Th><Th>Status</Th><Th>Details</Th></tr></thead>
            <tbody>{rows.map((h) => (
              <tr key={h.id}>
                <Td className="num text-muted-foreground">{h.id}</Td>
                <Td className="num">{fmtTime(h.time)}</Td>
                <Td><Tag tone={OP_TONE[h.type]} className="num">{h.type}</Tag></Td>
                <Td className="font-medium">{h.processId ?? "—"}</Td>
                <Td right>{h.size !== undefined ? `${h.size} KB` : "—"}</Td>
                <Td><Tag tone={h.status === "success" ? "bull" : h.status === "failure" ? "bear" : "muted"} className="capitalize">{h.status}</Tag></Td>
                <Td className="whitespace-normal text-muted-foreground">{h.message}</Td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Panel>
    </>
  );
}
