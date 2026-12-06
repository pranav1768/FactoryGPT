import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Columns2,
  FileText,
  Layers,
  Search,
} from "lucide-react";
import { IconButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { cn } from "@/lib/utils";
import type { ChunkRecord, CleaningResult, ExtractionResult } from "@/types/factorygpt";

/* ─────────────────────────────────────────────────────────────────────────────
 * Stage 1: Extracted Text Inspector
 * ───────────────────────────────────────────────────────────────────────────── */
export function ExtractedTextPreview({
  extraction,
}: {
  extraction: ExtractionResult;
}) {
  const [selectedPage, setSelectedPage] = useState<number>(
    extraction.pages[0]?.page_num ?? 1,
  );

  const page =
    extraction.pages.find((p) => p.page_num === selectedPage) ??
    extraction.pages[0];

  return (
    <div className="space-y-3">
      {extraction.empty_pages.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <span>
            <strong>{extraction.empty_pages.length}</strong> page(s) yielded no
            extractable text (Pages: {extraction.empty_pages.join(", ")}).
            These pages are preserved in the index below and may contain scanned
            images.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 @2xl/main:grid-cols-[248px_1fr]">
        <div className="space-y-2">
          <label
            htmlFor="ext-page-select"
            className="block text-xs font-medium text-muted-foreground"
          >
            Inspect Page ({extraction.total_pages} total)
          </label>
          <SelectDropdown
            id="ext-page-select"
            ariaLabel="Inspect Page"
            size="sm"
            value={String(page?.page_num ?? 1)}
            searchPlaceholder="Jump to page..."
            options={extraction.pages.map((p) => ({
              value: String(p.page_num),
              label: `Page ${p.page_num}`,
              badge: p.is_empty ? (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10.5px] text-amber-800">
                  empty
                </span>
              ) : (
                <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                  {p.char_count.toLocaleString()} chars
                </span>
              ),
            }))}
            onChange={(val) => setSelectedPage(Number(val))}
          />

          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Total pages</span>
              <span className="font-mono font-semibold">
                {extraction.total_pages}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">With text</span>
              <span className="font-mono font-semibold text-emerald-700">
                {extraction.extracted_pages}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Empty pages</span>
              <span className="font-mono font-semibold text-amber-700">
                {extraction.empty_pages.length}
              </span>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {page && (
            <>
              <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Page <strong className="text-foreground">{page.page_num}</strong>{" "}
                  &middot; {page.char_count.toLocaleString()} characters
                </span>
                {page.is_empty && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] text-amber-800">
                    No extractable text
                  </span>
                )}
              </div>
              <pre className="max-h-95 overflow-auto rounded-lg border border-[#252c35] bg-[#14181d] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-[#e5e9ed]">
                {page.text.trim()
                  ? page.text
                  : "(No extractable text on this page)"}
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Stage 2: Cleaning Tabs (Extracted | Cleaned | Comparison)
 * ───────────────────────────────────────────────────────────────────────────── */
type LineDiffRow = {
  type: "same" | "removed" | "added";
  text: string;
};

function computeLineDiff(before: string, after: string): LineDiffRow[] {
  const a = before.split("\n");
  const b = after.split("\n");
  const m = a.length;
  const n = b.length;

  // Guard for very large pages: simple bounded DP if reasonable, else line-set comparison
  if (m * n > 90000) {
    const afterSet = new Set(b);
    const beforeSet = new Set(a);
    const rows: LineDiffRow[] = [];
    for (const line of a) {
      rows.push({ type: afterSet.has(line) ? "same" : "removed", text: line });
    }
    for (const line of b) {
      if (!beforeSet.has(line)) rows.push({ type: "added", text: line });
    }
    return rows;
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0),
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: LineDiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: "same", text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: "removed", text: a[i] });
      i++;
    } else {
      out.push({ type: "added", text: b[j] });
      j++;
    }
  }
  while (i < m) {
    out.push({ type: "removed", text: a[i++] });
  }
  while (j < n) {
    out.push({ type: "added", text: b[j++] });
  }
  return out;
}

