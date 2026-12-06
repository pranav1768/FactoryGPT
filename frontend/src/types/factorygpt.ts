export type DocumentStatus =
  | "uploaded"
  | "extracted"
  | "cleaned"
  | "chunked"
  | "failed";

export interface DocumentRecord {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  file_size_kb: number;
  file_size_mb: number;
  upload_date: string;
  upload_date_display: string;
  file_path: string;
  status: DocumentStatus;
  total_pages: number;
  total_chunks: number;
  extraction_error: string | null;
  cleaning_error: string | null;
  chunking_error: string | null;
}

export interface PageContent {
  page_num: number;
  text: string;
  char_count: number;
  is_empty: boolean;
}

export interface ExtractionResult {
  success: boolean;
  document_id: string;
  filename: string;
  total_pages: number;
  extracted_pages: number;
  empty_pages: number[];
  duration_seconds: number;
  error: string | null;
  pages: PageContent[];
}

export interface CleaningResult {
  success: boolean;
  document_id: string;
  total_pages: number;
  duration_seconds: number;
  warnings: string[];
  error: string | null;
  cleaned_pages: Record<string, string>;
}

export interface ChunkingSummary {
  success: boolean;
  document_id: string;
  total_chunks: number;
  chunk_size: number;
  chunk_overlap: number;
  duration_seconds: number;
  error: string | null;
}

export interface ChunkRecord {
  chunk_id: string;
  document_id: string;
  chunk_index: number;
  text: string;
  page_number: number;
  char_count: number;
  source_filename: string;
  metadata: Record<string, unknown>;
}

export interface DocumentBundle {
  document: DocumentRecord;
  extraction: ExtractionResult | null;
  cleaning: CleaningResult | null;
  chunking: ChunkingSummary | null;
  chunks: ChunkRecord[];
}

export interface CapabilityItem {
  available: boolean;
  label: string;
  status: string;
}

export interface SystemHealth {
  status: "ok" | "degraded";
  milestone: string;
  capabilities: {
    sqlite: CapabilityItem;
    pdf_upload: CapabilityItem;
    pdf_extraction: CapabilityItem;
    text_cleaning: CapabilityItem;
    text_chunking: CapabilityItem;
    ollama: CapabilityItem;
  };
  config: {
    max_file_size_mb: number;
    default_chunk_size: number;
    default_chunk_overlap: number;
  };
}

export interface DashboardStats {
  total_documents: number;
  extracted_documents: number;
  cleaned_documents: number;
  chunked_documents: number;
  failed_documents: number;
  total_pages: number;
  total_chunks: number;
}

export interface DashboardOverview {
  stats: DashboardStats;
  health: SystemHealth;
  recent_documents: DocumentRecord[];
}

export interface DuplicateInfo {
  reason: "content" | "filename";
  existing_id: string;
  existing_filename: string;
  message: string;
}
