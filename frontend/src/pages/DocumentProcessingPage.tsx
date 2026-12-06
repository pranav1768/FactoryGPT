import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Play,
  Scissors,
  Sparkles,
} from "lucide-react";
import { DocumentStatusBadge, StageStatusBadge, type StageBadgeState } from "@/components/StatusBadge";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import {
  ChunkInspectorPreview,
  CleaningComparisonPreview,
  ExtractedTextPreview,
} from "@/components/TextPreview";
import { BlockButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import {
  fetchDocumentBundle,
  runChunking,
  runCleaning,
  runExtraction,
  runFullPipeline,
} from "@/services/api";
import type { DocumentBundle, DocumentRecord } from "@/types/factorygpt";

export function DocumentProcessingPage({
  documents,
  selectedDocId,
  defaultChunkSize,
  defaultChunkOverlap,
  onSelectDocId,
  onBackToDashboard,
  onBackToDocuments,
  onPipelineMutated,
}: {
  documents: DocumentRecord[];
  selectedDocId: string | null;
  defaultChunkSize: number;
  defaultChunkOverlap: number;
  onSelectDocId: (id: string) => void;
  onBackToDashboard: () => void;
  onBackToDocuments: () => void;
  onPipelineMutated: () => void;
}) {
  const [bundle, setBundle] = useState<DocumentBundle | null>(null);
  const [loadingBundle, setLoadingBundle] = useState(false);
  const [runningStage, setRunningStage] = useState<
    "all" | "extract" | "clean" | "chunk" | null
  >(null);
  const [stageError, setStageError] = useState<string | null>(null);
  const [chunkSize, setChunkSize] = useState<number>(defaultChunkSize);
  const [chunkOverlap, setChunkOverlap] = useState<number>(defaultChunkOverlap);

  const effectiveId = selectedDocId || documents[0]?.id || null;

  const loadBundle = useCallback(async (docId: string) => {
    setLoadingBundle(true);
    setStageError(null);
    try {
      const data = await fetchDocumentBundle(docId);
      setBundle(data);
      if (data.chunking?.chunk_size) {
        setChunkSize(data.chunking.chunk_size);
        setChunkOverlap(data.chunking.chunk_overlap);
      }
    } catch (err) {
      setStageError(
        err instanceof Error ? err.message : "Failed to load document state.",
      );
      setBundle(null);
    } finally {
      setLoadingBundle(false);
    }
  }, []);

  useEffect(() => {
    if (effectiveId) {
      if (effectiveId !== selectedDocId) {
        onSelectDocId(effectiveId);
      }
      void loadBundle(effectiveId);
    } else {
      setBundle(null);
    }
  }, [effectiveId, selectedDocId, onSelectDocId, loadBundle]);

  if (documents.length === 0) {
    return (
      <div className="space-y-6">
        <div className="border-b border-border pb-4">
          <h1 className="text-[20px] font-bold tracking-tight text-foreground">
            Document Processing
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Inspect PDF extraction, text cleaning, and chunking stage by stage.
          </p>
        </div>
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <FileText className="mx-auto size-9 text-muted-foreground" />
          <h2 className="mt-3 text-sm font-semibold text-foreground">
            No documents available for processing
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Upload a PDF on the Document Management page first.
          </p>
          <BlockButton
            variant="primary"
            size="sm"
            className="mt-4"
            onClick={onBackToDocuments}
          >
            Go to Document Management
            <ArrowRight className="size-3.5" />
          </BlockButton>
        </div>
      </div>
    );
  }

  const doc = bundle?.document;
  const extraction = bundle?.extraction ?? null;
  const cleaning = bundle?.cleaning ?? null;
  const chunking = bundle?.chunking ?? null;
  const chunks = bundle?.chunks ?? [];

  const extState: StageBadgeState =
    runningStage === "extract" || runningStage === "all"
      ? "running"
      : extraction?.success
        ? "complete"
        : doc?.extraction_error
          ? "failed"
          : "not_run";

  const clnState: StageBadgeState =
    runningStage === "clean" ||
    (runningStage === "all" && !!extraction?.success)
      ? "running"
      : cleaning?.success
        ? "complete"
        : doc?.cleaning_error
          ? "failed"
          : "not_run";

  const chkState: StageBadgeState =
    runningStage === "chunk" ||
    (runningStage === "all" && !!cleaning?.success)
      ? "running"
      : chunking?.success
        ? "complete"
        : doc?.chunking_error
          ? "failed"
          : "not_run";

  const canClean = Boolean(extraction?.success) && runningStage === null;
  const canChunk = Boolean(cleaning?.success) && runningStage === null;
  const chunkConfigValid =
    Number.isInteger(chunkSize) &&
    chunkSize >= 100 &&
    chunkSize <= 5000 &&
    Number.isInteger(chunkOverlap) &&
    chunkOverlap >= 0 &&
    chunkOverlap < chunkSize;

  const handleRunExtract = async () => {
    if (!effectiveId) return;
    setRunningStage("extract");
    setStageError(null);
    try {
      await runExtraction(effectiveId);
      await loadBundle(effectiveId);
      onPipelineMutated();
    } catch (err) {
      setStageError(err instanceof Error ? err.message : "Extraction failed.");
      await loadBundle(effectiveId);
      onPipelineMutated();
    } finally {
      setRunningStage(null);
    }
  };

  const handleRunClean = async () => {
    if (!effectiveId || !canClean) return;
    setRunningStage("clean");
    setStageError(null);
    try {
      await runCleaning(effectiveId);
      await loadBundle(effectiveId);
      onPipelineMutated();
    } catch (err) {
      setStageError(err instanceof Error ? err.message : "Cleaning failed.");
      await loadBundle(effectiveId);
      onPipelineMutated();
    } finally {
      setRunningStage(null);
    }
  };

  const handleRunChunk = async () => {
    if (!effectiveId || !canChunk || !chunkConfigValid) return;
    setRunningStage("chunk");
    setStageError(null);
    try {
      await runChunking(effectiveId, chunkSize, chunkOverlap);
      await loadBundle(effectiveId);
      onPipelineMutated();
    } catch (err) {
      setStageError(err instanceof Error ? err.message : "Chunking failed.");
      await loadBundle(effectiveId);
      onPipelineMutated();
    } finally {
      setRunningStage(null);
    }
  };

  const handleRunFullPipeline = async () => {
    if (!effectiveId || !chunkConfigValid) return;
    setRunningStage("all");
    setStageError(null);
    try {
      const res = await runFullPipeline(effectiveId, chunkSize, chunkOverlap);
      setBundle(res.bundle);
      onPipelineMutated();
    } catch (err) {
      setStageError(
        err instanceof Error ? err.message : "Full pipeline execution failed.",
      );
      await loadBundle(effectiveId);
      onPipelineMutated();
    } finally {
      setRunningStage(null);
    }
  };

  const totalDuration =
    (extraction?.duration_seconds ?? 0) +
    (cleaning?.duration_seconds ?? 0) +
    (chunking?.duration_seconds ?? 0);

  const allWarnings = cleaning?.warnings ?? [];
  const stageErrors = [
    doc?.extraction_error ? `Extraction: ${doc.extraction_error}` : null,
    doc?.cleaning_error ? `Cleaning: ${doc.cleaning_error}` : null,
    doc?.chunking_error ? `Chunking: ${doc.chunking_error}` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-foreground">
            Document Processing
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Run and inspect PDF text extraction, text cleaning comparison, and
            chunk generation with preserved metadata.
          </p>
        </div>
        <BlockButton variant="secondary" size="sm" onClick={onBackToDashboard}>
          <ArrowLeft className="size-3.5" />
          Back to Dashboard
        </BlockButton>
      </div>

      {/* A. Document Selection & Details */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-65 flex-1">
            <label
              htmlFor="proc-doc-select"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Select Uploaded Document
            </label>
            <SelectDropdown
              id="proc-doc-select"
              ariaLabel="Select Uploaded Document"
              value={effectiveId ?? ""}
              disabled={runningStage !== null}
              labelClassName="font-bold"
              searchPlaceholder="Search uploaded PDFs..."
              leadingIcon={<FileText className="size-4" />}
              options={documents.map((d) => ({
                value: d.id,
                label: d.filename,
                sublabel: `ID: ${d.id.slice(0, 8)} · ${d.file_size_kb} KB · ${d.upload_date_display}`,
                icon: <FileText className="size-4" />,
                badge: <DocumentStatusBadge status={d.status} />,
              }))}
              onChange={(val) => onSelectDocId(val)}
            />
          </div>

          <BlockButton
            variant="primary"
            disabled={runningStage !== null || !chunkConfigValid || !effectiveId}
            onClick={() => void handleRunFullPipeline()}
          >
            {runningStage === "all" ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Running Full Pipeline...
              </>
            ) : (
              <>
                <Play className="size-4" />
                Run Full Pipeline
              </>
            )}
          </BlockButton>
        </div>

        {doc && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
              <span>
                Filename:{" "}
                <strong className="font-bold text-foreground">{doc.filename}</strong>
              </span>
              <span>
                Document ID:{" "}
                <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                  {doc.id}
                </code>
              </span>
              <span>Size: {doc.file_size_kb} KB</span>
              <span>Uploaded: {doc.upload_date_display}</span>
            </div>
            <DocumentStatusBadge status={doc.status} />
          </div>
        )}

        {/* Stage progression indicator */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 @2xl/main:grid-cols-[1fr_auto_1fr_auto_1fr] @2xl/main:items-center">
          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-foreground">
              1. PDF Extraction
            </span>
            <StageStatusBadge state={extState} />
          </div>
          <ArrowRight className="mx-auto hidden size-4 text-muted-foreground/60 @2xl/main:block" />
          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-foreground">
              2. Text Cleaning
            </span>
            <StageStatusBadge state={clnState} />
          </div>
          <ArrowRight className="mx-auto hidden size-4 text-muted-foreground/60 @2xl/main:block" />
          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-foreground">
              3. Text Chunking
            </span>
            <StageStatusBadge state={chkState} />
          </div>
        </div>
      </section>

      {stageError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{stageError}</span>
        </div>
      )}

      {loadingBundle && !bundle && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-6 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading stored document artifacts...
        </div>
      )}

      {/* B. Stage 1 — PDF Extraction */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
              1
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                PDF Extraction (PyMuPDF)
              </h2>
              <p className="text-xs text-muted-foreground">
                Extracts raw text page by page while preserving 1-indexed page
                numbers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <StageStatusBadge state={extState} />
            <BlockButton
              variant="secondary"
              size="sm"
              disabled={runningStage !== null || !effectiveId}
              onClick={() => void handleRunExtract()}
            >
              {runningStage === "extract" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <FileText className="size-3.5" />
                  Run Extraction
                </>
              )}
            </BlockButton>
          </div>
        </div>

        {doc?.extraction_error && !extraction?.success && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            Extraction failed: {doc.extraction_error}
          </div>
        )}

        {extraction?.success ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
              <span>
                Extracted <strong>{extraction.total_pages}</strong> page(s) in{" "}
                <strong className="font-mono">
                  {extraction.duration_seconds}s
                </strong>
                .
              </span>
            </div>
            <ExtractedTextPreview extraction={extraction} />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            Click <strong>Run Extraction</strong> (or{" "}
            <strong>Run Full Pipeline</strong>) to extract page-indexed text
            from the selected PDF.
          </div>
        )}
      </section>

      {/* C. Stage 2 — Text Cleaning */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
              2
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Text Cleaning &amp; Comparison
              </h2>
              <p className="text-xs text-muted-foreground">
                Removes PDF encoding noise, hyphenated line breaks, and
                normalizes whitespace per page.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <StageStatusBadge state={clnState} />
            <BlockButton
              variant="secondary"
              size="sm"
              disabled={!canClean}
              onClick={() => void handleRunClean()}
            >
              {runningStage === "clean" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Cleaning...
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  Run Cleaning
                </>
              )}
            </BlockButton>
          </div>
        </div>

        {doc?.cleaning_error && !cleaning?.success && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            Cleaning failed: {doc.cleaning_error}
          </div>
        )}

        {cleaning?.success && extraction?.success ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
              <span>
                Cleaned <strong>{cleaning.total_pages}</strong> page(s) in{" "}
                <strong className="font-mono">
                  {cleaning.duration_seconds}s
                </strong>
                .
              </span>
            </div>
            <CleaningComparisonPreview
              extraction={extraction}
              cleaning={cleaning}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            {extraction?.success
              ? "Extraction succeeded. Click Run Cleaning to inspect cleaned text and side-by-side comparison."
              : "Complete Stage 1 (PDF Extraction) before running text cleaning."}
          </div>
        )}
      </section>

      {/* D. Stage 3 — Text Chunking */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground">
              3
            </span>
            <div>
              <h2 className="text-[15px] font-semibold text-foreground">
                Text Chunking &amp; Metadata Inspector
              </h2>
              <p className="text-xs text-muted-foreground">
                Splits cleaned pages into overlapping character chunks with
                stable chunk IDs and page metadata.
              </p>
            </div>
          </div>

          <StageStatusBadge state={chkState} />
        </div>

        <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/35 p-3.5 @2xl/main:grid-cols-[1fr_1fr_auto] @2xl/main:items-end">
          <div>
            <label
              htmlFor="chunk-size-input"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Chunk Size (chars, 100–5000)
            </label>
            <input
              id="chunk-size-input"
              type="number"
              min={100}
              max={5000}
              step={50}
              value={chunkSize}
              onChange={(e) => setChunkSize(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-border bg-card px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="chunk-overlap-input"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Chunk Overlap (chars, &lt; size)
            </label>
            <input
              id="chunk-overlap-input"
              type="number"
              min={0}
              max={Math.max(0, chunkSize - 1)}
              step={10}
              value={chunkOverlap}
              onChange={(e) => setChunkOverlap(Number(e.target.value))}
              className="h-9 w-full rounded-lg border border-border bg-card px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>

          <BlockButton
            variant="primary"
            size="md"
            disabled={!canChunk || !chunkConfigValid}
            onClick={() => void handleRunChunk()}
          >
            {runningStage === "chunk" ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Generating Chunks...
              </>
            ) : (
              <>
                <Scissors className="size-3.5" />
                Generate Chunks
              </>
            )}
          </BlockButton>
        </div>

        {!chunkConfigValid && (
          <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
            Chunk size must be between 100 and 5000, and overlap must be between 0
            and chunk size - 1.
          </div>
        )}

        {doc?.chunking_error && !chunking?.success && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            Chunking failed: {doc.chunking_error}
          </div>
        )}

        {chunking?.success ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
              <span>
                Generated <strong>{chunking.total_chunks}</strong> chunk(s) in{" "}
                <strong className="font-mono">
                  {chunking.duration_seconds}s
                </strong>{" "}
                (size={chunking.chunk_size}, overlap={chunking.chunk_overlap}).
              </span>
            </div>
            <ChunkInspectorPreview chunks={chunks} />
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            {cleaning?.success
              ? "Cleaning succeeded. Configure chunk size/overlap and click Generate Chunks."
              : "Complete Stage 2 (Text Cleaning) before generating chunks."}
          </div>
        )}
      </section>

      {/* E. Processing Summary */}
      {(extraction || cleaning || chunking || stageErrors.length > 0) && (
        <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <h2 className="mb-4 text-[15px] font-semibold text-foreground">
            Processing Summary
          </h2>

          <div className="grid grid-cols-2 gap-3 @3xl/main:grid-cols-5">
            <div className="rounded-lg border border-border bg-muted/35 p-3">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">
                Pages Extracted
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-foreground">
                {extraction?.success ? extraction.total_pages : "—"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/35 p-3">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">
                Empty Pages
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-foreground">
                {extraction?.success ? extraction.empty_pages.length : "—"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/35 p-3">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">
                Chunks Created
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-foreground">
                {chunking?.success ? chunking.total_chunks.toLocaleString() : "—"}
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/35 p-3">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">
                Measured Duration
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-foreground">
                {totalDuration.toFixed(3)}s
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/35 p-3">
              <div className="text-[11px] font-medium text-muted-foreground uppercase">
                Chunk Config
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-foreground">
                {chunking?.success
                  ? `${chunking.chunk_size} / ${chunking.chunk_overlap} chars`
                  : "—"}
              </div>
            </div>
          </div>

          <div className="mt-4 divide-y divide-border rounded-lg border border-border">
            {[
              {
                label: "Stage 1 — PDF Extraction",
                state: extState,
                dur: extraction?.duration_seconds,
              },
              {
                label: "Stage 2 — Text Cleaning",
                state: clnState,
                dur: cleaning?.duration_seconds,
              },
              {
                label: "Stage 3 — Text Chunking",
                state: chkState,
                dur: chunking?.duration_seconds,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
              >
                <span className="font-medium text-foreground">{row.label}</span>
                <div className="flex items-center gap-3">
                  <StageStatusBadge state={row.state} />
                  <span className="w-16 text-right font-mono text-muted-foreground">
                    {typeof row.dur === "number" ? `${row.dur}s` : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {(allWarnings.length > 0 || stageErrors.length > 0) && (
            <div className="mt-4 space-y-2">
              {stageErrors.map((e, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
                >
                  {e}
                </div>
              ))}
              {allWarnings.map((w, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
                >
                  {w}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
