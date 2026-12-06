import { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Upload,
} from "lucide-react";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { BlockButton } from "@/components/ui/app-dashboard-shell-utils/app-block-kit";
import { ApiError, uploadDocument } from "@/services/api";
import type { DocumentRecord, DuplicateInfo } from "@/types/factorygpt";

async function validatePdfClientSide(
  file: File,
  maxSizeMB: number,
): Promise<string | null> {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Only PDF (.pdf) files are accepted.";
  }
  if (file.size === 0) {
    return "The selected PDF file is empty (0 bytes).";
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `File size (${(file.size / 1024 / 1024).toFixed(2)} MB) exceeds the ${maxSizeMB} MB limit.`;
  }
  try {
    const headerSlice = await file.slice(0, 16).text();
    if (!headerSlice.trimStart().startsWith("%PDF-")) {
      return "Invalid PDF signature: file header does not begin with %PDF-.";
    }
  } catch {
    // Server will also validate %PDF- header.
  }
  return null;
}

/**
 * Wraps the 21st.dev FileDropzone [id: 19201] component with FactoryGPT PDF validation,
 * duplicate detection, real upload persistence, and working Cancel/Reset state.
 */
export function UploadComponent({
  maxSizeMB,
  onUploaded,
  onOpenProcessing,
}: {
  maxSizeMB: number;
  onUploaded: (doc: DocumentRecord) => void;
  onOpenProcessing: (doc: DocumentRecord) => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dropzoneKey, setDropzoneKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateInfo, setDuplicateInfo] = useState<DuplicateInfo | null>(null);
  const [lastUploaded, setLastUploaded] = useState<DocumentRecord | null>(null);

  const handleFileSelected = async (file: File | null) => {
    setErrorMsg(null);
    setDuplicateInfo(null);
    setLastUploaded(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const clientErr = await validatePdfClientSide(file, maxSizeMB);
    if (clientErr) {
      setSelectedFile(null);
      setErrorMsg(clientErr);
      setDropzoneKey((k) => k + 1);
      return;
    }
    setSelectedFile(file);
  };

  const resetSelection = () => {
    setSelectedFile(null);
    setErrorMsg(null);
    setDuplicateInfo(null);
    setDropzoneKey((k) => k + 1);
  };

  const performUpload = async (allowDuplicate = false) => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setErrorMsg(null);
    setDuplicateInfo(null);

    try {
      const record = await uploadDocument(selectedFile, allowDuplicate);
      setLastUploaded(record);
      setSelectedFile(null);
      setDropzoneKey((k) => k + 1);
      onUploaded(record);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.duplicate) {
        setDuplicateInfo(err.duplicate);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to upload PDF document.",
        );
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[14px] font-semibold text-foreground">
            Upload Industrial Document
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Stores the PDF locally and assigns a persistent document ID for
            extraction, cleaning, and chunking.
          </p>
        </div>
        <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          PDF only &middot; Max {maxSizeMB} MB
        </span>
      </div>

      <FileDropzone
        key={dropzoneKey}
        accept="application/pdf,.pdf"
        maxSizeMB={maxSizeMB}
        multiple={false}
        selectedFile={selectedFile}
        onFileSelected={handleFileSelected}
      />

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {duplicateInfo && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div className="flex-1">
              <p className="font-semibold">Potential Duplicate Document Detected</p>
              <p className="mt-0.5 text-amber-800">{duplicateInfo.message}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <BlockButton
                  size="sm"
                  variant="primary"
                  disabled={uploading}
                  onClick={() => void performUpload(true)}
                >
                  Upload Anyway (Create Separate Record)
                </BlockButton>
                <BlockButton
                  size="sm"
                  variant="secondary"
                  disabled={uploading}
                  onClick={resetSelection}
                >
                  Cancel Upload
                </BlockButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedFile && !duplicateInfo && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-foreground">
              {selectedFile.name}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              PDF &middot;{" "}
              {selectedFile.size < 1024 * 1024
                ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                : `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`}{" "}
              &middot; Validated
            </p>
          </div>
          <div className="flex items-center gap-2">
            <BlockButton
              variant="secondary"
              size="sm"
              disabled={uploading}
              onClick={resetSelection}
            >
              Cancel
            </BlockButton>
            <BlockButton
              variant="primary"
              size="sm"
              disabled={uploading}
              onClick={() => void performUpload(false)}
            >
              {uploading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Storing PDF...
                </>
              ) : (
                <>
                  <Upload className="size-3.5" />
                  Upload Document
                </>
              )}
            </BlockButton>
          </div>
        </div>
      )}

      {lastUploaded && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
            <span>
              Uploaded <strong className="font-bold text-emerald-950">{lastUploaded.filename}</strong> (ID:{" "}
              <code className="font-mono">{lastUploaded.id}</code>)
            </span>
          </div>
          <BlockButton
            size="sm"
            variant="secondary"
            onClick={() => onOpenProcessing(lastUploaded)}
          >
            Open in Document Processing
            <ArrowRight className="size-3.5" />
          </BlockButton>
        </div>
      )}
    </section>
  );
}
