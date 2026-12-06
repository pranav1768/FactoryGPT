"""
FactoryGPT – Pipeline Service Layer
Orchestrates Milestone 1 document storage, PDF extraction, text cleaning,
text chunking, SQLite persistence, and per-document artifact caching.
"""
import hashlib
import json
import urllib.request
import uuid
from dataclasses import asdict
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from config.settings import (
    ARTIFACTS_DIR,
    DEFAULT_CHUNK_OVERLAP,
    DEFAULT_CHUNK_SIZE,
    MAX_FILE_SIZE_MB,
    OLLAMA_BASE_URL,
    OLLAMA_MODEL,
    UPLOAD_DIR,
)
from backend.database import (
    ChunkRecord,
    DocumentRecord,
    delete_chunks,
    document_filename_exists,
    get_all_documents,
    get_chunks,
    get_document,
    get_stats,
    init_db,
    insert_document,
    save_chunks,
    update_document_status,
)
from backend.pdf_extractor import PYMUPDF_AVAILABLE, ExtractionResult, PageContent, extract_pdf
from backend.text_cleaner import CleaningResult, clean_text
from backend.chunker import ChunkingResult, chunk_text


def initialise() -> None:
    """Ensure upload/artifact directories and SQLite schema exist."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    init_db()


def _artifact_path(doc_id: str) -> Path:
    return ARTIFACTS_DIR / f"{doc_id}.json"


def _load_artifacts(doc_id: str) -> Dict[str, Any]:
    path = _artifact_path(doc_id)
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_artifacts(doc_id: str, data: Dict[str, Any]) -> None:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    _artifact_path(doc_id).write_text(
        json.dumps(data, ensure_ascii=False),
        encoding="utf-8",
    )


def _serialize_document(doc: DocumentRecord) -> Dict[str, Any]:
    return {
        "id": doc.id,
        "filename": doc.filename,
        "file_type": "PDF",
        "file_size": doc.file_size,
        "file_size_kb": doc.file_size_kb,
        "file_size_mb": doc.file_size_mb,
        "upload_date": doc.upload_date,
        "upload_date_display": doc.upload_date_display,
        "file_path": doc.file_path,
        "status": doc.status,
        "total_pages": doc.total_pages,
        "total_chunks": doc.total_chunks,
        "extraction_error": doc.extraction_error,
        "cleaning_error": doc.cleaning_error,
        "chunking_error": doc.chunking_error,
    }


def _serialize_chunk(c: ChunkRecord) -> Dict[str, Any]:
    return {
        "chunk_id": c.chunk_id,
        "document_id": c.document_id,
        "chunk_index": c.chunk_index,
        "text": c.text,
        "page_number": c.page_number,
        "char_count": c.char_count,
        "source_filename": c.source_filename,
        "metadata": c.metadata,
    }


def _check_ollama() -> bool:
    try:
        with urllib.request.urlopen(f"{OLLAMA_BASE_URL}/api/tags", timeout=0.8) as resp:
            return resp.status == 200
    except Exception:
        return False


def get_system_health() -> Dict[str, Any]:
    """Return real capability and runtime readiness for Milestone 1 components."""
    ollama_online = _check_ollama()
    return {
        "status": "ok" if PYMUPDF_AVAILABLE else "degraded",
        "milestone": "Milestone 1 — Document Ingestion & Processing",
        "capabilities": {
            "sqlite": {
                "available": True,
                "label": "SQLite Metadata Store",
                "status": "ready",
            },
            "pdf_upload": {
                "available": True,
                "label": "PDF Upload & Storage",
                "status": "implemented",
            },
            "pdf_extraction": {
                "available": PYMUPDF_AVAILABLE,
                "label": "PDF Extraction (PyMuPDF)",
                "status": "implemented" if PYMUPDF_AVAILABLE else "missing_dependency",
            },
            "text_cleaning": {
                "available": True,
                "label": "Text Cleaning",
                "status": "implemented",
            },
            "text_chunking": {
                "available": True,
                "label": "Text Chunking",
                "status": "implemented",
            },
            "ollama": {
                "available": ollama_online,
                "label": f"Ollama ({OLLAMA_MODEL})",
                "status": "online" if ollama_online else "offline",
            },
        },
        "config": {
            "max_file_size_mb": MAX_FILE_SIZE_MB,
            "default_chunk_size": DEFAULT_CHUNK_SIZE,
            "default_chunk_overlap": DEFAULT_CHUNK_OVERLAP,
        },
    }


def validate_pdf_upload(file_bytes: bytes, filename: str) -> List[str]:
    """Validate uploaded PDF extension, non-empty content, signature, and size."""
    errors: List[str] = []
    clean_name = Path(filename).name.strip()
    if not clean_name:
        errors.append("Filename cannot be empty.")
        return errors
    if not clean_name.lower().endswith(".pdf"):
        errors.append("Only PDF (.pdf) files are supported.")
    if len(file_bytes) == 0:
        errors.append("Uploaded file is empty (0 bytes).")
    elif not file_bytes.lstrip()[:5].startswith(b"%PDF-"):
        errors.append("File does not have a valid PDF header (%PDF-).")
    max_bytes = MAX_FILE_SIZE_MB * 1024 * 1024
    if len(file_bytes) > max_bytes:
        size_mb = len(file_bytes) / (1024 * 1024)
        errors.append(
            f"File is {size_mb:.2f} MB, which exceeds the {MAX_FILE_SIZE_MB} MB limit."
        )
    return errors


def check_duplicate_upload(file_bytes: bytes, filename: str) -> Optional[Dict[str, str]]:
    """Detect duplicate file content (SHA-256) or matching filename in existing uploads."""
    clean_name = Path(filename).name.strip()
    incoming_hash = hashlib.sha256(file_bytes).hexdigest()

    for doc in get_all_documents():
        p = Path(doc.file_path)
        if p.exists() and p.is_file():
            try:
                existing_hash = hashlib.sha256(p.read_bytes()).hexdigest()
                if existing_hash == incoming_hash:
                    return {
                        "reason": "content",
                        "existing_id": doc.id,
                        "existing_filename": doc.filename,
                        "message": (
                            f"An identical PDF (SHA-256 match) is already stored as "
                            f"'{doc.filename}' (ID: {doc.id[:8]})."
                        ),
                    }
            except OSError:
                pass

    if document_filename_exists(clean_name):
        existing = next(
            (d for d in get_all_documents() if d.filename == clean_name),
            None,
        )
        return {
            "reason": "filename",
            "existing_id": existing.id if existing else "",
            "existing_filename": clean_name,
            "message": f"A document named '{clean_name}' already exists in the library.",
        }

    return None


def store_document(file_bytes: bytes, filename: str) -> Dict[str, Any]:
    """Persist an uploaded PDF on disk and register its stable document ID in SQLite."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = Path(filename).name.strip()
    doc_id = str(uuid.uuid4())
    file_path = UPLOAD_DIR / f"{doc_id}_{safe_name}"
    file_path.write_bytes(file_bytes)

    record = DocumentRecord(
        id=doc_id,
        filename=safe_name,
        file_size=len(file_bytes),
        upload_date=datetime.now().isoformat(),
        file_path=str(file_path),
        status="uploaded",
    )
    insert_document(record)
    return _serialize_document(record)


