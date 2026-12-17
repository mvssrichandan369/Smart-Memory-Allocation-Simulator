import { Loading, PageHeader, Panel } from "@/components/Primitives";
import { StatCard } from "@/components/StatCard";
import { ComparisonChart, FragmentationChart, FreeMemoryChart, UtilizationChart } from "@/components/ComparisonChart";
import { useMemory } from "@/hooks/useMemory";
import { fmtKB, fmtPct } from "@/utils/format";


export function AnalyticsPage() {
  const { state, stats } = useMemory();
  if (!state || !stats) return <Loading />;
  const freeBlocks = state.blocks.filter((b) => b.status === "free").map((b) => ({ name: `@${b.start}`, size: b.size }));

  return (
    <>
      <PageHeader title="Performance Analytics" description="All values are computed from the current simulation state." />
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Memory utilization" value={fmtPct(stats.utilization)} />
          <StatCard label="Success rate" value={fmtPct(stats.successRate)} valueClass="text-bull" sub={`${stats.successfulAllocations} of ${stats.totalRequests}`} />
          <StatCard label="Failure rate" value={fmtPct(stats.failureRate)} valueClass={stats.failedAllocations ? "text-bear" : ""} sub={`${stats.failedAllocations} failed`} />
          <StatCard label="External fragmentation" value={fmtPct(stats.externalFragmentation)} valueClass="text-warn" />
          <StatCard label="Largest free block" value={fmtKB(stats.largestFreeBlock)} />
          <StatCard label="Free blocks" value={stats.freeBlockCount} sub={fmtKB(stats.freeMemory)} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Allocation history over time" hint="Utilization and fragmentation after each operation"><UtilizationChart samples={state.samples} /></Panel>
          <Panel title="Free memory vs largest block" hint="A widening gap means free memory is splitting apart"><FreeMemoryChart samples={state.samples} /></Panel>
          <Panel title="External fragmentation"><FragmentationChart samples={state.samples} /></Panel>
          <Panel title="Free memory distribution" hint="Each current free block by start address">
            <ComparisonChart data={freeBlocks} unit=" KB" bars={[{ key: "size", name: "Free block size", color: "var(--free)" }]} />
          </Panel>
        </div>
        <Panel title="Formulas">
          <div className="grid gap-4 p-4 text-[13px] md:grid-cols-3">
            <div><div className="font-semibold">Memory utilization</div><p className="num mt-1 text-muted-foreground">Allocated / Total × 100 = {stats.allocatedMemory} / {stats.totalMemory} × 100 = {fmtPct(stats.utilization)}</p></div>
            <div><div className="font-semibold">Allocation success rate</div><p className="num mt-1 text-muted-foreground">Successful / Requests × 100 = {stats.successfulAllocations} / {stats.totalRequests} × 100 = {fmtPct(stats.successRate)}{stats.totalRequests === 0 && " (0 when no requests)"}</p></div>
            <div><div className="font-semibold">External fragmentation</div><p className="num mt-1 text-muted-foreground">(Free − Largest free) / Free × 100 = ({stats.freeMemory} − {stats.largestFreeBlock}) / {stats.freeMemory} × 100 = {fmtPct(stats.externalFragmentation)}{stats.freeMemory === 0 && " (0 when no free memory)"}</p></div>
          </div>
          <p className="border-t px-4 py-3 text-[12.5px] text-muted-foreground">External fragmentation measures free memory split across separate, non-adjacent blocks, so a request can fail even when total free memory is enough. It is different from internal fragmentation (wasted space inside an allocated block), which this variable-partition simulator does not produce because blocks are split to the exact requested size.</p>
        </Panel>
      </div>
    </>
  );
}
