import { Area, AreaChart, ComposedChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import type { UsageSample } from "@/types/memory";

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, fontSize: 12, color: "var(--foreground)" }, cursor: { fill: "var(--muted)" } };
const Frame = ({ children, h = 240 }: { children: ReactNode; h?: number | undefined }) => (
  <div className="p-3" style={{ height: h }}><ResponsiveContainer width="100%" height="100%">{children as never}</ResponsiveContainer></div>
);

/** Utilization & external fragmentation after each operation. */
export function UtilizationChart({ samples, h }: { samples: UsageSample[]; h?: number }) {
  return (
    <Frame h={h}>
      <ComposedChart data={samples} margin={{ left: -16, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} domain={[0, 100]} unit="%" />
        <Tooltip {...tip} formatter={(v: number) => `${v.toFixed(1)}%`} />
        <Area type="monotone" dataKey="utilization" name="Utilization" stroke="var(--chart-1)" fill="url(#ug)" strokeWidth={2} />
        <Line type="monotone" dataKey="fragmentation" name="Ext. fragmentation" stroke="var(--chart-3)" strokeWidth={2} dot={false} />
      </ComposedChart>
    </Frame>
  );
}

export function FreeMemoryChart({ samples }: { samples: UsageSample[] }) {
  return (
    <Frame>
      <LineChart data={samples} margin={{ left: -8, right: 8, top: 8 }}>
        <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} unit=" KB" width={70} />
        <Tooltip {...tip} formatter={(v: number) => `${v} KB`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Line type="stepAfter" dataKey="free" name="Total free" stroke="var(--chart-2)" strokeWidth={2} dot={false} />
        <Line type="stepAfter" dataKey="largestFree" name="Largest free block" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
      </LineChart>
    </Frame>
  );
}

export function FragmentationChart({ samples }: { samples: UsageSample[] }) {
  return (
    <Frame>
      <AreaChart data={samples} margin={{ left: -16, right: 8, top: 8 }}>
        <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} domain={[0, 100]} unit="%" />
        <Tooltip {...tip} formatter={(v: number) => `${v.toFixed(1)}%`} />
        <Area type="stepAfter" dataKey="fragmentation" name="External fragmentation" stroke="var(--chart-3)" fill="var(--warn-muted)" strokeWidth={2} />
      </AreaChart>
    </Frame>
  );
}

export function DistributionPie({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <Frame h={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={1} stroke="var(--panel)">
          {data.map((d) => <Cell key={d.name} fill={d.color} />)}
        </Pie>
        <Tooltip {...tip} formatter={(v: number) => `${v} KB`} />
      </PieChart>
    </Frame>
  );
}

/** Generic grouped bar chart, used for algorithm comparison. */
export function ComparisonChart({ data, bars, unit, h }: { data: Record<string, string | number>[]; bars: { key: string; name: string; color: string }[]; unit?: string; h?: number }) {
  return (
    <Frame h={h ?? 260}>
      <BarChart data={data} margin={{ left: -8, right: 8, top: 8 }}>
        <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
        <XAxis dataKey="name" {...axis} />
        <YAxis {...axis} unit={unit ?? ""} width={60} />
        <Tooltip {...tip} formatter={(v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)}${unit ?? ""}`} />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[3, 3, 0, 0]} maxBarSize={36} />)}
      </BarChart>
    </Frame>
  );
}
