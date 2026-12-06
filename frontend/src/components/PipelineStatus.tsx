import { useState } from "react";
import { Cpu, FileText, Scissors, Sparkles, Upload, type LucideIcon } from "lucide-react";
import { StageStatusBadge, type StageBadgeState } from "@/components/StatusBadge";
import {
  PipelineStepper,
  type PipelineStepNode,
  type StepperNodeStatus,
} from "@/components/ui/stepper-03";
import { cn } from "@/lib/utils";

export interface PipelineStageCardItem {
  step: string;
  title: string;
  description: string;
  badgeState: StageBadgeState;
  stepperStatus: StepperNodeStatus;
  icon?: LucideIcon;
  metricText?: string;
}

const DEFAULT_ICONS: Record<string, LucideIcon> = {
  "01": Upload,
  "02": FileText,
  "03": Sparkles,
  "04": Scissors,
};

export function PipelineStatus({
  title,
  subtitle,
  stages,
}: {
  title: string;
  subtitle?: string;
  stages: PipelineStageCardItem[];
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | undefined>(undefined);

  const stepperNodes: PipelineStepNode[] = stages.map((stage) => ({
    id: stage.step,
    title: stage.title,
    subtitle: `Stage ${stage.step}`,
    icon: stage.icon ?? DEFAULT_ICONS[stage.step] ?? Cpu,
    status: stage.stepperStatus,
  }));

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs @3xl/main:p-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[14.5px] font-semibold text-foreground">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* 21st.dev Animated Progress Stepper [id: 28558] */}
      <div className="mb-6 rounded-xl border border-border/80 bg-muted/25 px-3 py-5 @3xl/main:px-6">
        <PipelineStepper
          steps={stepperNodes}
          selectedIndex={selectedIdx}
          onSelectStep={(idx) =>
            setSelectedIdx((prev) => (prev === idx ? undefined : idx))
          }
        />
      </div>

      {/* Full stage information cards preserved below the stepper */}
      <div className="grid grid-cols-1 gap-3 @xl/main:grid-cols-2 @4xl/main:grid-cols-4">
        {stages.map((stage, idx) => {
          const isSelected = selectedIdx === idx;
          const borderMod =
            stage.badgeState === "complete" || stage.badgeState === "implemented"
              ? "border-emerald-200/90 bg-emerald-50/30"
              : stage.badgeState === "failed"
                ? "border-red-200 bg-red-50/40"
                : stage.badgeState === "running"
                  ? "border-amber-200 bg-amber-50/40"
                  : stage.badgeState === "not_implemented"
                    ? "border-amber-200 bg-amber-50/30"
                    : "border-border bg-background";

          return (
            <button
              key={stage.step}
              type="button"
              onClick={() =>
                setSelectedIdx((prev) => (prev === idx ? undefined : idx))
              }
              className={cn(
                "flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all",
                borderMod,
                isSelected &&
                  "ring-2 ring-primary/35 shadow-sm border-primary/40",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-muted-foreground uppercase">
                    Stage {stage.step}
                  </span>
                  <StageStatusBadge state={stage.badgeState} />
                </div>
                <h3 className="mt-2.5 text-[13.5px] font-semibold text-foreground">
                  {stage.title}
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                  {stage.description}
                </p>
              </div>
              {stage.metricText && (
                <p className="mt-3 border-t border-border/70 pt-2 font-mono text-[11.5px] text-muted-foreground">
                  {stage.metricText}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
