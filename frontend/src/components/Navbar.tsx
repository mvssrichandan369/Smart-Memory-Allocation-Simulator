import { Moon, Redo2, RotateCcw, Sun, Undo2 } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useMemory } from "@/hooks/useMemory";
import { memoryApi } from "@/services/memoryApi";
import { ALGORITHM_INFO } from "@/types/memory";
import { fmtKB } from "@/utils/format";
import { Tag } from "@/components/Primitives";
import { useTheme } from "@/components/theme";

/** Top bar: project name, memory configuration, status, undo/redo, theme and reset. */
export function Navbar() {
  const { state, stats, reset, error, undo, redo, canUndo, canRedo } = useMemory();
  const { theme, setTheme } = useTheme();
  const last = state?.lastResult;

  // Keyboard shortcuts: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z or Ctrl+Y = redo (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select") || !(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const engineTag = memoryApi.mode === "demo"
    ? <Tag tone="warn">Demo engine (TS)</Tag>
    : <Tag tone={error ? "bear" : state ? "bull" : "muted"}>{error ? "C++ engine offline" : state ? "C++ engine connected" : "Connecting…"}</Tag>;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur sm:gap-3 sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="truncate font-display text-[14.5px] font-semibold">Smart Memory Allocation Simulator</div>
        <div className="hidden truncate text-[12px] text-muted-foreground sm:block">Understand, simulate and compare memory allocation algorithms</div>
      </div>
      <div className="hidden items-center gap-2 lg:flex">
        {state && <Tag tone="info">{fmtKB(state.totalMemory)} · {ALGORITHM_INFO[state.algorithm].name}</Tag>}
        {stats && <Tag tone={last ? (last.success ? "bull" : "bear") : "muted"}>{last ? (last.success ? "Last op: allocated" : "Last op: failed") : `Running · ${stats.activeProcesses} active`}</Tag>}
        {engineTag}
      </div>
      <Button variant="ghost" size="icon" onClick={() => undo()} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)"><Undo2 className="size-4" /></Button>
      <Button variant="ghost" size="icon" onClick={() => redo()} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Redo2 className="size-4" /></Button>
      <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
        {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </Button>
      <Button variant="outline" size="sm" onClick={() => reset()} disabled={!state}><RotateCcw className="size-3.5" /> Reset</Button>
    </header>
  );
}
