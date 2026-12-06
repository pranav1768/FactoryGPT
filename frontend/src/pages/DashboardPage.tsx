import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Cpu,
  FileCheck2,
  FileText,
  FolderOpen,
  Layers,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { DocumentDetailDialog } from "@/components/DocumentDetailDialog";
import { DocumentTable } from "@/components/DocumentTable";
import { PipelineStatus, type PipelineStageCardItem } from "@/components/PipelineStatus";
import { StatisticCard } from "@/components/StatisticCard";
import { BlockButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import type { DashboardOverview, DocumentRecord } from "@/types/factorygpt";

export function DashboardPage({
  overview,
  loading,
  error,
  onRefresh,
  onNavigate,
  onOpenProcessing,
}: {
  overview: DashboardOverview | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigate: (page: "documents" | "processing") => void;
  onOpenProcessing: (doc: DocumentRecord) => void;
}) {
  const [detailDoc, setDetailDoc] = useState<DocumentRecord | null>(null);

  const stats = overview?.stats;
  const health = overview?.health;
  const docs = overview?.recent_documents ?? [];
  const hasDocs = (stats?.total_documents ?? 0) > 0;

  const caps = health?.capabilities;
  const totalDocs = stats?.total_documents ?? 0;
  const extDocs = stats?.extracted_documents ?? 0;
  const clnDocs = stats?.cleaned_documents ?? 0;
  const chkDocs = stats?.chunked_documents ?? 0;

  const pipelineStages: PipelineStageCardItem[] = [
    {
      step: "01",
      title: "PDF Upload",
      description:
        "Validate PDF file type/size, store locally, and assign a persistent document ID.",
      badgeState: caps?.pdf_upload.available ? "implemented" : "not_implemented",
      stepperStatus: !caps?.pdf_upload.available
        ? "error"
        : totalDocs > 0
          ? "completed"
          : "active",
      icon: Upload,
      metricText: hasDocs ? `${totalDocs} uploaded` : "0 uploaded",
    },
    {
      step: "02",
      title: "PDF Extraction",
      description:
        "Extract page-indexed text with PyMuPDF while preserving page references and detecting blank pages.",
      badgeState: caps?.pdf_extraction.available
        ? "implemented"
        : "not_implemented",
      stepperStatus: !caps?.pdf_extraction.available
        ? "error"
        : extDocs > 0
          ? "completed"
          : totalDocs > 0
            ? "active"
            : "upcoming",
      icon: FileText,
      metricText: hasDocs
        ? `${extDocs} of ${totalDocs} extracted`
        : "No documents processed",
    },
    {
      step: "03",
      title: "Text Cleaning",
      description:
        "Remove extraction noise, hyphenated line breaks, and normalize whitespace per page.",
      badgeState: caps?.text_cleaning.available
        ? "implemented"
        : "not_implemented",
      stepperStatus: !caps?.text_cleaning.available
        ? "error"
        : clnDocs > 0
          ? "completed"
          : extDocs > 0
            ? "active"
            : "upcoming",
      icon: Sparkles,
      metricText: hasDocs
        ? `${clnDocs} of ${totalDocs} cleaned`
        : "No documents processed",
    },
    {
      step: "04",
      title: "Text Chunking",
      description:
        "Segment cleaned pages into overlapping chunks with stable chunk IDs and metadata.",
      badgeState: caps?.text_chunking.available
        ? "implemented"
        : "not_implemented",
      stepperStatus: !caps?.text_chunking.available
        ? "error"
        : chkDocs > 0
          ? "completed"
          : clnDocs > 0
            ? "active"
            : "upcoming",
      icon: Scissors,
      metricText: hasDocs
        ? `${chkDocs} of ${totalDocs} chunked`
        : "No documents processed",
    },
  ];

  return (
    <div className="space-y-6">
      {/* A. Application Header */}
      <section className="relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-xs">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.75 bg-linear-to-r from-[#0d5c6d] via-[#14869c] to-[#f59e0b]"
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bae0e8] bg-[#edf6f8] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0d5c6d]">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Local-First &middot; Offline RAG Foundation
              </span>
              <span
                className={
                  health?.status === "ok"
                    ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-800"
                    : "inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11.5px] font-medium text-amber-800"
                }
              >
                {health
                  ? health.status === "ok"
                    ? "Ingestion Backend Connected"
                    : "Backend Degraded"
                  : loading
                    ? "Connecting..."
                    : "Backend Disconnected"}
              </span>
            </div>

            <h1 className="text-[22px] font-bold tracking-tight text-foreground">
              FactoryGPT — Industrial Knowledge Assistant
            </h1>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              Offline, document-grounded knowledge retrieval assistant for
              factory manuals, Standard Operating Procedures (SOPs), maintenance
              logs, and troubleshooting guides. Milestone 1 implements and
              validates the foundational PDF ingestion, text cleaning, and
              metadata-preserving chunking pipeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <BlockButton
              variant="secondary"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshCw
                className={loading ? "size-3.5 animate-spin" : "size-3.5"}
              />
              Refresh
            </BlockButton>
            <BlockButton
              variant="primary"
              size="sm"
              onClick={() => onNavigate("documents")}
            >
              <FolderOpen className="size-3.5" />
              Manage Documents
            </BlockButton>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <div>
            <span className="font-semibold">Backend Error: </span>
            {error}
          </div>
        </div>
      )}

      {/* B. Statistics Cards */}
      <section aria-label="Processing Statistics">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[12px] font-semibold tracking-wider text-muted-foreground uppercase">
            Ingestion Statistics
          </h2>
          {!hasDocs && !loading && (
            <span className="text-xs text-muted-foreground">
              No documents uploaded yet
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 @xl/main:grid-cols-2 @4xl/main:grid-cols-4">
          <StatisticCard
            label="Total Uploaded Documents"
            value={hasDocs ? stats?.total_documents : null}
            emptyLabel="0"
            sublabel={
              hasDocs
                ? `${stats?.failed_documents ?? 0} failed`
                : "Upload a PDF to begin"
            }
            icon={FileText}
            accent="teal"
          />
          <StatisticCard
            label="Extracted Documents"
            value={hasDocs ? stats?.extracted_documents : null}
            emptyLabel="0"
            sublabel={
              hasDocs
                ? `${stats?.cleaned_documents ?? 0} cleaned · ${stats?.chunked_documents ?? 0} chunked`
                : "Awaiting PDF extraction"
            }
            icon={FileCheck2}
            accent="green"
          />
          <StatisticCard
            label="Total Pages Extracted"
            value={hasDocs && (stats?.total_pages ?? 0) > 0 ? stats?.total_pages : null}
            emptyLabel={hasDocs ? "0" : "—"}
            sublabel="Across extracted PDFs"
            icon={FolderOpen}
            accent="steel"
          />
          <StatisticCard
            label="Total Chunks Generated"
            value={hasDocs && (stats?.total_chunks ?? 0) > 0 ? stats?.total_chunks : null}
            emptyLabel={hasDocs ? "0" : "—"}
            sublabel="Persisted with page metadata"
            icon={Layers}
            accent="amber"
          />
        </div>
      </section>

      {/* C. Document Processing Pipeline */}
      <PipelineStatus
        title="Milestone 1 — Document Ingestion & Processing Pipeline"
        subtitle="Backend capability readiness and aggregate document progress across the active ingestion stages."
        stages={pipelineStages}
      />

      {/* D. Recent Activity */}
      <DocumentTable
        title="Recent Document Activity"
        documents={docs}
        showFilters={false}
        pageSize={8}
        onSelectDetails={(doc) => setDetailDoc(doc)}
        onSelectProcess={onOpenProcessing}
        emptyTitle="No recent document activity"
        emptyDescription="Navigate to Document Management to upload an industrial PDF manual or SOP."
      />

      {/* E. Quick Actions */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-xs">
        <div>
          <h2 className="text-[13.5px] font-semibold text-foreground">
            Quick Navigation
          </h2>
          <p className="text-xs text-muted-foreground">
            Upload industrial PDFs or inspect stage-by-stage extraction, cleaning,
            and chunking outputs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <BlockButton
            variant="primary"
            onClick={() => onNavigate("documents")}
          >
            <FolderOpen className="size-4" />
            Upload &amp; Manage Documents
            <ArrowRight className="size-4" />
          </BlockButton>
          <BlockButton
            variant="secondary"
            onClick={() => onNavigate("processing")}
          >
            <Cpu className="size-4" />
            Open Document Processing
          </BlockButton>
        </div>
      </section>

      <DocumentDetailDialog
        document={detailDoc}
        onClose={() => setDetailDoc(null)}
        onOpenProcessing={onOpenProcessing}
      />
    </div>
  );
}
