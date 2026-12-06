import { useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { DocumentDetailDialog } from "@/components/DocumentDetailDialog";
import { DocumentTable } from "@/components/DocumentTable";
import { UploadComponent } from "@/components/UploadComponent";
import { BlockButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import type { DocumentRecord } from "@/types/factorygpt";

export function DocumentsPage({
  documents,
  maxSizeMB,
  loading,
  error,
  searchQuery,
  onRefresh,
  onDocumentUploaded,
  onOpenProcessing,
}: {
  documents: DocumentRecord[];
  maxSizeMB: number;
  loading: boolean;
  error: string | null;
  searchQuery: string;
  onRefresh: () => void;
  onDocumentUploaded: (doc: DocumentRecord) => void;
  onOpenProcessing: (doc: DocumentRecord) => void;
}) {
  const [detailDoc, setDetailDoc] = useState<DocumentRecord | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-foreground">
            Document Management
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Upload industrial PDF manuals, SOPs, and troubleshooting guides, and
            track their Milestone 1 ingestion status.
          </p>
        </div>

        <BlockButton
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw className={loading ? "size-3.5 animate-spin" : "size-3.5"} />
          Refresh Library
        </BlockButton>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* A. Upload Interface (powered by 21st.dev FileDropzone) */}
      <UploadComponent
        maxSizeMB={maxSizeMB}
        onUploaded={onDocumentUploaded}
        onOpenProcessing={onOpenProcessing}
      />

      {/* B & C. Document Listing and Supported Actions */}
      <DocumentTable
        title="Uploaded Industrial Documents"
        documents={documents}
        externalSearch={searchQuery}
        showFilters={true}
        pageSize={10}
        onSelectDetails={(doc) => setDetailDoc(doc)}
        onSelectProcess={onOpenProcessing}
      />

      <DocumentDetailDialog
        document={detailDoc}
        onClose={() => setDetailDoc(null)}
        onOpenProcessing={onOpenProcessing}
      />
    </div>
  );
}