def get_dashboard_overview() -> Dict[str, Any]:
    """Return real statistics, pipeline status, and recent documents for Dashboard."""
    docs = get_all_documents()
    return {
        "stats": get_stats(),
        "health": get_system_health(),
        "recent_documents": [_serialize_document(d) for d in docs[:8]],
    }


def list_documents() -> List[Dict[str, Any]]:
    return [_serialize_document(d) for d in get_all_documents()]


def get_document_bundle(doc_id: str) -> Optional[Dict[str, Any]]:
    """Return full document record plus any cached extraction/cleaning/chunking artifacts."""
    record = get_document(doc_id)
    if record is None:
        return None
    artifacts = _load_artifacts(doc_id)
    chunks = [_serialize_chunk(c) for c in get_chunks(doc_id)]
    return {
        "document": _serialize_document(record),
        "extraction": artifacts.get("extraction"),
        "cleaning": artifacts.get("cleaning"),
        "chunking": artifacts.get("chunking"),
        "chunks": chunks,
    }


def run_extraction_stage(doc_id: str) -> Dict[str, Any]:
    """Execute PyMuPDF extraction on the stored PDF and persist page results."""
    record = get_document(doc_id)
    if record is None:
        return {
            "success": False,
            "error": f"Document '{doc_id}' was not found.",
        }

    result: ExtractionResult = extract_pdf(record.file_path, doc_id, record.filename)

    if result.success:
        delete_chunks(doc_id)
        update_document_status(
            doc_id,
            "extracted",
            total_pages=result.total_pages,
            total_chunks=0,
            extraction_error=None,
            cleaning_error=None,
            chunking_error=None,
        )
        extraction_payload = {
            "success": True,
            "document_id": result.document_id,
            "filename": result.filename,
            "total_pages": result.total_pages,
            "extracted_pages": result.extracted_pages,
            "empty_pages": result.empty_pages,
            "duration_seconds": result.duration_seconds,
            "error": None,
            "pages": [
                {
                    "page_num": p.page_num,
                    "text": p.text,
                    "char_count": p.char_count,
                    "is_empty": p.is_empty,
                }
                for _, p in sorted(result.pages.items())
            ],
        }
        _save_artifacts(doc_id, {"extraction": extraction_payload})
        updated = get_document(doc_id)
        return {
            "success": True,
            "document": _serialize_document(updated) if updated else None,
            "extraction": extraction_payload,
        }

    update_document_status(
        doc_id,
        "failed",
        extraction_error=result.error,
    )
    updated = get_document(doc_id)
    return {
        "success": False,
        "error": result.error or "PDF extraction failed.",
        "document": _serialize_document(updated) if updated else None,
    }


