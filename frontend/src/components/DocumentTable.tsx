import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Search,
} from "lucide-react";
import { DocumentStatusBadge } from "@/components/StatusBadge";
import { BlockButton, IconButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import { cn } from "@/lib/utils";
import type { DocumentRecord, DocumentStatus } from "@/types/factorygpt";

type SortKey = "filename" | "file_size" | "upload_date" | "total_pages" | "total_chunks";

const STATUS_FILTERS: (DocumentStatus | "all")[] = [
  "all",
  "uploaded",
  "extracted",
  "cleaned",
  "chunked",
  "failed",
];

const FILTER_LABELS: Record<DocumentStatus | "all", string> = {
  all: "All",
  uploaded: "Uploaded",
  extracted: "Extracted",
  cleaned: "Cleaned",
  chunked: "Chunked",
  failed: "Failed",
};

/**
 * Document data table adapted from 21st.dev Dashboard Shell [id: 43212] OrdersTable.
 * Supports search by filename/ID, status filter pills, sortable columns, and pagination.
 */
export function DocumentTable({
  documents,
  title = "Document Library",
  onSelectProcess,
  onSelectDetails,
  showFilters = true,
  pageSize = 8,
  externalSearch,
  emptyTitle = "No documents uploaded yet",
  emptyDescription = "Upload an industrial PDF document to start the Milestone 1 ingestion pipeline.",
}: {
  documents: DocumentRecord[];
  title?: string;
  onSelectProcess: (doc: DocumentRecord) => void;
  onSelectDetails?: (doc: DocumentRecord) => void;
  showFilters?: boolean;
  pageSize?: number;
  externalSearch?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [localQuery, setLocalQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "upload_date",
    dir: "desc",
  });
  const [page, setPage] = useState(0);

  const query = externalSearch !== undefined ? externalSearch : localQuery;

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: documents.length };
    for (const d of documents) {
      map[d.status] = (map[d.status] ?? 0) + 1;
    }
    return map;
  }, [documents]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = documents.filter(
      (d) =>
        (statusFilter === "all" || d.status === statusFilter) &&
        (!q ||
          d.filename.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q)),
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [documents, query, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, totalPages - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (key: SortKey) => {
    setPage(0);
    setSort((prev) => ({
      key,
      dir: prev.key === key && prev.dir === "desc" ? "asc" : "desc",
    }));
  };

  const renderSortHeader = (key: SortKey, label: string, alignRight = false) => {
    const isSorted = sort.key === key;
    const Icon = !isSorted
      ? ArrowUpDown
      : sort.dir === "asc"
        ? ArrowUp
        : ArrowDown;
    return (
      <th
        scope="col"
        aria-sort={
          isSorted ? (sort.dir === "asc" ? "ascending" : "descending") : "none"
        }
        className={cn(
          "px-3.5 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase",
          alignRight && "text-right",
        )}
      >
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1 rounded hover:text-foreground",
            alignRight && "flex-row-reverse",
            isSorted && "text-foreground",
          )}
        >
          {label}
          <Icon className={cn("size-3", !isSorted && "opacity-45")} />
        </button>
      </th>
    );
  };

  if (documents.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
          <FileText className="size-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-foreground">{emptyTitle}</h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
          {emptyDescription}
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[14px] font-semibold text-foreground">{title}</h2>
          <span className="font-mono text-[12px] text-muted-foreground">
            {rows.length}
          </span>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2">
            {externalSearch === undefined && (
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
                <input
                  type="search"
                  value={localQuery}
                  onChange={(e) => {
                    setLocalQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Filter by filename or ID..."
                  className="h-8 w-52 rounded-lg border border-border bg-background pr-3 pl-8 text-xs text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20"
                />
              </label>
            )}

            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Filter documents by processing status"
            >
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={statusFilter === s}
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(0);
                  }}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors",
                    statusFilter === s
                      ? "border-primary/30 bg-secondary text-secondary-foreground"
                      : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {FILTER_LABELS[s]}
                  <span className="font-mono text-[10.5px] opacity-75">
                    {counts[s] ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              {renderSortHeader("filename", "Document Name")}
              <th
                scope="col"
                className="px-3.5 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
              >
                Type
              </th>
              {renderSortHeader("file_size", "Size")}
              {renderSortHeader("upload_date", "Upload Date")}
              {renderSortHeader("total_pages", "Pages", true)}
              {renderSortHeader("total_chunks", "Chunks", true)}
              <th
                scope="col"
                className="px-3.5 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-3.5 py-2.5 text-right text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((doc) => {
              const err =
                doc.extraction_error || doc.cleaning_error || doc.chunking_error;
              return (
                <tr
                  key={doc.id}
                  className="border-b border-border/70 transition-colors last:border-b-0 hover:bg-muted/30"
                >
                  <td className="px-3.5 py-3">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-primary">
                        <FileText className="size-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="max-w-70 truncate font-bold text-foreground">
                          {doc.filename}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          ID: {doc.id.slice(0, 8)}...
                        </div>
                        {doc.status === "failed" && err && (
                          <div className="mt-1 max-w-80 truncate text-[11px] text-red-700">
                            {err}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 font-mono text-xs text-muted-foreground">
                    {doc.file_type}
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">
                    {doc.file_size_mb >= 1
                      ? `${doc.file_size_mb.toFixed(2)} MB`
                      : `${doc.file_size_kb} KB`}
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap text-xs text-muted-foreground">
                    {doc.upload_date_display}
                  </td>
                  <td className="px-3.5 py-3 text-right font-mono text-xs tabular-nums text-foreground">
                    {doc.total_pages > 0 ? doc.total_pages.toLocaleString() : "—"}
                  </td>
                  <td className="px-3.5 py-3 text-right font-mono text-xs tabular-nums text-foreground">
                    {doc.total_chunks > 0 ? doc.total_chunks.toLocaleString() : "—"}
                  </td>
                  <td className="px-3.5 py-3">
                    <DocumentStatusBadge status={doc.status} />
                  </td>
                  <td className="px-3.5 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {onSelectDetails && (
                        <BlockButton
                          variant="secondary"
                          size="sm"
                          onClick={() => onSelectDetails(doc)}
                        >
                          <Eye className="size-3.5" />
                          Details
                        </BlockButton>
                      )}
                      <BlockButton
                        variant="primary"
                        size="sm"
                        onClick={() => onSelectProcess(doc)}
                      >
                        Process
                        <ArrowRight className="size-3.5" />
                      </BlockButton>
                    </div>
                  </td>
                </tr>
              );
            })}

            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-foreground">
                    No matching documents
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Clear your search or status filter to view all uploaded PDFs.
                  </p>
                  {showFilters && (
                    <BlockButton
                      size="sm"
                      variant="secondary"
                      className="mt-3"
                      onClick={() => {
                        setLocalQuery("");
                        setStatusFilter("all");
                        setPage(0);
                      }}
                    >
                      Reset filters
                    </BlockButton>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {rows.length > pageSize && (
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Showing {current * pageSize + 1}–
            {Math.min(rows.length, (current + 1) * pageSize)} of {rows.length}
          </span>
          <div className="flex items-center gap-1">
            <IconButton
              label="Previous page"
              size="sm"
              disabled={current === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft />
            </IconButton>
            <span className="min-w-[4ch] text-center font-mono tabular-nums">
              {current + 1}/{totalPages}
            </span>
            <IconButton
              label="Next page"
              size="sm"
              disabled={current >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            >
              <ChevronRight />
            </IconButton>
          </div>
        </div>
      )}
    </section>
  );
}
