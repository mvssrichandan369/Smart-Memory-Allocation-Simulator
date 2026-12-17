/**
 * Learn Memory Allocation — viva preparation page.
 * Twelve short topics in plain language with diagrams. The interactive demo runs
 * the same 180 KB request through the real engine once per algorithm.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHMS, ALGORITHM_INFO, type AlgorithmType, type MemoryState } from "@/types/memory";
import { ALGORITHM_LESSONS, EXAMPLE_REQUEST, EXAMPLE_SETUP, EXAMPLE_TOTAL } from "@/content/algorithms";
import { cn } from "@/lib/utils";

/** Small static memory-bar diagram. */
function Diagram({ parts, total }: { parts: { size: number; label: string; kind: "alloc" | "free" | "warn" }[]; total: number }) {
  const cls = { alloc: "pattern-alloc bg-alloc text-white", free: "bg-free-muted text-foreground", warn: "bg-warn/25 text-foreground" };
  return (
    <div className="flex h-8 w-full overflow-hidden rounded-md border">
      {parts.filter((p) => p.size > 0).map((p, i) => (
        <div key={i} className={cn("flex min-w-0 items-center justify-center overflow-hidden px-1 text-[11px] font-medium", cls[p.kind])}
          style={{ width: `${(p.size / total) * 100}%` }}>
          <span className="truncate">{p.label}</span>
        </div>
      ))}
    </div>
  );
}

function Topic({ id, n, title, children }: { id: string; n: number; title: string; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20">
      <Panel title={`${n}. ${title}`}>
        <div className="space-y-3 p-4 text-[13.5px] leading-relaxed">{children}</div>
      </Panel>
    </div>
  );
}

const TOPICS: [string, string][] = [
  ["intro", "Introduction"], ["contiguous", "Contiguous allocation"], ["first", "First Fit"], ["best", "Best Fit"],
  ["next", "Next Fit"], ["worst", "Worst Fit"], ["split", "Memory splitting"], ["merge", "Memory merging"],
  ["internal", "Internal fragmentation"], ["external", "External fragmentation"], ["utilization", "Memory utilization"], ["compare", "Algorithm comparison"],
];

function InteractiveDemo() {
  const [algo, setAlgo] = useState<AlgorithmType>("first-fit");
  const [live, setLive] = useState<Partial<Record<AlgorithmType, MemoryState>>>({});
  useEffect(() => {
    let on = true;
    Promise.all(ALGORITHMS.map(async (a) => {
      const s = await memoryApi.simulate(EXAMPLE_TOTAL, a, [...EXAMPLE_SETUP, { ...EXAMPLE_REQUEST, type: "alloc" as const }]);
      return [a, s] as const;
    })).then((e) => { if (on) setLive(Object.fromEntries(e)); }).catch(() => {});
    return () => { on = false; };
  }, []);
  const s = live[algo];
  return (
    <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12.5px] font-medium">Try it — same memory, 180 KB request:</span>
        {ALGORITHMS.map((a) => (
          <Button key={a} size="sm" variant={algo === a ? "default" : "outline"} onClick={() => setAlgo(a)}>{ALGORITHM_INFO[a].short}</Button>
        ))}
      </div>
      {s?.lastResult ? (
        <>
          <MemoryVisualizer blocks={s.blocks} total={s.totalMemory} highlightId={s.lastResult.blockId} height="h-9" compact />
          <p className="text-[13px]">
            <b>{ALGORITHM_INFO[algo].name}</b> placed the request at <b className="num">{s.lastResult.start}–{s.lastResult.end} KB</b> after examining {s.lastResult.checked.length} block(s).
            Switch algorithms above — the choice changes even though the memory and request are identical.
          </p>
        </>
      ) : <Loading />}
    </div>
  );
}

