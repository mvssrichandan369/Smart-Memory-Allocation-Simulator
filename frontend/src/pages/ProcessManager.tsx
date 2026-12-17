import { useState } from "react";
import { Eye, Play, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, Loading, PageHeader, Panel, Tag, Td, Th, type Tone } from "@/components/Primitives";
import { ProcessForm } from "@/components/ProcessForm";
import { useMemory } from "@/hooks/useMemory";
import type { Process, ProcessStatus } from "@/types/memory";
import { fmtKB } from "@/utils/format";


const STATUS_TONE: Record<ProcessStatus, Tone> = { allocated: "info", waiting: "warn", failed: "bear", released: "muted" };
const FILTERS: ("all" | ProcessStatus)[] = ["all", "allocated", "waiting", "failed", "released"];

export function ProcessManagerPage() {
  const { state, allocateExisting, deallocate, removeProcess } = useMemory();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [detail, setDetail] = useState<Process | null>(null);
  if (!state) return <Loading />;

  const list = state.processes.filter((p) => (filter === "all" || p.status === filter) && (p.id + " " + p.name).toLowerCase().includes(q.toLowerCase()));
  const history = detail ? state.history.filter((h) => h.processId === detail.id) : [];

  return (
    <>
      <PageHeader title="Process Manager" description="Use + to register a process without allocating it, then allocate it later from the table." />
      <div className="space-y-4">
        <Panel title="Add process"><ProcessForm allowCreateOnly /></Panel>
        <Panel title="Processes" hint={`${list.length} of ${state.processes.length}`}
          actions={<>
            <div className="relative"><Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" /><input className="field h-8 w-44 pl-8" placeholder="Search ID or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="flex rounded-md border p-0.5">{FILTERS.map((f) => (<button key={f} onClick={() => setFilter(f)} className={`h-7 rounded px-2 text-[12px] font-medium capitalize ${filter === f ? "bg-accent text-foreground" : "text-muted-foreground"}`}>{f}</button>))}</div>
          </>}>
          {list.length === 0 ? <Empty>No processes match.</Empty> : (
            <table className="w-full">
              <thead><tr><Th>PID</Th><Th>Name</Th><Th right>Requested</Th><Th right>Allocated</Th><Th right>Start</Th><Th right>End</Th><Th>Status</Th><Th right>Actions</Th></tr></thead>
              <tbody>{list.map((p) => (
                <tr key={p.id}>
                  <Td className="num font-semibold">{p.id}</Td>
                  <Td>{p.name}</Td>
                  <Td right>{fmtKB(p.requested)}</Td>
                  <Td right>{p.allocated ? fmtKB(p.allocated) : "—"}</Td>
                  <Td right>{p.start ?? "—"}</Td>
                  <Td right>{p.start !== null ? p.start + p.allocated : "—"}</Td>
                  <Td><Tag tone={STATUS_TONE[p.status]} className="capitalize">{p.status}</Tag></Td>
                  <Td right>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setDetail(p)} aria-label="Details"><Eye className="size-3.5" /></Button>
                      {(p.status === "waiting" || p.status === "failed") && <Button size="sm" variant="outline" onClick={() => allocateExisting(p.id)}><Play className="size-3.5" /> {p.status === "failed" ? "Retry" : "Allocate"}</Button>}
                      {p.status === "allocated" && <Button size="sm" variant="outline" onClick={() => deallocate(p.id)}><X className="size-3.5" /> Deallocate</Button>}
                      {p.status !== "allocated" && <Button size="sm" variant="ghost" onClick={() => removeProcess(p.id)} aria-label="Remove"><Trash2 className="size-3.5" /></Button>}
                    </div>
                  </Td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </Panel>
      </div>
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{detail?.id} · {detail?.name}</DialogTitle><DialogDescription>Requested {detail && fmtKB(detail.requested)} · status {detail?.status}</DialogDescription></DialogHeader>
          <ul className="max-h-72 space-y-1.5 overflow-y-auto text-[13px]">
            {history.map((h) => <li key={h.id} className="flex gap-2"><Tag className="num">{h.type}</Tag><span>{h.message}</span></li>)}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
