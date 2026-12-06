import { ArrowRight, FileText, X } from "lucide-react";
import { DocumentStatusBadge } from "@/components/StatusBadge";
import { BlockButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import type { DocumentRecord } from "@/types/factorygpt";

export function DocumentDetailDialog({
  document,
  onClose,
  onOpenProcessing,
}: {
  document: DocumentRecord | null;
  onClose: () => void;
  onOpenProcessing: (doc: DocumentRecord) => void;
}) {
  if (!document) return null;

  const activeError =
    document.extraction_error ||
    document.cleaning_error ||
    document.chunking_error;

  const rows: { label: string; value: string; mono?: boolean; bold?: boolean }[] = [
    { label: "Document ID", value: document.id, mono: true },
    { label: "Filename", value: document.filename, bold: true },
    { label: "File Type", value: document.file_type },
    {
      label: "File Size",
      value: `${document.file_size_kb} KB (${document.file_size.toLocaleString()} bytes)`,
      mono: true,
    },
    { label: "Upload Date", value: document.upload_date_display },
    {
      label: "Pages Extracted",
      value: document.total_pages > 0 ? String(document.total_pages) : "Not extracted",
      mono: document.total_pages > 0,
    },
    {
      label: "Chunks Generated",
      value: document.total_chunks > 0 ? String(document.total_chunks) : "Not chunked",
      mono: document.total_chunks > 0,
    },
    { label: "Stored Path", value: document.file_path, mono: true },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14181d]/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-detail-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-card shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
              <FileText className="size-4" />
            </span>
            <div>
              <h3
                id="doc-detail-title"
                className="text-sm font-semibold text-foreground"
              >
                Document Details
              </h3>
              <p className="text-xs text-muted-foreground">
                Milestone 1 metadata and ingestion status
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close document details"
            onClick={onClose}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              Current Processing Status
            </span>
            <DocumentStatusBadge status={document.status} />
          </div>

          <dl className="divide-y divide-border/70 rounded-lg border border-border">
            {rows.map((r) => (
              <div
                key={r.label}
                className="grid grid-cols-[140px_1fr] gap-3 px-3.5 py-2.5 text-xs"
              >
                <dt className="font-medium text-muted-foreground">{r.label}</dt>
                <dd
                  className={
                    r.mono
                      ? "break-all font-mono text-foreground"
                      : r.bold
                        ? "wrap-break-word font-bold text-foreground"
                        : "wrap-break-word text-foreground"
                  }
                >
                  {r.value}
                </dd>
              </div>
            ))}
          </dl>

          {activeError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <span className="font-semibold">Processing Error: </span>
              {activeError}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-5 py-3">
          <BlockButton variant="secondary" size="sm" onClick={onClose}>
            Close
          </BlockButton>
          <BlockButton
            variant="primary"
            size="sm"
            onClick={() => {
              onClose();
              onOpenProcessing(document);
            }}
          >
            Open in Document Processing
            <ArrowRight className="size-3.5" />
          </BlockButton>
        </div>
      </div>
    </div>
  );
}