export function LearnPage() {
  return (
    <>
      <PageHeader title="Learn Memory Allocation" description="Everything you need for the viva, in plain language. Diagrams are illustrative; the interactive demo uses real engine results." />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TOPICS.map(([id, t], i) => <a key={id} href={`#learn-${id}`} className="no-underline"><Tag className="text-[11.5px]">{i + 1}. {t}</Tag></a>)}
      </div>
      <div className="space-y-4">
        <Topic id="learn-intro" n={1} title="Introduction to memory management">
          <p>Every running program (process) needs space in main memory (RAM). The operating system's memory manager decides <b>where</b> each process goes. RAM is limited, so the manager must place processes efficiently: waste as little as possible, and keep memory usable for future requests.</p>
          <p className="text-muted-foreground">In this project, memory is a single row of KB-sized addresses, from 0 up to the total size. A <b>block</b> is a continuous stretch of memory that is either allocated to a process or free.</p>
          <Diagram total={1000} parts={[{ size: 300, label: "Process A · 300 KB", kind: "alloc" }, { size: 200, label: "free 200", kind: "free" }, { size: 500, label: "Process B · 500 KB", kind: "alloc" }]} />
        </Topic>

        <Topic id="learn-contiguous" n={2} title="Contiguous memory allocation">
          <p>Each process must occupy one <b>continuous</b> (unbroken) range of addresses — it cannot be scattered. So a 180 KB process needs one free block of at least 180 KB; two separate 100 KB holes are not enough. This rule is what makes the choice of block important, and what causes external fragmentation later.</p>
          <p className="text-muted-foreground">The question every allocation answers: <i>which free block should get the process?</i> The four fit algorithms are four different answers.</p>
        </Topic>

        {(["first-fit", "best-fit", "next-fit", "worst-fit"] as const).map((a, i) => (
          <Topic key={a} id={`learn-${["first", "best", "next", "worst"][i]}`} n={3 + i} title={ALGORITHM_INFO[a].name}>
            <p>{ALGORITHM_LESSONS[a].definition}</p>
            <p className="text-muted-foreground"><b>Example:</b> {ALGORITHM_LESSONS[a].example}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><div className="label-xs mb-1 text-bull">Advantages</div><ul className="list-disc space-y-1 pl-5 text-[13px]">{ALGORITHM_LESSONS[a].advantages.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div><div className="label-xs mb-1 text-bear">Disadvantages</div><ul className="list-disc space-y-1 pl-5 text-[13px]">{ALGORITHM_LESSONS[a].disadvantages.map((x) => <li key={x}>{x}</li>)}</ul></div>
            </div>
            {a === "first-fit" && <InteractiveDemo />}
          </Topic>
        ))}

        <Topic id="learn-split" n={7} title="Memory splitting (MEMSPLIT)">
          <p>When the chosen free block is <b>larger</b> than the request, it is split in two: the front part is given to the process, the back part stays free for future requests. If the block is exactly the requested size, no split happens.</p>
          <Diagram total={300} parts={[{ size: 180, label: "Process · 180 KB", kind: "alloc" }, { size: 120, label: "free 120 KB", kind: "free" }]} />
          <p className="text-muted-foreground">A 300 KB free block after placing a 180 KB process: 180 KB allocated + 120 KB still free.</p>
        </Topic>

        <Topic id="learn-merge" n={8} title="Memory merging (MEMMERGE)">
          <p>When a process is deallocated, its block becomes free. If the block <b>next to it</b> (before or after) is also free, the two are merged into one bigger block. Without merging, memory would slowly shatter into tiny pieces even though the total free space is large.</p>
          <Diagram total={600} parts={[{ size: 200, label: "free 200", kind: "free" }, { size: 200, label: "just released · 200", kind: "warn" }, { size: 200, label: "Process C", kind: "alloc" }]} />
          <p className="text-muted-foreground">Releasing the middle block: it touches a free block on the left, so MEMMERGE joins them into one 400 KB free block.</p>
        </Topic>

        <Topic id="learn-internal" n={9} title="Internal fragmentation">
          <p>Wasted space <b>inside</b> an allocated block: the block given to a process is bigger than the process needs, and the extra bytes sit unused inside it. This happens in fixed-size schemes (paging, buddy system) where blocks come in fixed sizes. <b>The four fit algorithms in this project split blocks exactly, so they have no internal fragmentation</b> — the Buddy System extension page shows internal fragmentation in action.</p>
        </Topic>

        <Topic id="learn-external" n={10} title="External fragmentation">
          <p>Wasted space <b>between</b> allocated blocks: total free memory is enough for a request, but it is scattered across holes that are each too small. Formula used everywhere in this app:</p>
          <p className="num rounded-md border bg-muted px-3 py-2 text-[13px]">External fragmentation = (Total free − Largest free block) / Total free × 100% &nbsp;(0% when nothing is free)</p>
          <p className="text-muted-foreground">Example: 400 KB free in two 200 KB holes → (400 − 200) / 400 = <b>50%</b>. A 300 KB request fails even though 400 KB is free. The Compaction feature on the Simulator fixes this by sliding all allocated blocks together.</p>
        </Topic>

        <Topic id="learn-utilization" n={11} title="Memory utilization">
          <p>The percentage of total memory currently holding processes:</p>
          <p className="num rounded-md border bg-muted px-3 py-2 text-[13px]">Utilization = Allocated memory / Total memory × 100%</p>
          <p className="text-muted-foreground">High utilization is good, but chasing it with the wrong algorithm can raise external fragmentation and make future large requests fail.</p>
        </Topic>

        <Topic id="learn-compare" n={12} title="Comparison of the four algorithms">
          <table className="w-full">
            <thead><tr><Th>Algorithm</Th><Th>Speed</Th><Th>Leftover size</Th><Th>Typical weakness</Th></tr></thead>
            <tbody>
              <tr><Td className="font-medium">First Fit</Td><Td>Fast</Td><Td>Medium</Td><Td>Small holes pile up at low addresses</Td></tr>
              <tr><Td className="font-medium">Best Fit</Td><Td>Slow (full scan)</Td><Td>Smallest</Td><Td>Many tiny unusable holes</Td></tr>
              <tr><Td className="font-medium">Next Fit</Td><Td>Fastest</Td><Td>Medium</Td><Td>Breaks the big end-of-memory block</Td></tr>
              <tr><Td className="font-medium">Worst Fit</Td><Td>Slow (full scan)</Td><Td>Largest</Td><Td>Large requests fail sooner</Td></tr>
            </tbody>
          </table>
          <p className="text-muted-foreground"><b>Key viva point:</b> no algorithm is always best — the winner depends on the workload (request sizes and order). The Comparison page proves this by running identical workloads on all four.</p>
        </Topic>
      </div>
    </>
  );
}
