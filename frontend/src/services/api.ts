import type {
  ChunkRecord,
  ChunkingSummary,
  CleaningResult,
  DashboardOverview,
  DocumentBundle,
  DocumentRecord,
  DuplicateInfo,
  ExtractionResult,
  SystemHealth,
} from "@/types/factorygpt";

export class ApiError extends Error {
  status: number;
  duplicate?: DuplicateInfo;

  constructor(message: string, status: number, duplicate?: DuplicateInfo) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.duplicate = duplicate;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${res.status}`,
      res.status,
      data?.duplicate,
    );
  }
  return data as T;
}

export function fetchHealth(): Promise<SystemHealth> {
  return requestJson<SystemHealth>("/api/health");
}

export function fetchDashboard(): Promise<DashboardOverview> {
  return requestJson<DashboardOverview>("/api/dashboard");
}

export async function fetchDocuments(): Promise<DocumentRecord[]> {
  const data = await requestJson<{ documents: DocumentRecord[] }>("/api/documents");
  return data.documents;
}

export async function uploadDocument(
  file: File,
  allowDuplicate = false,
): Promise<DocumentRecord> {
  const form = new FormData();
  form.append("file", file);
  form.append("allow_duplicate", allowDuplicate ? "true" : "false");

  const data = await requestJson<{ document: DocumentRecord }>(
    "/api/documents/upload",
    {
      method: "POST",
      body: form,
    },
  );
  return data.document;
}

export function fetchDocumentBundle(docId: string): Promise<DocumentBundle> {
  return requestJson<DocumentBundle>(`/api/documents/${encodeURIComponent(docId)}`);
}

export function runExtraction(docId: string): Promise<{
  success: boolean;
  document: DocumentRecord | null;
  extraction: ExtractionResult;
  error?: string;
}> {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}/extract`, {
    method: "POST",
  });
}

export function runCleaning(docId: string): Promise<{
  success: boolean;
  document: DocumentRecord | null;
  cleaning: CleaningResult;
  error?: string;
}> {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}/clean`, {
    method: "POST",
  });
}

export function runChunking(
  docId: string,
  chunkSize: number,
  chunkOverlap: number,
): Promise<{
  success: boolean;
  document: DocumentRecord | null;
  chunking: ChunkingSummary;
  chunks: ChunkRecord[];
  error?: string;
}> {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}/chunk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chunk_size: chunkSize,
      chunk_overlap: chunkOverlap,
    }),
  });
}

export function runFullPipeline(
  docId: string,
  chunkSize: number,
  chunkOverlap: number,
): Promise<{
  success: boolean;
  bundle: DocumentBundle;
  failed_stage?: string;
  error?: string;
}> {
  return requestJson(`/api/documents/${encodeURIComponent(docId)}/process`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chunk_size: chunkSize,
      chunk_overlap: chunkOverlap,
    }),
  });
}