export function CleaningComparisonPreview({
  extraction,
  cleaning,
}: {
  extraction: ExtractionResult;
  cleaning: CleaningResult;
}) {
  const pageNums = useMemo(
    () =>
      Object.keys(cleaning.cleaned_pages)
        .map(Number)
        .sort((a, b) => a - b),
    [cleaning.cleaned_pages],
  );
  const [selectedPage, setSelectedPage] = useState<number>(pageNums[0] ?? 1);
  const [activeTab, setActiveTab] = useState<
    "extracted" | "cleaned" | "comparison"
  >("comparison");

  const activePage = pageNums.includes(selectedPage)
    ? selectedPage
    : (pageNums[0] ?? 1);
  const rawText =
    extraction.pages.find((p) => p.page_num === activePage)?.text ?? "";
  const cleanedText = cleaning.cleaned_pages[String(activePage)] ?? "";
  const delta = rawText.length - cleanedText.length;

  const diffRows = useMemo(
    () =>
      activeTab === "comparison"
        ? computeLineDiff(rawText, cleanedText)
        : [],
    [activeTab, rawText, cleanedText],
  );

  return (
    <div className="space-y-3">
      {cleaning.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-4 text-amber-700" />
            {cleaning.warnings.length} cleaning warning(s)
          </div>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
            {cleaning.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="cln-page-select"
            className="text-xs font-medium text-muted-foreground"
          >
            Compare Page:
          </label>
          <div className="w-48">
            <SelectDropdown
              id="cln-page-select"
              ariaLabel="Compare Page"
              size="sm"
              value={String(activePage)}
              searchPlaceholder="Jump to page..."
              options={pageNums.map((n) => ({
                value: String(n),
                label: `Page ${n}`,
                badge: (
                  <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                    {(cleaning.cleaned_pages[String(n)] ?? "").length.toLocaleString()}c
                  </span>
                ),
              }))}
              onChange={(val) => setSelectedPage(Number(val))}
            />
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Cleaning inspection views"
          className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5"
        >
          {(
            [
              ["extracted", "Extracted Text", FileText],
              ["cleaned", "Cleaned Text", Layers],
              ["comparison", "Comparison", Columns2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                activeTab === id
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "extracted" && (
        <pre className="max-h-95 overflow-auto rounded-lg border border-[#252c35] bg-[#14181d] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-[#e5e9ed]">
          {rawText.trim() ? rawText : "(Empty extracted page)"}
        </pre>
      )}

      {activeTab === "cleaned" && (
        <pre className="max-h-95 overflow-auto rounded-lg border border-[#252c35] bg-[#14181d] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-[#e5e9ed]">
          {cleanedText.trim() ? cleanedText : "(Empty after cleaning)"}
        </pre>
      )}

      {activeTab === "comparison" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 @3xl/main:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Extracted (Raw) — Page {activePage}
                </span>
                <span className="font-mono">
                  {rawText.length.toLocaleString()} chars
                </span>
              </div>
              <pre className="max-h-75 overflow-auto rounded-lg border border-[#252c35] bg-[#14181d] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-[#cfd6de]">
                {rawText.trim() ? rawText : "(Empty)"}
              </pre>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Cleaned — Page {activePage}
                </span>
                <span className="font-mono">
                  {cleanedText.length.toLocaleString()} chars
                </span>
              </div>
              <pre className="max-h-75 overflow-auto rounded-lg border border-[#252c35] bg-[#14181d] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word text-emerald-100">
                {cleanedText.trim() ? cleanedText : "(Empty)"}
              </pre>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3.5 py-2 text-xs">
              <span className="font-semibold text-foreground">
                Line-by-Line Cleaning Diff (Page {activePage})
              </span>
              <span className="font-mono text-muted-foreground">
                {rawText.length.toLocaleString()} &rarr;{" "}
                {cleanedText.length.toLocaleString()} chars (
                {delta >= 0
                  ? `${delta.toLocaleString()} removed`
                  : `${Math.abs(delta).toLocaleString()} added`}
                )
              </span>
            </div>
            <div className="max-h-55 overflow-auto bg-card font-mono text-[11.5px] leading-relaxed">
              {diffRows.map((row, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex gap-2 px-3 py-0.5 whitespace-pre-wrap wrap-break-word",
                    row.type === "removed" && "bg-red-50 text-red-900",
                    row.type === "added" && "bg-emerald-50 text-emerald-900",
                    row.type === "same" && "text-muted-foreground",
                  )}
                >
                  <span className="w-3 shrink-0 select-none opacity-70">
                    {row.type === "removed" ? "−" : row.type === "added" ? "+" : " "}
                  </span>
                  <span className="min-w-0 flex-1">
                    {row.text === "" ? " " : row.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Stage 3: Chunk Inspector
 * ───────────────────────────────────────────────────────────────────────────── */
export function ChunkInspectorPreview({
  chunks,
}: {
  chunks: ChunkRecord[];
}) {
  const [pageFilter, setPageFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [perPage, setPerPage] = useState<number>(10);
  const [page, setPage] = useState<number>(1);
  const [expandedMeta, setExpandedMeta] = useState<Record<string, boolean>>({});

  const pageNumbers = useMemo(
    () =>
      Array.from(new Set(chunks.map((c) => c.page_number))).sort(
        (a, b) => a - b,
      ),
    [chunks],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chunks.filter((c) => {
      if (pageFilter !== "all" && c.page_number !== Number(pageFilter)) {
        return false;
      }
      if (
        q &&
        !c.text.toLowerCase().includes(q) &&
        !c.chunk_id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [chunks, pageFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, totalPages);
  const slice = filtered.slice((current - 1) * perPage, current * perPage);

  if (chunks.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
        Chunking completed with 0 chunks (no non-empty cleaned text was found).
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search chunk content or ID..."
              className="h-8 w-56 rounded-lg border border-border bg-background pr-3 pl-8 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </label>

          <div className="w-48">
            <SelectDropdown
              ariaLabel="Filter chunks by page"
              size="sm"
              value={pageFilter}
              searchPlaceholder="Find page..."
              options={[
                {
                  value: "all",
                  label: "All Pages",
                  badge: (
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground">
                      {chunks.length}
                    </span>
                  ),
                },
                ...pageNumbers.map((pn) => ({
                  value: String(pn),
                  label: `Page ${pn}`,
                })),
              ]}
              onChange={(val) => {
                setPageFilter(val);
                setPage(1);
              }}
            />
          </div>

          <div className="w-32">
            <SelectDropdown
              ariaLabel="Chunks per page"
              size="sm"
              searchable={false}
              value={String(perPage)}
              options={[
                { value: "10", label: "10 / page" },
                { value: "25", label: "25 / page" },
                { value: "50", label: "50 / page" },
              ]}
              onChange={(val) => {
                setPerPage(Number(val));
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            {filtered.length.toLocaleString()} chunk
            {filtered.length === 1 ? "" : "s"}
          </span>
          <IconButton
            label="Previous chunk page"
            size="sm"
            disabled={current <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft />
          </IconButton>
          <span className="min-w-[4.5ch] text-center font-mono tabular-nums">
            {current}/{totalPages}
          </span>
          <IconButton
            label="Next chunk page"
            size="sm"
            disabled={current >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight />
          </IconButton>
        </div>
      </div>

      <div className="space-y-2.5">
        {slice.map((chunk) => {
          const showMeta = !!expandedMeta[chunk.chunk_id];
          return (
            <article
              key={chunk.chunk_id}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11.5px] font-semibold text-foreground">
                    {chunk.chunk_id}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Source: {chunk.source_filename}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-foreground">
                    Page {chunk.page_number}
                  </span>
                  <span className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {chunk.char_count.toLocaleString()} chars
                  </span>
                  <span className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    #{String(chunk.chunk_index).padStart(4, "0")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMeta((prev) => ({
                        ...prev,
                        [chunk.chunk_id]: !prev[chunk.chunk_id],
                      }))
                    }
                    className="cursor-pointer rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-secondary/60"
                  >
                    {showMeta ? "Hide Metadata" : "Metadata"}
                  </button>
                </div>
              </div>

              <div className="px-4 py-3 text-[13px] leading-relaxed whitespace-pre-wrap wrap-break-word text-foreground">
                {chunk.text}
              </div>

              {showMeta && (
                <div className="border-t border-border bg-muted/30 px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                  <div>document_id: {chunk.document_id}</div>
                  <div>
                    metadata: {JSON.stringify(chunk.metadata)}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
