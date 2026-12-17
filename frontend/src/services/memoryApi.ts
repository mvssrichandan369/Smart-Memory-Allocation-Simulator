/**
 * memoryApi.ts — the ONLY place the frontend talks to the C++ engine.
 * Base URL comes from VITE_MEMORY_API_URL (see .env.example), default http://localhost:8081/api.
 * Every method returns exactly what the C++ server sends back.
 */
import type {
  AlgorithmType, AllocationRequest, BuddyState, ComparisonResult, MemoryState, MemoryStatistics, WorkloadOp,
} from "@/types/memory";

export interface MemoryApi {
  mode: "demo" | "remote";
  initialize(totalMemory: number, algorithm: AlgorithmType): Promise<MemoryState>;
  getState(): Promise<MemoryState>;
  setAlgorithm(algorithm: AlgorithmType): Promise<MemoryState>;
  createProcess(req: AllocationRequest): Promise<MemoryState>;
  allocate(req: AllocationRequest): Promise<MemoryState>;
  allocateExisting(processId: string): Promise<MemoryState>;
  deallocate(processId: string): Promise<MemoryState>;
  removeProcess(processId: string): Promise<MemoryState>;
  compact(): Promise<MemoryState>;
  reset(): Promise<MemoryState>;
  /** Replace the live session with a replay of `ops`. */
  runWorkload(totalMemory: number, algorithm: AlgorithmType, ops: WorkloadOp[]): Promise<MemoryState>;
  /** Replay `ops` WITHOUT touching the live session (history slider, previews). */
  simulate(totalMemory: number, algorithm: AlgorithmType, ops: WorkloadOp[]): Promise<MemoryState>;
  getStatistics(): Promise<MemoryStatistics>;
  compare(totalMemory: number, ops: WorkloadOp[]): Promise<ComparisonResult[]>;
  buddyInit(totalMemory: number, minBlock: number): Promise<BuddyState>;
  buddyState(): Promise<BuddyState>;
  buddyAllocate(processId: string, size: number): Promise<BuddyState>;
  buddyFree(processId: string): Promise<BuddyState>;
}

function createRemoteApi(baseUrl: string): MemoryApi {
  const call = async <T,>(path: string, method = "GET", body?: unknown): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : null,
      });
    } catch {
      throw new Error(`Cannot reach the C++ engine at ${baseUrl}. Is memory_server running?`);
    }
    if (!res.ok) throw new Error((await res.text()) || `Engine error ${res.status}`);
    return res.json() as Promise<T>;
  };
  const id = encodeURIComponent;
  return {
    mode: "remote",
    initialize: (totalMemory, algorithm) => call("/memory/init", "POST", { totalMemory, algorithm }),
    getState: () => call("/memory/state"),
    setAlgorithm: (algorithm) => call("/memory/algorithm", "PUT", { algorithm }),
    createProcess: (r) => call("/processes", "POST", r),
    allocate: (r) => call("/memory/allocate", "POST", r),
    allocateExisting: (p) => call(`/processes/${id(p)}/allocate`, "POST"),
    deallocate: (processId) => call("/memory/deallocate", "POST", { processId }),
    removeProcess: (p) => call(`/processes/${id(p)}`, "DELETE"),
    compact: () => call("/memory/compact", "POST"),
    reset: () => call("/memory/reset", "POST"),
    runWorkload: (totalMemory, algorithm, ops) => call("/memory/workload", "POST", { totalMemory, algorithm, ops }),
    simulate: (totalMemory, algorithm, ops) => call("/memory/simulate", "POST", { totalMemory, algorithm, ops }),
    getStatistics: () => call("/memory/statistics"),
    compare: (totalMemory, ops) => call("/memory/compare", "POST", { totalMemory, ops }),
    buddyInit: (totalMemory, minBlock) => call("/buddy/init", "POST", { totalMemory, minBlock }),
    buddyState: () => call("/buddy/state"),
    buddyAllocate: (processId, size) => call("/buddy/allocate", "POST", { processId, size }),
    buddyFree: (processId) => call("/buddy/free", "POST", { processId }),
  };
}

export const API_BASE_URL: string = import.meta.env.VITE_MEMORY_API_URL || "http://localhost:8081/api";
export const memoryApi: MemoryApi = createRemoteApi(API_BASE_URL);
