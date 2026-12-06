import { Cpu, FileText, LayoutDashboard } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { cn } from "@/lib/utils";
import type { SystemHealth } from "@/types/factorygpt";

export type MilestonePageId = "dashboard" | "documents" | "processing";

export interface MilestoneNavItem {
  id: MilestonePageId;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const MILESTONE_1_ITEMS: MilestoneNavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "documents", label: "Document Management", icon: FileText },
  { id: "processing", label: "Document Processing", icon: Cpu },
];

function StatusDotLine({
  label,
  ok,
  note,
}: {
  label: string;
  ok: boolean;
  note: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1 text-[11.5px]">
      <div className="flex min-w-0 items-center gap-2 text-[#d5dbe2]">
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            ok ? "bg-teal-400" : "bg-amber-400",
          )}
        />
        <span className="truncate">{label}</span>
      </div>
      <span className="shrink-0 font-mono text-[10.5px] text-[#8b949e]">
        {note}
      </span>
    </div>
  );
}

export function SidebarSystemFooter({
  health,
  healthError,
}: {
  health: SystemHealth | null;
  healthError: string | null;
}) {
  if (healthError) {
    return (
      <div className="rounded-lg border border-red-900/60 bg-red-950/50 p-2.5 text-[11px] text-red-200">
        Backend API unreachable
      </div>
    );
  }

  if (!health) {
    return (
      <div className="rounded-lg border border-[#252c35] bg-[#1a1f26] p-2.5 text-[11px] text-[#8b949e]">
        Checking backend status...
      </div>
    );
  }

  const caps = health.capabilities;

  return (
    <div className="rounded-lg border border-[#252c35] bg-[#1a1f26] p-2.5">
      <div className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#8b949e] uppercase">
        System Readiness
      </div>
      <StatusDotLine
        label="SQLite"
        ok={caps.sqlite.available}
        note={caps.sqlite.status}
      />
      <StatusDotLine
        label="PyMuPDF"
        ok={caps.pdf_extraction.available}
        note={caps.pdf_extraction.available ? "ready" : "missing"}
      />
      <StatusDotLine
        label="Cleaner / Chunker"
        ok={caps.text_cleaning.available && caps.text_chunking.available}
        note="ready"
      />
      <StatusDotLine
        label="Ollama"
        ok={caps.ollama.available}
        note={caps.ollama.status}
      />
    </div>
  );
}
