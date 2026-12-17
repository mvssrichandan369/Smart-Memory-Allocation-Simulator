import { useState, type FormEvent } from "react";
import { Plus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/Primitives";
import { useMemory } from "@/hooks/useMemory";

/** Suggest the next free P<n> id. */
function nextId(ids: string[]) {
  let n = 1;
  while (ids.includes(`P${n}`)) n++;
  return `P${n}`;
}

export function ProcessForm({ allowCreateOnly }: { allowCreateOnly?: boolean }) {
  const { state, allocate, createProcess } = useMemory();
  const taken = state?.processes.filter((p) => p.status !== "released").map((p) => p.id) ?? [];
  const [pid, setPid] = useState("");
  const [name, setName] = useState("");
  const [size, setSize] = useState("128");
  const effectiveId = pid.trim() || nextId(taken);

  const submit = async (e: FormEvent, mode: "allocate" | "create") => {
    e.preventDefault();
    const req = { processId: effectiveId, name, size: Number(size) };
    const ok = mode === "allocate" ? await allocate(req) : await createProcess(req);
    if (ok) { setPid(""); setName(""); }
  };

  return (
    <form onSubmit={(e) => submit(e, "allocate")} className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
      <Field label="Process ID"><input className="field num" value={pid} placeholder={effectiveId} onChange={(e) => setPid(e.target.value)} maxLength={12} /></Field>
      <Field label="Name (optional)"><input className="field" value={name} placeholder="e.g. Browser" onChange={(e) => setName(e.target.value)} maxLength={32} /></Field>
      <Field label="Required memory (KB)"><input className="field num" type="number" min={1} value={size} onChange={(e) => setSize(e.target.value)} /></Field>
      <div className="flex items-end gap-2">
        <Button type="submit" className="flex-1"><Zap className="size-4" /> Allocate</Button>
        {allowCreateOnly && <Button type="button" variant="outline" onClick={(e) => submit(e, "create")} title="Create without allocating"><Plus className="size-4" /></Button>}
      </div>
    </form>
  );
}