def run_cleaning_stage(doc_id: str) -> Dict[str, Any]:
    """Execute text cleaning using the extracted pages from stage 1."""
    record = get_document(doc_id)
    if record is None:
        return {"success": False, "error": f"Document '{doc_id}' was not found."}

    artifacts = _load_artifacts(doc_id)
    ext_data = artifacts.get("extraction")
    if not ext_data or not ext_data.get("success"):
        return {
            "success": False,
            "error": "Extraction must complete before running text cleaning.",
        }

    extracted_pages: Dict[int, PageContent] = {
        int(p["page_num"]): PageContent(
            page_num=int(p["page_num"]),
            text=p["text"],
            char_count=int(p["char_count"]),
        )
        for p in ext_data.get("pages", [])
    }

    result: CleaningResult = clean_text(extracted_pages, doc_id)
    if result.success:
        delete_chunks(doc_id)
        update_document_status(
            doc_id,
            "cleaned",
            total_chunks=0,
            cleaning_error=None,
            chunking_error=None,
        )
        cleaning_payload = {
            "success": True,
            "document_id": result.document_id,
            "total_pages": result.total_pages,
            "duration_seconds": result.duration_seconds,
            "warnings": result.warnings,
            "error": None,
            "cleaned_pages": {
                str(k): v for k, v in sorted(result.cleaned_pages.items())
            },
        }
        artifacts["cleaning"] = cleaning_payload
        artifacts.pop("chunking", None)
        _save_artifacts(doc_id, artifacts)
        updated = get_document(doc_id)
        return {
            "success": True,
            "document": _serialize_document(updated) if updated else None,
            "cleaning": cleaning_payload,
        }

    update_document_status(doc_id, "failed", cleaning_error=result.error)
    updated = get_document(doc_id)
    return {
        "success": False,
        "error": result.error or "Text cleaning failed.",
        "document": _serialize_document(updated) if updated else None,
    }


def run_chunking_stage(
    doc_id: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> Dict[str, Any]:
    """Execute text chunking on cleaned pages and persist chunks in SQLite."""
    record = get_document(doc_id)
    if record is None:
        return {"success": False, "error": f"Document '{doc_id}' was not found."}

    artifacts = _load_artifacts(doc_id)
    cln_data = artifacts.get("cleaning")
    if not cln_data or not cln_data.get("success"):
        return {
            "success": False,
            "error": "Text cleaning must complete before generating chunks.",
        }

    cleaned_pages: Dict[int, str] = {
        int(k): v for k, v in cln_data.get("cleaned_pages", {}).items()
    }

    result: ChunkingResult = chunk_text(
        cleaned_pages,
        doc_id,
        record.filename,
        chunk_size=int(chunk_size),
        chunk_overlap=int(chunk_overlap),
    )

    if result.success:
        db_chunks = [
            ChunkRecord(
                chunk_id=c.chunk_id,
                document_id=c.document_id,
                chunk_index=c.chunk_index,
                text=c.text,
                page_number=c.page_number,
                char_count=c.char_count,
                source_filename=c.source_filename,
                metadata=c.metadata,
            )
            for c in result.chunks
        ]
        if db_chunks:
            save_chunks(db_chunks)
        else:
            delete_chunks(doc_id)

        update_document_status(
            doc_id,
            "chunked",
            total_chunks=result.total_chunks,
            chunking_error=None,
        )
        chunking_payload = {
            "success": True,
            "document_id": result.document_id,
            "total_chunks": result.total_chunks,
            "chunk_size": result.chunk_size,
            "chunk_overlap": result.chunk_overlap,
            "duration_seconds": result.duration_seconds,
            "error": None,
        }
        artifacts["chunking"] = chunking_payload
        _save_artifacts(doc_id, artifacts)
        updated = get_document(doc_id)
        return {
            "success": True,
            "document": _serialize_document(updated) if updated else None,
            "chunking": chunking_payload,
            "chunks": [_serialize_chunk(c) for c in db_chunks],
        }

    update_document_status(doc_id, "failed", chunking_error=result.error)
    updated = get_document(doc_id)
    return {
        "success": False,
        "error": result.error or "Text chunking failed.",
        "document": _serialize_document(updated) if updated else None,
    }


def run_full_pipeline(
    doc_id: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> Dict[str, Any]:
    """Run extraction -> cleaning -> chunking sequentially, halting cleanly on failure."""
    ext_res = run_extraction_stage(doc_id)
    if not ext_res.get("success"):
        return {
            "success": False,
            "failed_stage": "extraction",
            "error": ext_res.get("error", "Extraction failed."),
            "bundle": get_document_bundle(doc_id),
        }

    cln_res = run_cleaning_stage(doc_id)
    if not cln_res.get("success"):
        return {
            "success": False,
            "failed_stage": "cleaning",
            "error": cln_res.get("error", "Cleaning failed."),
            "bundle": get_document_bundle(doc_id),
        }

    chk_res = run_chunking_stage(doc_id, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    if not chk_res.get("success"):
        return {
            "success": False,
            "failed_stage": "chunking",
            "error": chk_res.get("error", "Chunking failed."),
            "bundle": get_document_bundle(doc_id),
        }

    return {
        "success": True,
        "bundle": get_document_bundle(doc_id),
    }
