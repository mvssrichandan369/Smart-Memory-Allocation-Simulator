/**
 * useMemory — shares the simulator state with every page.
 * Every action calls the engine through memoryApi and stores the state it returns.
 * Also provides undo/redo, saving the session in this browser, and session export/import.
 * A "session" is (totalMemory, startAlgorithm, ops); replaying it rebuilds the exact memory state.
 */
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { memoryApi } from "@/services/memoryApi";
import {
  ALGORITHMS, DEMO_WORKLOAD, SCENARIOS,
  type AlgorithmType, type AllocationRequest, type MemoryState, type MemoryStatistics, type WorkloadOp,
} from "@/types/memory";

export interface Session {
  totalMemory: number;
  startAlgorithm: AlgorithmType;
  ops: WorkloadOp[];
}

interface MemoryContextValue {
  state: MemoryState | null;
  stats: MemoryStatistics | null;
  error: string | null;
  isDemoData: boolean;
  activeScenario: string | null;
  canUndo: boolean;
  canRedo: boolean;
  allocate: (req: AllocationRequest) => Promise<boolean>;
  createProcess: (req: AllocationRequest) => Promise<boolean>;
  allocateExisting: (id: string) => Promise<boolean>;
  deallocate: (id: string) => Promise<boolean>;
  removeProcess: (id: string) => Promise<boolean>;
  compact: () => Promise<boolean>;
  reset: () => Promise<boolean>;
  configure: (total: number, algorithm: AlgorithmType) => Promise<boolean>;
  setAlgorithm: (a: AlgorithmType) => Promise<boolean>;
  loadScenario: (id: string) => Promise<boolean>;
  loadSession: (session: Session, label?: string) => Promise<boolean>;
  undo: () => Promise<boolean>;
  redo: () => Promise<boolean>;
  exportSession: () => string | null;
  importSession: (json: string) => Promise<boolean>;
  retry: () => void;
}

const STORAGE_KEY = "mas-session-v1";
const MemoryContext = createContext<MemoryContextValue | null>(null);

const sessionOf = (s: MemoryState): Session => ({ totalMemory: s.totalMemory, startAlgorithm: s.startAlgorithm, ops: s.ops });

/** Validate an untrusted session object (from a file or storage). */
export function parseSession(value: unknown): Session {
  const v = value as Partial<Session> | null;
  if (!v || typeof v !== "object") throw new Error("Not a session file.");
  if (!Number.isInteger(v.totalMemory)) throw new Error("Session is missing totalMemory.");
  if (!ALGORITHMS.includes(v.startAlgorithm as AlgorithmType)) throw new Error("Session has an unknown algorithm.");
  if (!Array.isArray(v.ops)) throw new Error("Session is missing ops.");
  for (const op of v.ops as WorkloadOp[]) {
    const ok =
      (op.type === "alloc" && typeof op.processId === "string" && Number.isInteger(op.size)) ||
      (op.type === "free" && typeof op.processId === "string") ||
      (op.type === "algorithm" && ALGORITHMS.includes(op.algorithm)) ||
      op.type === "compact";
    if (!ok) throw new Error("Session contains an invalid step.");
  }
  return { totalMemory: v.totalMemory!, startAlgorithm: v.startAlgorithm!, ops: v.ops as WorkloadOp[] };
}

