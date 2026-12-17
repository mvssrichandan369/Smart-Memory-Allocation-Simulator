/**
 * The Four Algorithms — the core of Project #27.
 * Each algorithm gets a full explanation (definition, steps, pros/cons, example)
 * plus a LIVE result: the same worked example is run through the engine and the
 * actual placement is shown on a memory map.
 */
import { useEffect, useState } from "react";
import { Loading, PageHeader, Panel, Tag, Td, Th } from "@/components/Primitives";
import { MemoryVisualizer } from "@/components/MemoryVisualizer";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHMS, ALGORITHM_INFO, type AlgorithmType, type MemoryState } from "@/types/memory";
import { ALGORITHM_LESSONS, EXAMPLE_REQUEST, EXAMPLE_SETUP, EXAMPLE_TOTAL, type AlgorithmLesson } from "@/content/algorithms";
import { fmtKB } from "@/utils/format";
import { cn } from "@/lib/utils";

function List({ items, tone }: { items: string[]; tone: "bull" | "bear" }) {
  return (
    <ul className="space-y-1.5">
      {items.map((x) => (
        <li key={x} className="flex gap-2 text-[13px] leading-snug">
          <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", tone === "bull" ? "bg-bull" : "bg-bear")} />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function LessonCard({ algo, live }: { algo: AlgorithmType; live: MemoryState | null }) {
  const info = ALGORITHM_INFO[algo];
  const lesson: AlgorithmLesson = ALGORITHM_LESSONS[algo];
  const result = live?.lastResult;
  return (
    <Panel className="scroll-mt-20" title={info.name} hint={info.rule}>
      <div className="grid gap-5 p-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <div className="label-xs mb-1">Definition</div>
            <p className="text-[13.5px] leading-relaxed">{lesson.definition}</p>
          </div>
          <div>
            <div className="label-xs mb-1">How it works</div>
            <ol className="space-y-1.5">
              {lesson.howItWorks.map((s, i) => (
                <li key={i} className="flex gap-2 text-[13px] leading-snug">
                  <span className="num mt-px flex size-4.5 shrink-0 items-center justify-center rounded-full bg-muted text-[10.5px] font-semibold">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><div className="label-xs mb-1 text-bull">Advantages</div><List items={lesson.advantages} tone="bull" /></div>
            <div><div className="label-xs mb-1 text-bear">Disadvantages</div><List items={lesson.disadvantages} tone="bear" /></div>
          </div>
          <div>
            <div className="label-xs mb-1">Example</div>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{lesson.example}</p>
          </div>
        </div>
        <div>
          <div className="label-xs mb-1">Live result from the engine</div>
          <p className="mb-2 text-[12.5px] text-muted-foreground">
            Free blocks of 100, 300, 200 and 400 KB (separated by small allocated blocks), then a {EXAMPLE_REQUEST.size} KB request:
          </p>
          {live && result ? (
            <div className="space-y-2">
              <MemoryVisualizer blocks={live.blocks} total={live.totalMemory} highlightId={result.blockId} height="h-10" compact />
              <div className="rounded-md border bg-muted px-3 py-2 text-[13px]">
                {result.success ? (
                  <span><b>{info.name}</b> placed the {EXAMPLE_REQUEST.size} KB request at <b className="num">{result.start}–{result.end} KB</b>
                    {result.split ? " and split the block" : " (exact fit)"} — it examined {result.checked.length} block(s).</span>
                ) : (
                  <span className="text-bear">Allocation failed — {result.message}</span>
                )}
              </div>
            </div>
          ) : <Loading />}
        </div>
      </div>
    </Panel>
  );
}

export function AlgorithmsPage() {
  const [live, setLive] = useState<Partial<Record<AlgorithmType, MemoryState>>>({});
  useEffect(() => {
    let on = true;
    // Run the SAME worked example through the engine once per algorithm.
    Promise.all(ALGORITHMS.map(async (a) => {
      const s = await memoryApi.simulate(EXAMPLE_TOTAL, a, [...EXAMPLE_SETUP, { ...EXAMPLE_REQUEST, type: "alloc" as const }]);
      return [a, s] as const;
    })).then((entries) => { if (on) setLive(Object.fromEntries(entries)); }).catch(() => {});
    return () => { on = false; };
  }, []);

  return (
    <>
      <PageHeader title="The Four Placement Algorithms"
        description="The core of Project #27. Same memory, same 180 KB request — each algorithm makes a different choice. Every placement below is computed by the engine, not hardcoded." />
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {ALGORITHMS.map((a) => (
            <a key={a} href={`#alg-${a}`} className="no-underline"><Tag tone="info" className="h-7 px-3 text-[12.5px]">{ALGORITHM_INFO[a].name}</Tag></a>
          ))}
          <Tag className="h-7 px-3 text-[12.5px]">Buddy System is an advanced extension — see its own page</Tag>
        </div>
        {ALGORITHMS.map((a) => (
          <div key={a} id={`alg-${a}`}><LessonCard algo={a} live={live[a] ?? null} /></div>
        ))}
        <Panel title="Side by side">
          <table className="w-full">
            <thead><tr><Th>Algorithm</Th><Th>Rule</Th><Th right>Placed 180 KB at</Th><Th right>Blocks examined</Th></tr></thead>
            <tbody>
              {ALGORITHMS.map((a) => {
                const r = live[a]?.lastResult;
                return (
                  <tr key={a}>
                    <Td className="font-medium">{ALGORITHM_INFO[a].name}</Td>
                    <Td className="whitespace-normal text-muted-foreground">{ALGORITHM_INFO[a].rule}</Td>
                    <Td right>{r?.success ? fmtKB(r.start ?? 0) : "—"}</Td>
                    <Td right>{r?.checked.length ?? "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}

