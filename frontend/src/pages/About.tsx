import type { ReactNode } from "react";
import { PageHeader, Panel, Tag } from "@/components/Primitives";
import { ALGORITHMS, ALGORITHM_INFO } from "@/types/memory";
import { API_BASE_URL, memoryApi } from "@/services/memoryApi";


const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Panel title={title}><div className="space-y-2 p-4 text-[13.5px] leading-relaxed">{children}</div></Panel>
);

const OPS: [string, string][] = [
  ["MEMCHK", "Check whether a free block can satisfy the request under the selected algorithm."],
  ["MEMALLOC", "Mark the selected block as owned by the process."],
  ["MEMSPLIT", "Split a larger free block into the allocated part and a free remainder."],
  ["MEMFREE", "Release a process's block back to the free pool."],
  ["MEMMERGE", "Coalesce adjacent free blocks after deallocation."],
  ["MEMCOMPACT", "Move allocated blocks together so all free memory becomes one block (removes external fragmentation)."],
];

export function AboutPage() {
  return (
    <>
      <PageHeader title="Smart Memory Allocation Simulator & Visualizer" description="B.Tech Operating Systems · Project #27: Memory Allocation" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Abstract">
          <p>Contiguous memory allocation assigns each process a single region of main memory. The choice of free block affects utilization, fragmentation and the chance that later requests fail. This project provides an interactive simulator that applies four classical placement strategies to the same memory model and measures their effect on a shared workload.</p>
        </Section>
        <Section title="Problem statement">
          <p>Students usually study placement algorithms as static diagrams. It is hard to observe how splitting, merging and external fragmentation evolve over a sequence of requests, or how the same request sequence produces different outcomes under different algorithms.</p>
        </Section>
        <Section title="Objectives">
          <ul className="list-disc space-y-1 pl-5">
            <li>Implement First, Best, Next and Worst Fit on a variable-partition memory model.</li>
            <li>Visualize allocation, splitting, deallocation and merging in real time.</li>
            <li>Measure utilization, success rate and external fragmentation.</li>
            <li>Compare algorithms on identical workloads with reproducible scenarios.</li>
          </ul>
        </Section>
        <Section title="Allocation algorithms">
          {ALGORITHMS.map((a) => <p key={a}><span className="font-semibold">{ALGORITHM_INFO[a].name}.</span> {ALGORITHM_INFO[a].rule}</p>)}
        </Section>
        <Section title="Memory management operations">
          {OPS.map(([k, v]) => <p key={k}><Tag tone="info" className="num mr-2">{k}</Tag>{v}</p>)}
        </Section>
        <Section title="Technology stack">
          <p>React 19 with TypeScript, Vite, Tailwind CSS, Recharts and Lucide icons for the interface. The OS algorithms are implemented in C++17 and exposed over a REST API (cpp-httplib + nlohmann/json), built with CMake and tested with CTest.</p>
        </Section>
        <Section title="Architecture">
          <pre className="overflow-x-auto rounded-md border bg-muted p-3 text-[12px] leading-relaxed">{`frontend (React)            backend (C++17)
pages & components          main.cpp  – REST API (cpp-httplib)
   │ useMemory()               │
   ▼                           ▼
services/memoryApi.ts ──HTTP/JSON──► MemoryManager
                               ├─ FirstFit / BestFit / NextFit / WorstFit
                               ├─ MemoryOperations (CHK/ALLOC/SPLIT/FREE/MERGE/COMPACT)
                               ├─ BuddyAllocator
                               └─ Statistics`}</pre>
          <p>Engine in use: {memoryApi.mode === "remote" ? <Tag tone="bull">C++ engine at {API_BASE_URL}</Tag> : <Tag tone="warn">TypeScript demonstration engine (online preview)</Tag>}</p>
          <p className="text-muted-foreground">The downloadable project runs every operation in the C++ engine; this online preview uses a TypeScript copy of the same algorithms because it cannot run a C++ server. Both return identical JSON shapes, so the screens are the same.</p>
        </Section>
        <Section title="Future scope">
          <ul className="list-disc space-y-1 pl-5">
            <li>Segmentation and slab allocation models.</li>
            <li>Paging with page tables and TLB simulation.</li>
            <li>Multi-threaded allocation with locking and contention metrics.</li>
          </ul>
        </Section>
      </div>
    </>
  );
}
