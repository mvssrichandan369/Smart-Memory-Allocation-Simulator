/**
 * Presentation mode — a full-screen faculty demonstration deck.
 * Structure: intro, problem statement, objectives, architecture, the four algorithms,
 * splitting & merging, live scenario demos (loaded into the real engine),
 * a live algorithm comparison, live test results, and a conclusion.
 * ← / → or PageUp / PageDown to navigate.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Maximize2, Minimize2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, Tag } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { useMemory } from "@/hooks/useMemory";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHMS, ALGORITHM_INFO, DEMO_WORKLOAD, SCENARIOS, type ComparisonResult, type MemoryState } from "@/types/memory";
import { ALGORITHM_LESSONS } from "@/content/algorithms";
import { checkScenario } from "@/utils/scenarioChecks";
import { fmtKB, fmtPct } from "@/utils/format";

const Slide = ({ k, title, sub, children }: { k: string; title: string; sub?: string; children: ReactNode }) => (
  <div key={k} className="space-y-6">
    <div>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-[44px]">{title}</h1>
      {sub && <p className="mt-2 max-w-4xl text-[17px] text-muted-foreground sm:text-[20px]">{sub}</p>}
    </div>
    {children}
  </div>
);

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-lg border bg-panel p-5">
    <div className="label-xs mb-2 text-[13px]">{title}</div>
    <div className="text-[17px] leading-snug">{children}</div>
  </div>
);

export function PresentPage() {
  const { state, stats, loadScenario, activeScenario } = useMemory();
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const [comparison, setComparison] = useState<ComparisonResult[] | null>(null);
  const [tests, setTests] = useState<{ sc: (typeof SCENARIOS)[number]; state: MemoryState; ok: boolean }[] | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const INTRO = 6; // slides before the live scenario demos
  const total = INTRO + SCENARIOS.length + 3; // + comparison, test results, conclusion
  const scenarioIdx = index - INTRO;
  const sc = scenarioIdx >= 0 && scenarioIdx < SCENARIOS.length ? SCENARIOS[scenarioIdx] : undefined;
  const compareIdx = INTRO + SCENARIOS.length;
  const testsIdx = compareIdx + 1;

  // Load the scenario into the engine when a scenario slide is shown.
  useEffect(() => { if (sc && activeScenario !== sc.id) loadScenario(sc.id); }, [sc?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Run the comparison and the test suite lazily, the first time their slide appears.
  useEffect(() => {
    if (index === compareIdx && !comparison)
      memoryApi.compare(DEMO_WORKLOAD.totalMemory, DEMO_WORKLOAD.ops).then(setComparison).catch(() => {});
    if (index === testsIdx && !tests)
      Promise.all(SCENARIOS.map(async (s) => {
        const st = await memoryApi.simulate(s.totalMemory, s.algorithm, s.ops);
        return { sc: s, state: st, ok: checkScenario(s, st).ok };
      })).then(setTests).catch(() => {});
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") setIndex((i) => Math.min(total - 1, i + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setIndex((i) => Math.max(0, i - 1));
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("fullscreenchange", onFs); };
  }, [total]);

  if (!state || !stats) return <Loading />;
  const ready = sc ? activeScenario === sc.id : true;
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : rootRef.current?.requestFullscreen());

  return (
    <div ref={rootRef} className="flex min-h-[calc(100vh-8rem)] flex-col gap-6 rounded-lg border bg-background p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Tag tone="info">Slide {index + 1} / {total}</Tag>
          {sc && <><Tag>{ALGORITHM_INFO[sc.algorithm].name}</Tag><Tag>{fmtKB(sc.totalMemory)}</Tag></>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} aria-label="Previous slide"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" onClick={() => setIndex((i) => Math.min(total - 1, i + 1))} disabled={index === total - 1} aria-label="Next slide"><ChevronRight className="size-4" /></Button>
          <Button variant="outline" onClick={toggleFull}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />} {full ? "Exit" : "Full screen"}</Button>
        </div>
      </div>

      {index === 0 && (
        <Slide k="intro" title="Smart Memory Allocation Simulator" sub="B.Tech Operating Systems — Project #27: Memory Allocation">
          <div className="grid gap-6 md:grid-cols-3">
            <Card title="What it is">An interactive simulator for contiguous memory allocation: processes are placed into memory, blocks split and merge, and every step is visualized.</Card>
            <Card title="The engine">A C++17 backend implements the allocation logic and exposes a REST API. This React interface only visualizes what the engine computes.</Card>
            <Card title="The four algorithms">First Fit, Best Fit, Next Fit and Worst Fit — run side by side on identical workloads and compared with real statistics.</Card>
          </div>
        </Slide>
      )}

      {index === 1 && (
        <Slide k="problem" title="Problem statement" sub="How should an operating system decide where each process goes in RAM?">
          <div className="grid gap-6 md:grid-cols-2">
            <Card title="The constraint">Each process needs one continuous block of free memory at least as large as itself. Two separate holes cannot be combined for one process.</Card>
            <Card title="The problem">As processes come and go, free memory shatters into small holes. Enough memory may be free in total, yet a request still fails — external fragmentation.</Card>
            <Card title="The choice">Four classic placement strategies — First, Best, Next and Worst Fit — make different trade-offs between speed, leftover size and fragmentation.</Card>
            <Card title="The goal">Measure, visualize and compare these strategies on identical workloads with real execution, not theory alone.</Card>
          </div>
        </Slide>
      )}

      {index === 2 && (
        <Slide k="objectives" title="Objectives">
          <ul className="list-disc space-y-3 pl-8 text-[18px] leading-snug">
            <li>Implement First Fit, Best Fit, Next Fit and Worst Fit correctly in C++17.</li>
            <li>Implement the memory operations MEMCHK, MEMALLOC, MEMSPLIT, MEMFREE, MEMMERGE and MEMCOMPACT.</li>
            <li>Visualize the memory map, block splitting and free-block merging in real time.</li>
            <li>Compute honest statistics: utilization, external fragmentation, success and failure counts.</li>
            <li>Compare all four algorithms on identical workloads and random benchmarks.</li>
            <li>Verify correctness with automated tests and auditable test scenarios.</li>
          </ul>
        </Slide>
      )}

      {index === 3 && (
        <Slide k="arch" title="Architecture" sub="The C++ engine is the single source of truth; the interface never computes allocations itself.">
          <div className="flex flex-col items-stretch gap-3 text-center text-[16px]">
            <div className="rounded-lg border bg-panel p-4"><b>React + TypeScript interface</b><br /><span className="text-muted-foreground">memory map, step-through replay, comparison charts, test results</span></div>
            <div className="text-muted-foreground">↓ REST API (JSON) — one service layer: memoryApi.ts</div>
            <div className="rounded-lg border bg-panel p-4"><b>C++17 engine</b><br /><span className="text-muted-foreground">FirstFit / BestFit / NextFit / WorstFit · MemoryOperations (MEMCHK, MEMSPLIT, MEMALLOC, MEMFREE, MEMMERGE, MEMCOMPACT) · statistics</span></div>
          </div>
          <p className="text-[14px] text-muted-foreground">In this online preview the same interface runs on a TypeScript demonstration copy of the engine (labeled “demo” in the top bar). The downloadable project runs against the real C++ server.</p>
        </Slide>
      )}

      {index === 4 && (
        <Slide k="algos" title="The four placement algorithms" sub="Same request, same memory — four different decisions.">
          <div className="grid gap-4 md:grid-cols-2">
            {ALGORITHMS.map((a) => (
              <div key={a} className="rounded-lg border bg-panel p-5">
                <div className="mb-1 flex items-center gap-2"><span className="font-display text-[19px] font-semibold">{ALGORITHM_INFO[a].name}</span><Tag>{ALGORITHM_INFO[a].short}</Tag></div>
                <p className="text-[15px] leading-snug">{ALGORITHM_LESSONS[a].definition}</p>
                <p className="mt-2 text-[13.5px] text-muted-foreground"><b className="text-bull">+</b> {ALGORITHM_LESSONS[a].advantages[0]} &nbsp; <b className="text-bear">−</b> {ALGORITHM_LESSONS[a].disadvantages[0]}</p>
              </div>
            ))}
          </div>
          <p className="text-[14px] text-muted-foreground">The Buddy System is included as an advanced extension — it is not one of the four required Fit algorithms.</p>
        </Slide>
      )}

      {index === 5 && (
        <Slide k="splitmerge" title="Splitting and merging" sub="The two operations that keep memory usable.">
          <div className="grid gap-6 md:grid-cols-2">
            <Card title="MEMSPLIT — on allocation">If the chosen free block is larger than the request, it is cut in two: the front goes to the process, the rest stays free. A 300 KB hole taking a 180 KB process leaves a 120 KB hole.</Card>
            <Card title="MEMMERGE — on deallocation">When a process is released, the engine checks its neighbours. Adjacent free blocks are joined into one larger block, directly fighting external fragmentation.</Card>
          </div>
          <p className="text-[15px] text-muted-foreground">Both are shown live on the next slides — watch the memory map when a block splits or two holes merge.</p>
        </Slide>
      )}

      {sc && (
        <Slide k={sc.id} title={sc.title} sub={sc.description}>
          {ready ? (
            <>
              <MemoryVisualizer blocks={state.blocks} total={state.totalMemory} highlightId={state.lastResult?.blockId} failed={state.lastResult}
                pointer={state.algorithm === "next-fit" ? state.nextFitPointer : undefined} height="h-32" />
              <div className="grid gap-6 md:grid-cols-2">
                <Card title="Expected behaviour">{sc.expected}</Card>
                <Card title="Actual result (from the engine)">
                  <div className="num grid grid-cols-2 gap-x-4 gap-y-1">
                    <span className="text-muted-foreground">Succeeded</span><span className="text-right text-bull">{stats.successfulAllocations}</span>
                    <span className="text-muted-foreground">Failed</span><span className={`text-right ${stats.failedAllocations ? "text-bear" : ""}`}>{stats.failedAllocations}</span>
                    <span className="text-muted-foreground">Utilization</span><span className="text-right">{fmtPct(stats.utilization)}</span>
                    <span className="text-muted-foreground">Free / largest</span><span className="text-right">{fmtKB(stats.freeMemory)} / {fmtKB(stats.largestFreeBlock)}</span>
                    <span className="text-muted-foreground">Ext. fragmentation</span><span className="text-right">{fmtPct(stats.externalFragmentation)}</span>
                  </div>
                </Card>
              </div>
            </>
          ) : <Loading />}
        </Slide>
      )}

      {index === compareIdx && (
        <Slide k="compare" title="Performance comparison" sub={`Identical workload (${DEMO_WORKLOAD.ops.length} operations on ${fmtKB(DEMO_WORKLOAD.totalMemory)}) run on all four algorithms by the engine.`}>
          {comparison ? (
            <div className="grid gap-4 md:grid-cols-4">
              {comparison.map((r) => (
                <div key={r.algorithm} className="rounded-lg border bg-panel p-4">
                  <div className="font-display text-[17px] font-semibold">{ALGORITHM_INFO[r.algorithm].name}</div>
                  <div className="num mt-2 grid grid-cols-2 gap-1 text-[14px]">
                    <span className="text-muted-foreground">Success</span><span className="text-right text-bull">{r.statistics.successfulAllocations}</span>
                    <span className="text-muted-foreground">Failed</span><span className={`text-right ${r.statistics.failedAllocations ? "text-bear" : ""}`}>{r.statistics.failedAllocations}</span>
                    <span className="text-muted-foreground">Utilization</span><span className="text-right">{fmtPct(r.statistics.utilization)}</span>
                    <span className="text-muted-foreground">Ext. frag</span><span className="text-right">{fmtPct(r.statistics.externalFragmentation)}</span>
                  </div>
                  <div className="mt-3"><MemoryVisualizer blocks={r.blocks} total={DEMO_WORKLOAD.totalMemory} height="h-6" compact /></div>
                </div>
              ))}
            </div>
          ) : <Loading />}
          <p className="text-[15px] text-muted-foreground">The best-performing algorithm depends on the workload — the Comparison page proves it with random benchmarks over many runs.</p>
        </Slide>
      )}

      {index === testsIdx && (
        <Slide k="tests" title="Test results" sub="Every scenario executed against the engine just now — nothing pre-recorded.">
          {tests ? (
            <>
              <Tag tone={tests.every((t) => t.ok) ? "bull" : "bear"} className="h-8 px-3 text-[14px]">{tests.filter((t) => t.ok).length} / {tests.length} verified</Tag>
              <div className="grid gap-2 md:grid-cols-2">
                {tests.map((t, i) => (
                  <div key={t.sc.id} className="flex items-center gap-3 rounded-lg border bg-panel px-4 py-3 text-[15px]">
                    {t.ok ? <CheckCircle2 className="size-5 shrink-0 text-bull" /> : <XCircle className="size-5 shrink-0 text-bear" />}
                    <span className="font-medium">{i + 1}. {t.sc.title}</span>
                    <span className="num ml-auto text-[13px] text-muted-foreground">{t.state.statistics.successfulAllocations}✓ {t.state.statistics.failedAllocations}✗ · {fmtPct(t.state.statistics.utilization)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : <Loading />}
        </Slide>
      )}

      {index === total - 1 && (
        <Slide k="end" title="Conclusion">
          <ul className="list-disc space-y-3 pl-8 text-[18px] leading-snug">
            <li>All four placement algorithms are implemented in C++ and verified against their definitions with randomized audits.</li>
            <li>Splitting, merging and compaction are visualized step by step — the memory map always reflects real engine state.</li>
            <li>Statistics are computed, never hardcoded: utilization, external fragmentation, success and failure counts.</li>
            <li>Comparison on identical workloads shows there is no universal winner — the right algorithm depends on the workload.</li>
          </ul>
          <p className="text-[16px] text-muted-foreground">Thank you — questions welcome.</p>
        </Slide>
      )}

      <p className="mt-auto text-[12.5px] text-muted-foreground">Use ← / → keys to move between slides.</p>
    </div>
  );
}
