/**
 * Shared frontend types. These match the JSON returned by the C++ engine (backend/src/main.cpp).
 * If you change one side, change the other. All sizes and addresses are in KB.
 */

export type AlgorithmType = "first-fit" | "best-fit" | "next-fit" | "worst-fit";

export type BlockStatus = "free" | "allocated";

export interface MemoryBlock {
  id: string;
  start: number; // KB offset
  size: number; // KB
  status: BlockStatus;
  processId?: string;
}

export type ProcessStatus = "waiting" | "allocated" | "failed" | "released";

export interface Process {
  id: string;
  name: string;
  requested: number;
  allocated: number;
  start: number | null;
  status: ProcessStatus;
}

export interface AllocationRequest {
  processId: string;
  name?: string;
  size: number;
}

export interface AllocationResult {
  success: boolean;
  processId: string;
  size: number;
  algorithm: AlgorithmType;
  blockId?: string;
  start?: number;
  end?: number;
  split: boolean;
  remainingFree: number;
  message: string;
  /** Blocks examined by MEMCHK, in the order the algorithm inspected them (for step-by-step mode). */
  checked: ScanStep[];
}

export interface ScanStep {
  blockId: string;
  start: number;
  size: number;
  free: boolean;
  fits: boolean;
  chosen: boolean;
}

export type OperationType =
  | "CREATE"
  | "MEMCHK"
  | "MEMALLOC"
  | "MEMSPLIT"
  | "MEMFREE"
  | "MEMMERGE"
  | "FAIL"
  | "RESET"
  | "CONFIG"
  | "MEMCOMPACT";

export interface HistoryEntry {
  id: number;
  time: number;
  type: OperationType;
  status: "success" | "failure" | "info";
  processId?: string;
  size?: number;
  message: string;
}

export interface MemoryStatistics {
  totalMemory: number;
  allocatedMemory: number;
  freeMemory: number;
  utilization: number;
  freeBlockCount: number;
  allocatedBlockCount: number;
  largestFreeBlock: number;
  externalFragmentation: number;
  activeProcesses: number;
  totalRequests: number;
  successfulAllocations: number;
  failedAllocations: number;
  successRate: number;
  failureRate: number;
}

export interface UsageSample {
  step: number;
  label: string;
  utilization: number;
  fragmentation: number;
  free: number;
  largestFree: number;
}

/** One replayable step. A session = (totalMemory, startAlgorithm, ops). */
export type WorkloadOp =
  | { type: "alloc"; processId: string; size: number }
  | { type: "free"; processId: string }
  | { type: "algorithm"; algorithm: AlgorithmType }
  | { type: "compact" };

export interface MemoryState {
  totalMemory: number;
  algorithm: AlgorithmType;
  /** Algorithm active when the session started (needed to replay `ops`). */
  startAlgorithm: AlgorithmType;
  blocks: MemoryBlock[];
  processes: Process[];
  nextFitPointer: number;
  history: HistoryEntry[];
  requests: { success: number; failed: number };
  samples: UsageSample[];
  lastResult: AllocationResult | null;
  ops: WorkloadOp[];
  seq: number;
  /** Computed by the engine for this state. */
  statistics: MemoryStatistics;
}

export interface ComparisonResult {
  algorithm: AlgorithmType;
  statistics: MemoryStatistics;
  blocks: MemoryBlock[];
}


// ----------------------------------------------------------------- Buddy system

export interface BuddyBlock {
  start: number;
  size: number; // always a power of two
  free: boolean;
  processId?: string;
  requested?: number; // KB actually requested (≤ size)
}

export interface BuddyStatistics {
  totalMemory: number;
  allocatedMemory: number; // sum of allocated block sizes
  requestedMemory: number; // sum of requested sizes
  internalFragmentation: number; // allocated − requested (KB)
  internalFragmentationPct: number; // of allocated
  freeMemory: number;
  largestFreeBlock: number;
  externalFragmentation: number;
  utilization: number; // requested / total
}

export interface BuddyState {
  totalMemory: number;
  minBlock: number;
  blocks: BuddyBlock[];
  history: HistoryEntry[];
  requests: { success: number; failed: number };
  statistics: BuddyStatistics;
}

// ---------------------------------------------------------------------------
// Display text and test scenarios (data only — the algorithms live in C++).
// ---------------------------------------------------------------------------

export const ALGORITHMS: AlgorithmType[] = ["first-fit", "best-fit", "next-fit", "worst-fit"];

