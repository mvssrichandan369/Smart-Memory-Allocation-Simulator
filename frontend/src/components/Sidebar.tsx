import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link } from "@/components/Link";
import { NAV_GROUPS, NAV, isActive } from "./nav";

export function Wordmark({ compact }: { compact?: boolean }) {
  if (compact) return <span className="font-display text-[18px] font-extrabold tracking-tight text-primary">M</span>;
  return (
    <span className="inline-flex flex-col leading-none">
      <span className="font-display text-[17px] font-extrabold tracking-[-0.03em] text-foreground">MEMSIM</span>
      <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-primary">Allocation Lab</span>
    </span>
  );
}

/** Desktop sidebar, fixed to the viewport so it stays visible while the page scrolls. */
export function Sidebar({ path, collapsed, onToggle }: { path: string; collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={cn("fixed inset-y-0 left-0 z-30 hidden h-screen shrink-0 flex-col border-r bg-sidebar transition-[width] duration-200 md:flex", collapsed ? "w-[68px]" : "w-[240px]")}>
      <div className={cn("flex h-16 items-center border-b", collapsed ? "justify-center" : "px-5")}>
        <Link to="/" aria-label="Home"><Wordmark compact={collapsed} /></Link>
      </div>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((g) => (
          <div key={g.title} className="mb-4">
            {!collapsed && <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">{g.title}</div>}
            <ul className="space-y-0.5">
              {g.items.map((n) => {
                const active = isActive(path, n.to);
                return (
                  <li key={n.to}>
                    <Link to={n.to} title={n.label} aria-current={active ? "page" : undefined}
                      className={cn("relative flex h-9 items-center gap-3 rounded-md text-[13.5px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        collapsed ? "justify-center" : "px-3", active && "bg-sidebar-accent text-foreground")}>
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-primary" />}
                      <n.icon className={cn("size-4 shrink-0", active && "text-primary")} />
                      {!collapsed && <span className="truncate">{n.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <Button variant="ghost" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={cn("h-11 rounded-none border-t text-[13px] text-muted-foreground", collapsed ? "justify-center" : "justify-start px-5")}>
        {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Collapse</>}
      </Button>
    </aside>
  );
}

/** Horizontal scrolling nav for small screens. */
export function MobileNav({ path }: { path: string }) {
  return (
    <nav aria-label="Main navigation" className="flex gap-1 overflow-x-auto border-b px-3 py-2 md:hidden">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", isActive(path, n.to) && "bg-accent text-foreground")}>
          <n.icon className="size-3.5" />{n.label}
        </Link>
      ))}
    </nav>
  );
}
