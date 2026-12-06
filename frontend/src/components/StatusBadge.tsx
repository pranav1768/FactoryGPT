import { AlertCircle, CheckCircle2, Clock, FileUp, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentStatus } from "@/types/factorygpt";

const DOC_STATUS_MAP: Record<
  DocumentStatus,
  { label: string; classes: string; icon: typeof CheckCircle2 }
> = {
  uploaded: {
    label: "Uploaded",
    classes: "border-[#bae0e8] bg-[#edf6f8] text-[#0d5c6d]",
    icon: FileUp,
  },
  extracted: {
    label: "Extracted",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },
  cleaned: {
    label: "Cleaned",
    classes: "border-emerald-300 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
  },
  chunked: {
    label: "Chunked",
    classes: "border-green-300 bg-green-50 text-green-900",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    classes: "border-red-200 bg-red-50 text-red-700",
    icon: XCircle,
  },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const cfg = DOC_STATUS_MAP[status] ?? {
    label: status,
    classes: "border-border bg-muted text-muted-foreground",
    icon: Clock,
  };
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap",
        cfg.classes,
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export type StageBadgeState =
  | "implemented"
  | "complete"
  | "running"
  | "failed"
  | "not_run"
  | "not_implemented";

const STAGE_MAP: Record<
  StageBadgeState,
  { label: string; classes: string; icon: typeof CheckCircle2; spin?: boolean }
> = {
  implemented: {
    label: "Implemented & Ready",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-800",
    icon: CheckCircle2,
  },
  complete: {
    label: "Completed",
    classes: "border-green-300 bg-green-50 text-green-900",
    icon: CheckCircle2,
  },
  running: {
    label: "Running",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    icon: Loader2,
    spin: true,
  },
  failed: {
    label: "Failed",
    classes: "border-red-200 bg-red-50 text-red-700",
    icon: XCircle,
  },
  not_run: {
    label: "Not Run",
    classes: "border-border bg-muted text-muted-foreground",
    icon: Clock,
  },
  not_implemented: {
    label: "Unavailable",
    classes: "border-amber-200 bg-amber-50 text-amber-800",
    icon: AlertCircle,
  },
};

export function StageStatusBadge({ state }: { state: StageBadgeState }) {
  const cfg = STAGE_MAP[state];
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap",
        cfg.classes,
      )}
    >
      <Icon
        className={cn("size-3 shrink-0", cfg.spin && "animate-spin")}
        aria-hidden="true"
      />
      {cfg.label}
    </span>
  );
}
