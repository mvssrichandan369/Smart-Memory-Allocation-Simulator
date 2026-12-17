/**
 * Verifiable expectations for each test scenario. Each check runs against the REAL
 * engine output (memoryApi.simulate) — a scenario is "Verified" only if the engine's
 * actual statistics match these concrete assertions.
 */
import type { MemoryState, Scenario } from "@/types/memory";

export interface ScenarioCheck {
  ok: boolean;
  actual: string;
}

const statsOf = (s: MemoryState) => s.statistics;

/** One predicate per scenario. Returns what the engine actually produced. */
export function checkScenario(sc: Scenario, s: MemoryState): ScenarioCheck {
  const st = statsOf(s);
  const summary = `${st.successfulAllocations} succeeded, ${st.failedAllocations} failed · ${st.freeBlockCount} free block(s), largest ${st.largestFreeBlock} KB · fragmentation ${st.externalFragmentation.toFixed(1)}% · utilization ${st.utilization.toFixed(1)}%`;
  switch (sc.id) {
    case "basic":
      return { ok: st.successfulAllocations === 3 && st.failedAllocations === 0 && st.freeMemory === 400 && st.freeBlockCount === 1, actual: summary };
    case "exact":
      return { ok: st.successfulAllocations === 4 && st.failedAllocations === 0 && st.utilization === 100, actual: summary };
    case "exhaustion":
      return { ok: st.successfulAllocations === 2 && st.failedAllocations === 1 && st.freeMemory === 50, actual: summary };
    case "fragmentation":
      return { ok: st.successfulAllocations === 5 && st.failedAllocations === 1 && st.freeMemory === 400 && Math.abs(st.externalFragmentation - 50) < 0.01, actual: summary };
    case "merge":
      return { ok: st.successfulAllocations === 3 && st.failedAllocations === 0 && st.freeBlockCount === 1 && st.freeMemory === 800, actual: summary };
    case "multi":
      return { ok: st.successfulAllocations === 10 && st.failedAllocations === 0, actual: summary };
    case "bestfit": {
      const x = s.processes.find((p) => p.id === "X");
      return { ok: st.successfulAllocations === 6 && x?.start === 600, actual: `${summary} · X placed @${x?.start ?? "—"} KB (expected 600)` };
    }
    case "nextfit": {
      const d = s.processes.find((p) => p.id === "D");
      return { ok: d?.start === 300, actual: `${summary} · D placed @${d?.start ?? "—"} KB (expected 300, past the free hole at 0)` };
    }
    case "churn":
      return { ok: st.successfulAllocations === 5 && st.failedAllocations === 0 && st.freeBlockCount === 1 && st.freeMemory === 500, actual: summary };
    default:
      return { ok: false, actual: summary };
  }
}
