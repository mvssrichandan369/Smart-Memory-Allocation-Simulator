import { Activity, BarChart3, Binary, Boxes, Cpu, GitCompare, GraduationCap, History, Info, LayoutDashboard, ListChecks, Presentation, Puzzle } from "lucide-react";

// Sidebar items, grouped. `to` is the page path.
export interface NavItem { to: string; label: string; icon: typeof Cpu }
export interface NavGroup { title: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Core — Project #27",
    items: [
      { to: "/", label: "Overview", icon: LayoutDashboard },
      { to: "/simulator", label: "Memory Simulator", icon: Cpu },
      { to: "/algorithms", label: "The Four Algorithms", icon: Puzzle },
      { to: "/learn", label: "Learn Memory Allocation", icon: GraduationCap },
      { to: "/comparison", label: "Algorithm Comparison", icon: GitCompare },
      { to: "/tests", label: "Test Results", icon: ListChecks },
      { to: "/visualization", label: "Memory Visualization", icon: BarChart3 },
      { to: "/processes", label: "Process Manager", icon: Boxes },
      { to: "/history", label: "Allocation History", icon: History },
      { to: "/present", label: "Presentation Mode", icon: Presentation },
    ],
  },
  {
    title: "Advanced extensions",
    items: [
      { to: "/buddy", label: "Buddy System", icon: Binary },
      { to: "/analytics", label: "Performance Analytics", icon: Activity },
    ],
  },
  {
    title: "Project",
    items: [{ to: "/about", label: "About Project", icon: Info }],
  },
];

export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export const isActive = (path: string, to: string) => (to === "/" ? path === "/" : path.startsWith(to));