export const ALGORITHM_INFO: Record<AlgorithmType, { name: string; short: string; rule: string }> = {
  "first-fit": { name: "First Fit", short: "FF", rule: "Scans from the lowest address and takes the first free block large enough." },
  "best-fit": { name: "Best Fit", short: "BF", rule: "Takes the smallest free block that can hold the request, leaving the smallest leftover." },
  "next-fit": { name: "Next Fit", short: "NF", rule: "Resumes scanning from the last allocation point and wraps around to the start." },
  "worst-fit": { name: "Worst Fit", short: "WF", rule: "Takes the largest free block, leaving the largest possible leftover." },
};


export interface Scenario {
  id: string;
  title: string;
  description: string;
  expected: string;
  totalMemory: number;
  algorithm: AlgorithmType;
  ops: WorkloadOp[];
}

const a = (processId: string, size: number): WorkloadOp => ({ type: "alloc", processId, size });
const f = (processId: string): WorkloadOp => ({ type: "free", processId });

export const DEMO_WORKLOAD = { totalMemory: 1024, algorithm: "first-fit" as AlgorithmType, ops: [a("P1", 212), a("P2", 417), a("P3", 112), a("P4", 96), f("P2"), a("P5", 150)] };

export const SCENARIOS: Scenario[] = [
  { id: "basic", title: "Basic allocation", description: "Three processes into empty memory.", expected: "All 3 succeed, placed contiguously from address 0; 400 KB remains free in one block.", totalMemory: 1000, algorithm: "first-fit", ops: [a("P1", 100), a("P2", 200), a("P3", 300)] },
  { id: "exact", title: "Exact-fit allocation", description: "A request exactly the size of a hole.", expected: "D fills B's 200 KB hole exactly — no split; memory is 100% utilized.", totalMemory: 600, algorithm: "first-fit", ops: [a("A", 200), a("B", 200), a("C", 200), f("B"), a("D", 200)] },
  { id: "exhaustion", title: "Memory exhaustion", description: "Requests exceed total capacity.", expected: "P1 and P2 succeed; P3 (100 KB) fails — only 50 KB free.", totalMemory: 500, algorithm: "first-fit", ops: [a("P1", 300), a("P2", 150), a("P3", 100)] },
  { id: "fragmentation", title: "External fragmentation", description: "Enough total free memory, but split.", expected: "400 KB free in two 200 KB holes; P6 (300 KB) fails. Fragmentation = 50%.", totalMemory: 1000, algorithm: "first-fit", ops: [a("P1", 200), a("P2", 200), a("P3", 200), a("P4", 200), a("P5", 200), f("P2"), f("P4"), a("P6", 300)] },
  { id: "merge", title: "Deallocation & merging", description: "Adjacent holes coalesce on free.", expected: "Freeing A then B merges into a 400 KB hole; freeing C merges everything back to one 800 KB block.", totalMemory: 800, algorithm: "first-fit", ops: [a("A", 200), a("B", 200), a("C", 200), f("A"), f("B"), f("C")] },
  { id: "multi", title: "Multiple processes", description: "Eight mixed-size processes with frees.", expected: "All succeed; freeing P3 and P6 leaves holes reused by P9 and P10.", totalMemory: 2048, algorithm: "first-fit", ops: [a("P1", 128), a("P2", 256), a("P3", 64), a("P4", 300), a("P5", 180), a("P6", 220), a("P7", 90), a("P8", 400), f("P3"), f("P6"), a("P9", 60), a("P10", 200)] },
  { id: "bestfit", title: "Best Fit comparison", description: "Holes of 300 KB and 150 KB; request 140 KB.", expected: "Best Fit picks the 150 KB hole @600; First Fit would pick the 300 KB hole @100.", totalMemory: 1000, algorithm: "best-fit", ops: [a("A", 100), a("B", 300), a("C", 200), a("D", 150), a("E", 250), f("B"), f("D"), a("X", 140)] },
  { id: "nextfit", title: "Next Fit pointer", description: "Hole at the start, pointer after C.", expected: "D (50 KB) goes to 300 KB (after the last allocation), not to the free hole at 0 as First Fit would.", totalMemory: 600, algorithm: "next-fit", ops: [a("A", 100), a("B", 100), a("C", 100), f("A"), a("D", 50), a("E", 50)] },
  { id: "churn", title: "Repeated alloc / dealloc", description: "Five rounds of allocate–free with splits and merges.", expected: "All 5 allocations succeed; D splits B's old hole; after everything is freed, memory merges back to one 500 KB block.", totalMemory: 500, algorithm: "first-fit", ops: [a("A", 100), a("B", 100), a("C", 100), f("B"), a("D", 50), f("A"), a("E", 120), f("C"), f("D"), f("E")] },
];
