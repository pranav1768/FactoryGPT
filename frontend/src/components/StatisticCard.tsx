import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Metric Card styled consistently with 21st.dev Dashboard Shell [id: 43212]
 * KpiCard layout — wired exclusively to real Milestone 1 SQLite aggregates.
 */
export interface StatisticCardProps {
  label: string;
  value: number | null | undefined;
  emptyLabel?: string;
  sublabel: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  accent?: "teal" | "green" | "steel" | "amber";
}

const ICON_BG: Record<NonNullable<StatisticCardProps["accent"]>, string> = {
  teal: "bg-[#edf6f8] text-[#0d5c6d] border-[#c4e2e9]",
  green: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  steel: "bg-[#ebeeef] text-[#333c47] border-[#d3d9de]",
  amber: "bg-amber-50 text-amber-700 border-amber-200/80",
};

export function StatisticCard({
  label,
  value,
  emptyLabel = "—",
  sublabel,
  icon: Icon,
  accent = "teal",
}: StatisticCardProps) {
  const hasNumeric = typeof value === "number" && !Number.isNaN(value);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </span>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
            ICON_BG[accent],
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3">
        <div className="font-sans text-[28px] leading-none font-semibold tracking-tight tabular-nums text-foreground">
          {hasNumeric ? value.toLocaleString() : emptyLabel}
        </div>
        <p className="mt-2 text-[12px] text-muted-foreground">{sublabel}</p>
      </div>
    </article>
  );
}
