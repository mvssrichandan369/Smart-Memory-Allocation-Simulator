/**
 * Random workload generator (data only — the algorithms run in the engine).
 * Deterministic for a given seed, so a benchmark can be reproduced exactly.
 */
import type { WorkloadOp } from "@/types/memory";

export interface WorkloadConfig {
  requests: number; // allocation requests to generate
  minSize: number;
  maxSize: number;
  freeProbability: number; // 0..1 chance of freeing a live process before each request
  seed: number;
}

export function seededRandom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateWorkload(cfg: WorkloadConfig): WorkloadOp[] {
  const rand = seededRandom(cfg.seed);
  const live: string[] = [];
  const ops: WorkloadOp[] = [];
  for (let i = 1; i <= cfg.requests; i++) {
    if (live.length && rand() < cfg.freeProbability) {
      const [id] = live.splice(Math.floor(rand() * live.length), 1);
      ops.push({ type: "free", processId: id! });
    }
    const size = cfg.minSize + Math.floor(rand() * (cfg.maxSize - cfg.minSize + 1));
    const id = `R${i}`;
    ops.push({ type: "alloc", processId: id, size });
    live.push(id); // if allocation fails, the later "free" is ignored by the engine
  }
  return ops;
}

/** Build a CSV string (values quoted when needed). */
export function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(",")).join("\n");
}
