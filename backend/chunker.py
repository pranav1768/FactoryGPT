"""
FactoryGPT – Text Chunking Module
Splits cleaned text into overlapping character-level chunks with metadata.
"""
import time
from dataclasses import dataclass, field
from typing import Dict, List, Optional

from config.settings import DEFAULT_CHUNK_SIZE, DEFAULT_CHUNK_OVERLAP


# ── Data models ───────────────────────────────────────────────────────────────

@dataclass
class Chunk:
    chunk_id: str            # "{document_id}_chunk_{index:04d}"
    document_id: str
    chunk_index: int            # 0-indexed within the document
    text: str
    page_number: int            # Source page (1-indexed)
    char_count: int
    source_filename: str
    metadata: Dict = field(default_factory=dict)


@dataclass
class ChunkingResult:
    success: bool
    document_id: str
    chunks: List[Chunk]
    total_chunks: int
    chunk_size: int
    chunk_overlap: int
    duration_seconds: float
    error: Optional[str] = None


# ── Chunking function ─────────────────────────────────────────────────────────

def chunk_text(
    cleaned_pages: Dict[int, str],
    document_id: str,
    filename: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> ChunkingResult:
    """
    Split cleaned text into overlapping chunks page by page.
    """
    if chunk_overlap >= chunk_size:
        return ChunkingResult(
            success=False,
            document_id=document_id,
            chunks=[],
            total_chunks=0,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            duration_seconds=0.0,
            error=f"chunk_overlap ({chunk_overlap}) must be less than chunk_size ({chunk_size}).",
        )

    start = time.time()
    chunks: List[Chunk] = []
    idx = 0

    try:
        for page_num in sorted(cleaned_pages.keys()):
            page_text = cleaned_pages[page_num]

            if not page_text.strip():
                continue

            pos = 0
            while pos < len(page_text):
                end = min(pos + chunk_size, len(page_text))
                chunk_text_s = page_text[pos:end].strip()

                if chunk_text_s:
                    chunks.append(Chunk(
                        chunk_id=f"{document_id}_chunk_{idx:04d}",
                        document_id=document_id,
                        chunk_index=idx,
                        text=chunk_text_s,
                        page_number=page_num,
                        char_count=len(chunk_text_s),
                        source_filename=filename,
                        metadata={
                            "page": page_num,
                            "chunk_size_cfg": chunk_size,
                            "overlap_cfg": chunk_overlap,
                        },
                    ))
                    idx += 1

                if end >= len(page_text):
                    break
                pos = end - chunk_overlap

        return ChunkingResult(
            success=True,
            document_id=document_id,
            chunks=chunks,
            total_chunks=len(chunks),
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            duration_seconds=round(time.time() - start, 3),
        )

    except Exception as exc:  # noqa: BLE001
        return ChunkingResult(
            success=False,
            document_id=document_id,
            chunks=[],
            total_chunks=0,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            duration_seconds=round(time.time() - start, 3),
            error=str(exc),
        )
