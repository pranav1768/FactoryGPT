"""
FactoryGPT – Database Layer
SQLite-backed storage for document records and chunk metadata.
"""
import json
import sqlite3
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional

from config.settings import DB_PATH


# ── Data models ───────────────────────────────────────────────────────────────

@dataclass
class DocumentRecord:
    id: str
    filename: str
    file_size: int                       # bytes
    upload_date: str                     # ISO-8601 string
    file_path: str
    status: str = "uploaded"             # uploaded | extracted | cleaned | chunked | failed
    total_pages: int = 0
    total_chunks: int = 0
    extraction_error: Optional[str] = None
    cleaning_error: Optional[str] = None
    chunking_error: Optional[str] = None

    @property
    def file_size_kb(self) -> float:
        return round(self.file_size / 1024, 1)

    @property
    def file_size_mb(self) -> float:
        return round(self.file_size / (1024 * 1024), 2)

    @property
    def upload_date_display(self) -> str:
        try:
            dt = datetime.fromisoformat(self.upload_date)
            return dt.strftime("%d %b %Y, %H:%M")
        except Exception:
            return self.upload_date


@dataclass
class ChunkRecord:
    chunk_id: str
    document_id: str
    chunk_index: int
    text: str
    page_number: int
    char_count: int
    source_filename: str
    metadata: Dict = field(default_factory=dict)


# ── Connection helper ─────────────────────────────────────────────────────────

def _connect() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


# ── Initialisation ────────────────────────────────────────────────────────────

def init_db() -> None:
    """Create tables if they do not already exist."""
    with _connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS documents (
                id               TEXT PRIMARY KEY,
                filename         TEXT NOT NULL,
                file_size        INTEGER,
                upload_date      TEXT,
                file_path        TEXT,
                status           TEXT DEFAULT 'uploaded',
                total_pages      INTEGER DEFAULT 0,
                total_chunks     INTEGER DEFAULT 0,
                extraction_error TEXT,
                cleaning_error   TEXT,
                chunking_error   TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS chunks (
                chunk_id        TEXT PRIMARY KEY,
                document_id     TEXT NOT NULL,
                chunk_index     INTEGER,
                text            TEXT,
                page_number     INTEGER,
                char_count      INTEGER,
                source_filename TEXT,
                metadata        TEXT,
                FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
            )
        """)
        conn.execute("CREATE INDEX IF NOT EXISTS idx_chunks_doc ON chunks(document_id)")
        conn.commit()


# ── Document CRUD ─────────────────────────────────────────────────────────────

def insert_document(record: DocumentRecord) -> None:
    with _connect() as conn:
        conn.execute("""
            INSERT OR REPLACE INTO documents
              (id, filename, file_size, upload_date, file_path, status,
               total_pages, total_chunks, extraction_error, cleaning_error, chunking_error)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
        """, (
            record.id, record.filename, record.file_size, record.upload_date,
            record.file_path, record.status, record.total_pages, record.total_chunks,
            record.extraction_error, record.cleaning_error, record.chunking_error,
        ))
        conn.commit()


def update_document_status(doc_id: str, status: str, **kwargs) -> None:
    allowed = {
        "total_pages", "total_chunks",
        "extraction_error", "cleaning_error", "chunking_error",
    }
    clauses = ["status = ?"]
    values = [status]
    for key, val in kwargs.items():
        if key in allowed:
            clauses.append(f"{key} = ?")
            values.append(val)
    values.append(doc_id)
    with _connect() as conn:
        conn.execute(
            f"UPDATE documents SET {', '.join(clauses)} WHERE id = ?",
            values,
        )
        conn.commit()


def get_document(doc_id: str) -> Optional[DocumentRecord]:
    with _connect() as conn:
        row = conn.execute(
            "SELECT * FROM documents WHERE id = ?", (doc_id,)
        ).fetchone()
    return DocumentRecord(**dict(row)) if row else None


def get_all_documents() -> List[DocumentRecord]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM documents ORDER BY upload_date DESC"
        ).fetchall()
    return [DocumentRecord(**dict(r)) for r in rows]


def document_filename_exists(filename: str) -> bool:
    with _connect() as conn:
        row = conn.execute(
            "SELECT 1 FROM documents WHERE filename = ? LIMIT 1", (filename,)
        ).fetchone()
    return row is not None


# ── Chunk CRUD ────────────────────────────────────────────────────────────────

def save_chunks(chunks: List[ChunkRecord]) -> None:
    if not chunks:
        return
    doc_id = chunks[0].document_id
    with _connect() as conn:
        conn.execute("DELETE FROM chunks WHERE document_id = ?", (doc_id,))
        conn.executemany("""
            INSERT OR REPLACE INTO chunks
              (chunk_id, document_id, chunk_index, text, page_number,
               char_count, source_filename, metadata)
            VALUES (?,?,?,?,?,?,?,?)
        """, [
            (
                c.chunk_id, c.document_id, c.chunk_index, c.text,
                c.page_number, c.char_count, c.source_filename,
                json.dumps(c.metadata),
            )
            for c in chunks
        ])
        conn.commit()


def delete_chunks(doc_id: str) -> None:
    with _connect() as conn:
        conn.execute("DELETE FROM chunks WHERE document_id = ?", (doc_id,))
        conn.commit()


def get_chunks(doc_id: str) -> List[ChunkRecord]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index",
            (doc_id,),
        ).fetchall()
    return [
        ChunkRecord(
            **{k: (json.loads(v) if k == "metadata" else v) for k, v in dict(r).items()}
        )
        for r in rows
    ]


# ── Aggregate statistics ──────────────────────────────────────────────────────

def get_stats() -> Dict:
    with _connect() as conn:
        total_docs = conn.execute(
            "SELECT COUNT(*) FROM documents"
        ).fetchone()[0]
        extracted = conn.execute(
            "SELECT COUNT(*) FROM documents "
            "WHERE status IN ('extracted','cleaned','chunked')"
        ).fetchone()[0]
        cleaned = conn.execute(
            "SELECT COUNT(*) FROM documents "
            "WHERE status IN ('cleaned','chunked')"
        ).fetchone()[0]
        chunked = conn.execute(
            "SELECT COUNT(*) FROM documents "
            "WHERE status = 'chunked'"
        ).fetchone()[0]
        failed = conn.execute(
            "SELECT COUNT(*) FROM documents "
            "WHERE status = 'failed'"
        ).fetchone()[0]
        total_pages = conn.execute(
            "SELECT COALESCE(SUM(total_pages), 0) FROM documents"
        ).fetchone()[0]
        total_chunks = conn.execute(
            "SELECT COALESCE(SUM(total_chunks), 0) FROM documents"
        ).fetchone()[0]
    return {
        "total_documents": int(total_docs),
        "extracted_documents": int(extracted),
        "cleaned_documents": int(cleaned),
        "chunked_documents": int(chunked),
        "failed_documents": int(failed),
        "total_pages": int(total_pages),
        "total_chunks": int(total_chunks),
    }
