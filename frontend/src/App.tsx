/**
 * App.tsx — page layout (fixed sidebar + navbar) and page selection by URL hash (#/simulator ...).
 */
import { useEffect, useState, type JSX } from "react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { MobileNav, Sidebar } from "@/components/Sidebar";
import { Navbar } from "@/components/Navbar";
import { usePath } from "@/components/Link";
import { NAV } from "@/components/nav";
import { ThemeProvider } from "@/components/theme";
import { MemoryProvider, useMemory } from "@/hooks/useMemory";
import { cn } from "@/lib/utils";
import { DashboardPage } from "@/pages/Dashboard";
import { SimulatorPage } from "@/pages/Simulator";
import { ProcessManagerPage } from "@/pages/ProcessManager";
import { MemoryVisualizationPage } from "@/pages/MemoryVisualization";
import { ComparisonPage } from "@/pages/Comparison";
import { AnalyticsPage } from "@/pages/Analytics";
import { HistoryPage } from "@/pages/History";
import { BuddyPage } from "@/pages/Buddy";
import { PresentPage } from "@/pages/Present";
import { AlgorithmsPage } from "@/pages/Algorithms";
import { LearnPage } from "@/pages/Learn";
import { TestResultsPage } from "@/pages/TestResults";
import { AboutPage } from "@/pages/About";

const PAGES: Record<string, () => JSX.Element> = {
  "/": DashboardPage,
  "/simulator": SimulatorPage,
  "/algorithms": AlgorithmsPage,
  "/learn": LearnPage,
  "/tests": TestResultsPage,
  "/processes": ProcessManagerPage,
  "/visualization": MemoryVisualizationPage,
  "/comparison": ComparisonPage,
  "/analytics": AnalyticsPage,
  "/history": HistoryPage,
  "/buddy": BuddyPage,
  "/present": PresentPage,
  "/about": AboutPage,
};

/** Shown when the C++ server cannot be reached. */
function EngineOffline() {
  const { error, retry } = useMemory();
  return (
    <div className="mx-auto mt-16 max-w-lg rounded-lg border border-bear/30 bg-bear-muted p-6 text-center">
      <h2 className="text-[16px] font-semibold text-bear">C++ engine not reachable</h2>
      <p className="mt-2 text-[13px] text-muted-foreground">{error}</p>
      <p className="mt-2 text-[13px] text-muted-foreground">Start it with <code className="rounded bg-muted px-1">./build/memory_server</code> inside the backend folder.</p>
      <Button className="mt-4" onClick={retry}>Retry connection</Button>
    </div>
  );
}

function Shell() {
  const path = usePath();
  const { error } = useMemory();
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => setCollapsed(localStorage.getItem("mas-sidebar") === "1"), []);
  useEffect(() => {
    const label = NAV.find((n) => n.to === path)?.label ?? "Overview";
    document.title = `${label} · Smart Memory Allocation Simulator`;
  }, [path]);
  const toggle = () => setCollapsed((c) => { localStorage.setItem("mas-sidebar", c ? "0" : "1"); return !c; });
  const Page = PAGES[path] ?? DashboardPage;

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar path={path} collapsed={collapsed} onToggle={toggle} />
      <div className={cn("flex min-w-0 flex-1 flex-col transition-[padding] duration-200", collapsed ? "md:pl-[68px]" : "md:pl-[240px]")}>
        <Navbar />
        <MobileNav path={path} />
        <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 pb-12 pt-5 leading-[1.45] sm:px-6">
          {error && path !== "/about" ? <EngineOffline /> : <Page />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MemoryProvider>
        <Shell />
        <Toaster position="bottom-right" />
      </MemoryProvider>
    </ThemeProvider>
  );
}