export function MemoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MemoryState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDemoData, setDemo] = useState(true);
  const [activeScenario, setScenario] = useState<string | null>(null);
  const [past, setPast] = useState<Session[]>([]);
  const [future, setFuture] = useState<Session[]>([]);
  const stateRef = useRef<MemoryState | null>(null);
  stateRef.current = state;

  // Start-up: restore the saved session if there is one, otherwise load the sample workload.
  const load = useCallback(() => {
    setError(null);
    let session: Session = { totalMemory: DEMO_WORKLOAD.totalMemory, startAlgorithm: DEMO_WORKLOAD.algorithm, ops: DEMO_WORKLOAD.ops };
    let demo = true;
    let scenario: string | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { session: unknown; isDemoData?: boolean; activeScenario?: string | null };
        session = parseSession(saved.session);
        demo = saved.isDemoData ?? false;
        scenario = saved.activeScenario ?? null;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    memoryApi
      .runWorkload(session.totalMemory, session.startAlgorithm, session.ops)
      .then((s) => { setState(s); setDemo(demo); setScenario(scenario); })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  // Save the session after every change.
  useEffect(() => {
    if (!state) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ session: sessionOf(state), isDemoData, activeScenario }));
  }, [state, isDemoData, activeScenario]);

  /** Run an engine call; on success record undo history and store the new state. */
  const exec = useCallback(async (fn: () => Promise<MemoryState>, after?: (s: MemoryState) => void, undoable = true) => {
    const before = stateRef.current;
    try {
      const s = await fn();
      if (undoable && before) { setPast((p) => [...p.slice(-49), sessionOf(before)]); setFuture([]); }
      setState(s);
      after?.(s);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Operation failed");
      return false;
    }
  }, []);

  const value = useMemo<MemoryContextValue>(() => {
    const notifyAlloc = (s: MemoryState) => {
      const r = s.lastResult;
      if (!r) return;
      if (r.success) toast.success(`${r.processId} → ${r.start}–${r.end} KB`, { description: r.message });
      else toast.error(`${r.processId} allocation failed`, { description: r.message });
    };
    const fresh = () => { setDemo(false); setScenario(null); };
    const replay = (s: Session) => memoryApi.runWorkload(s.totalMemory, s.startAlgorithm, s.ops);
    const loadSession = (s: Session, label?: string) =>
      exec(() => replay(s), () => { fresh(); if (label) toast.success(label); });

    return {
      state,
      stats: state ? state.statistics : null,
      error,
      isDemoData,
      activeScenario,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      allocate: (req) => exec(() => memoryApi.allocate(req), notifyAlloc),
      createProcess: (req) => exec(() => memoryApi.createProcess(req), () => toast.success(`Process ${req.processId} created`)),
      allocateExisting: (id) => exec(() => memoryApi.allocateExisting(id), notifyAlloc),
      deallocate: (id) => exec(() => memoryApi.deallocate(id), () => toast.success(`${id} released`)),
      removeProcess: (id) => exec(() => memoryApi.removeProcess(id)),
      compact: () => exec(() => memoryApi.compact(), (s) => toast.success("Memory compacted", { description: s.history.at(-1)?.message })),
      reset: () => exec(() => memoryApi.reset(), () => { fresh(); toast("Memory reset"); }),
      configure: (total, algorithm) => exec(() => memoryApi.initialize(total, algorithm), () => { fresh(); toast.success(`Memory set to ${total} KB`); }),
      setAlgorithm: (a) => exec(() => memoryApi.setAlgorithm(a)),
      loadScenario: (id) => {
        const sc = SCENARIOS.find((x) => x.id === id);
        if (!sc) return Promise.resolve(false);
        return exec(() => memoryApi.runWorkload(sc.totalMemory, sc.algorithm, sc.ops), () => {
          setDemo(false);
          setScenario(id);
          toast.success(`Scenario loaded: ${sc.title}`);
        });
      },
      loadSession,
      undo: async () => {
        const prev = past.at(-1);
        const cur = stateRef.current;
        if (!prev || !cur) return false;
        const ok = await exec(() => replay(prev), undefined, false);
        if (ok) { setPast((p) => p.slice(0, -1)); setFuture((f) => [...f, sessionOf(cur)]); setScenario(null); }
        return ok;
      },
      redo: async () => {
        const next = future.at(-1);
        const cur = stateRef.current;
        if (!next || !cur) return false;
        const ok = await exec(() => replay(next), undefined, false);
        if (ok) { setFuture((f) => f.slice(0, -1)); setPast((p) => [...p, sessionOf(cur)]); setScenario(null); }
        return ok;
      },
      exportSession: () => {
        if (!state) return null;
        return JSON.stringify({ format: "memsim-session", version: 1, exportedAt: new Date().toISOString(), ...sessionOf(state) }, null, 2);
      },
      importSession: async (json) => {
        let session: Session;
        try { session = parseSession(JSON.parse(json)); } catch (e) {
          toast.error(e instanceof Error ? e.message : "Invalid session file");
          return false;
        }
        return loadSession(session, `Session imported (${session.ops.length} steps)`);
      },
      retry: load,
    };
  }, [state, error, isDemoData, activeScenario, past, future, exec, load]);

  return createElement(MemoryContext.Provider, { value }, children);
}

export function useMemory() {
  const v = useContext(MemoryContext);
  if (!v) throw new Error("useMemory must be used within MemoryProvider");
  return v;
}
