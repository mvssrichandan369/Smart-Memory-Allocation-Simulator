import { Gauge, HardDrive, Layers, MemoryStick, Puzzle, Boxes } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import type { MemoryStatistics } from "@/types/memory";
import { fmtKB, fmtPct } from "@/utils/format";

export function MemoryStats({ stats }: { stats: MemoryStatistics }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatCard label="Total memory" value={fmtKB(stats.totalMemory)} icon={HardDrive} />
      <StatCard label="Allocated" value={fmtKB(stats.allocatedMemory)} sub={`${stats.allocatedBlockCount} blocks`} icon={MemoryStick} valueClass="text-info" />
      <StatCard label="Available" value={fmtKB(stats.freeMemory)} sub={`Largest ${fmtKB(stats.largestFreeBlock)}`} icon={Layers} valueClass="text-bull" />
      <StatCard label="Utilization" value={fmtPct(stats.utilization)} icon={Gauge} />
      <StatCard label="Active processes" value={stats.activeProcesses} icon={Boxes} />
      <StatCard label="Free blocks" value={stats.freeBlockCount} sub={`Ext. frag ${fmtPct(stats.externalFragmentation)}`} icon={Puzzle} />
    </div>
  );
}
