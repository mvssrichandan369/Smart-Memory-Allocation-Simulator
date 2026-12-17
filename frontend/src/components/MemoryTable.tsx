import { Tag, Td, Th } from "@/components/Primitives";
import type { MemoryBlock } from "@/types/memory";
import { fmtKB } from "@/utils/format";
import { cn } from "@/lib/utils";

export function MemoryTable({ blocks, highlightId }: { blocks: MemoryBlock[]; highlightId?: string | undefined }) {
  return (
    <table className="w-full">
      <thead><tr><Th>Block</Th><Th right>Start</Th><Th right>End</Th><Th right>Size</Th><Th>Status</Th><Th>Process</Th></tr></thead>
      <tbody>
        {blocks.map((b) => (
          <tr key={b.id + b.start} className={cn(highlightId === b.id && "bg-warn-muted")}>
            <Td className="num font-medium">{b.id}</Td>
            <Td right>{b.start} KB</Td>
            <Td right>{b.start + b.size} KB</Td>
            <Td right>{fmtKB(b.size)}</Td>
            <Td>{b.status === "allocated" ? <Tag tone="info">Allocated</Tag> : <Tag tone="bull">Free</Tag>}</Td>
            <Td className="font-medium">{b.processId ?? <span className="text-muted-foreground">—</span>}</Td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
