import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "bull" | "bear" | "warn" | "info" | "muted";
const toneCls: Record<Tone, string> = {
  bull: "text-bull bg-bull-muted border-bull/30",
  bear: "text-bear bg-bear-muted border-bear/30",
  warn: "text-warn bg-warn-muted border-warn/30",
  info: "text-info bg-info-muted border-info/30",
  muted: "text-muted-foreground bg-muted border-border",
};

export function Tag({ tone = "muted", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-full border px-2 text-[12px] font-medium", toneCls[tone], className)}>{children}</span>;
}

export function Panel({ title, hint, actions, children, className, bodyClass }: { title?: string; hint?: string; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("min-w-0 overflow-hidden rounded-lg border bg-panel", className)}>
      {(title || actions) && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="truncate font-display text-[15px] font-semibold">{title}</h2>}
            {hint && <p className="label-xs mt-0.5 leading-snug">{hint}</p>}
          </div>
          {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("panel-body", bodyClass)}>{children}</div>
    </section>
  );
}

export function Th({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) {
  return <th className={cn("border-b px-4 text-[12.5px] font-medium text-muted-foreground whitespace-nowrap", right ? "text-right" : "text-left", className)}>{children}</th>;
}
export function Td({ children, right, className, colSpan }: { children?: ReactNode; right?: boolean; className?: string; colSpan?: number }) {
  return <td colSpan={colSpan} className={cn("border-b px-4 text-[13.5px] whitespace-nowrap", right && "num text-right", className)}>{children}</td>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-12 text-center text-sm text-muted-foreground">{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return (
    <label className="block min-w-0">
      <span className="label-xs mb-1 block">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13.5px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Loading() {
  return <div className="py-24 text-center text-sm text-muted-foreground">Initializing memory…</div>;
}
