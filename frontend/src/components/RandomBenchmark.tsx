/**
 * Runs many random workloads (each one identical across the four algorithms) through the
 * engine's compare operation and reports averages. Reproducible via the seed.
 */
import { useState } from "react";
import { Download, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Td, Th } from "@/components/Primitives";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHMS, ALGORITHM_INFO, type AlgorithmType } from "@/types/memory";
import { generateWorkload, toCsv } from "@/utils/workload";
import { downloadText, fmtKB, fmtPct } from "@/utils/format";
import { ComparisonChart } from "@/components/ComparisonChart";

interface Avg { algorithm: AlgorithmType; success: number; failed: number; successRate: number; utilization: number; fragmentation: number; largest: number; wins: number }

export function RandomBenchmark({ defaultMemory }: { defaultMemory: number }) {
  const [cfg, setCfg] = useState({ memory: defaultMemory, requests: 40, minSize: 16, maxSize: 200, freePct: 35, runs: 25, seed: 2026 });
  const [rows, setRows] = useState<Avg[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof cfg) => (e: React.ChangeEvent<HTMLInputElement>) => setCfg({ ...cfg, [k]: Number(e.target.value) });

  const run = async () => {
    setError(null);
    if (cfg.minSize < 1 || cfg.maxSize < cfg.minSize || cfg.maxSize > cfg.memory) return setError("Sizes must satisfy 1 ≤ min ≤ max ≤ memory.");
    if (cfg.runs < 1 || cfg.runs > 200 || cfg.requests < 1 || cfg.requests > 500) return setError("Use 1–200 runs and 1–500 requests.");
    setBusy(true);
    try {
      const acc = new Map<AlgorithmType, Avg>(ALGORITHMS.map((a) => [a, { algorithm: a, success: 0, failed: 0, successRate: 0, utilization: 0, fragmentation: 0, largest: 0, wins: 0 }]));
      for (let r = 0; r < cfg.runs; r++) {
        const ops = generateWorkload({ requests: cfg.requests, minSize: cfg.minSize, maxSize: cfg.maxSize, freeProbability: cfg.freePct / 100, seed: cfg.seed + r });
        const results = await memoryApi.compare(cfg.memory, ops);
        const best = Math.max(...results.map((x) => x.statistics.successfulAllocations));
        for (const x of results) {
          const a = acc.get(x.algorithm)!;
          a.success += x.statistics.successfulAllocations;
          a.failed += x.statistics.failedAllocations;
          a.successRate += x.statistics.successRate;
          a.utilization += x.statistics.utilization;
          a.fragmentation += x.statistics.externalFragmentation;
          a.largest += x.statistics.largestFreeBlock;
          if (x.statistics.successfulAllocations === best) a.wins++;
        }
      }
      setRows([...acc.values()].map((a) => ({ ...a, success: a.success / cfg.runs, failed: a.failed / cfg.runs, successRate: a.successRate / cfg.runs, utilization: a.utilization / cfg.runs, fragmentation: a.fragmentation / cfg.runs, largest: a.largest / cfg.runs })));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Benchmark failed");
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    if (!rows) return;
    downloadText(`memsim-benchmark-seed${cfg.seed}.csv`, toCsv([
      ["memory_kb", "requests", "min_kb", "max_kb", "free_pct", "runs", "seed"],
      [cfg.memory, cfg.requests, cfg.minSize, cfg.maxSize, cfg.freePct, cfg.runs, cfg.seed],
      [],
      ["algorithm", "avg_successful", "avg_failed", "avg_success_rate_pct", "avg_utilization_pct", "avg_ext_fragmentation_pct", "avg_largest_free_kb", "runs_with_most_successes"],
      ...rows.map((r) => [ALGORITHM_INFO[r.algorithm].name, r.success.toFixed(2), r.failed.toFixed(2), r.successRate.toFixed(2), r.utilization.toFixed(2), r.fragmentation.toFixed(2), r.largest.toFixed(1), r.wins]),
    ]), "text/csv");
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 lg:grid-cols-8">
        <Field label="Memory (KB)"><input className="field num" type="number" value={cfg.memory} onChange={set("memory")} /></Field>
        <Field label="Requests / run"><input className="field num" type="number" value={cfg.requests} onChange={set("requests")} /></Field>
        <Field label="Min size (KB)"><input className="field num" type="number" value={cfg.minSize} onChange={set("minSize")} /></Field>
        <Field label="Max size (KB)"><input className="field num" type="number" value={cfg.maxSize} onChange={set("maxSize")} /></Field>
        <Field label="Free chance (%)"><input className="field num" type="number" min={0} max={100} value={cfg.freePct} onChange={set("freePct")} /></Field>
        <Field label="Runs"><input className="field num" type="number" value={cfg.runs} onChange={set("runs")} /></Field>
        <Field label="Seed"><input className="field num" type="number" value={cfg.seed} onChange={set("seed")} /></Field>
        <div className="flex items-end gap-2">
          <Button onClick={run} disabled={busy} className="h-[38px] flex-1"><Shuffle className="size-4" /> {busy ? "Running…" : "Run"}</Button>
          <Button variant="outline" onClick={exportCsv} disabled={!rows} className="h-[38px]" aria-label="Export CSV"><Download className="size-4" /></Button>
        </div>
      </div>
      {error && <p className="px-4 pb-3 text-[13px] text-bear">{error}</p>}
      {rows && (
        <>
          <table className="w-full border-t">
            <thead><tr><Th>Algorithm</Th><Th right>Avg successful</Th><Th right>Avg failed</Th><Th right>Avg success rate</Th><Th right>Avg utilization</Th><Th right>Avg ext. frag</Th><Th right>Avg largest free</Th><Th right>Runs with most successes</Th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.algorithm}>
                <Td className="font-medium">{ALGORITHM_INFO[r.algorithm].name}</Td>
                <Td right>{r.success.toFixed(2)}</Td><Td right>{r.failed.toFixed(2)}</Td><Td right>{fmtPct(r.successRate)}</Td>
                <Td right>{fmtPct(r.utilization)}</Td><Td right>{fmtPct(r.fragmentation)}</Td><Td right>{fmtKB(Math.round(r.largest))}</Td>
                <Td right>{r.wins} / {cfg.runs}</Td>
              </tr>
            ))}</tbody>
          </table>
          <ComparisonChart data={rows.map((r) => ({ name: ALGORITHM_INFO[r.algorithm].name, rate: r.successRate, frag: r.fragmentation }))} unit="%"
            bars={[{ key: "rate", name: "Avg success rate", color: "var(--bull)" }, { key: "frag", name: "Avg ext. fragmentation", color: "var(--chart-3)" }]} />
          <p className="border-t px-4 py-3 text-[12.5px] text-muted-foreground">Averages over {cfg.runs} random workloads; each workload is identical for all four algorithms. Ties count as a win for every tied algorithm. Change the seed to get a different, reproducible sample.</p>
        </>
      )}
    </div>
  );
}
