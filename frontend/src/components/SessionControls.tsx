/** Export the current session to a JSON file, or import one. Importing replays it through the engine. */
import { useRef } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMemory } from "@/hooks/useMemory";
import { downloadText } from "@/utils/format";

export function SessionControls() {
  const { exportSession, importSession, state } = useMemory();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type="button" variant="outline" className="h-[38px]" disabled={!state}
        onClick={() => { const json = exportSession(); if (json) downloadText(`memsim-session-${Date.now()}.json`, json); }}>
        <Download className="size-4" /> Export session
      </Button>
      <Button type="button" variant="outline" className="h-[38px]" onClick={() => fileRef.current?.click()}>
        <Upload className="size-4" /> Import session
      </Button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Import session file"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) await importSession(await file.text());
        }} />
    </>
  );
}
