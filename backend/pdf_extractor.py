"""
FactoryGPT – PDF Extraction Module
Extracts text from industrial PDF documents page by page using PyMuPDF.
"""
import time
from dataclasses import dataclass
from typing import Dict, List, Optional

try:
    import pymupdf as fitz   # PyMuPDF >= 1.24 preferred name
    PYMUPDF_AVAILABLE = True
except ImportError:
    try:
        import fitz              # PyMuPDF legacy name (< 1.24)
        PYMUPDF_AVAILABLE = True
    except ImportError:
        PYMUPDF_AVAILABLE = False


# ── Data models ───────────────────────────────────────────────────────────────

@dataclass
class PageContent:
    page_num: int      # 1-indexed
    text: str
    char_count: int

    @property
    def is_empty(self) -> bool:
        return len(self.text.strip()) == 0


@dataclass
class ExtractionResult:
    success: bool
    document_id: str
    filename: str
    pages: Dict[int, PageContent]   # {page_num: PageContent}
    total_pages: int
    extracted_pages: int
    empty_pages: List[int]
    duration_seconds: float
    error: Optional[str] = None

    def page_text(self, page_num: int) -> str:
        """Return raw text for a specific page number."""
        page = self.pages.get(page_num)
        return page.text if page else ""

    def all_text(self) -> str:
        """Return concatenated text from all pages."""
        return "\n\n".join(
            f"[Page {n}]\n{p.text}"
            for n, p in sorted(self.pages.items())
            if not p.is_empty
        )


# ── Extraction function ───────────────────────────────────────────────────────

def extract_pdf(
    file_path: str,
    document_id: str,
    filename: str,
) -> ExtractionResult:
    """
    Extract text from a PDF file, preserving page numbers.

    Parameters
    ----------
    file_path   : Absolute path to the stored PDF.
    document_id : UUID assigned to this document.
    filename    : Original filename for display and metadata.

    Returns
    -------
    ExtractionResult with per-page text and extraction metadata.
    """
    if not PYMUPDF_AVAILABLE:
        return ExtractionResult(
            success=False,
            document_id=document_id,
            filename=filename,
            pages={},
            total_pages=0,
            extracted_pages=0,
            empty_pages=[],
            duration_seconds=0.0,
            error="PyMuPDF is not installed. Run: pip install PyMuPDF",
        )

    start = time.time()
    pages: Dict[int, PageContent] = {}
    empty_pages: List[int] = []

    try:
        doc = fitz.open(file_path)
        total_pages = len(doc)

        for page_idx in range(total_pages):
            page = doc[page_idx]
            page_num = page_idx + 1  # 1-indexed throughout the system
            text = page.get_text("text")

            content = PageContent(
                page_num=page_num,
                text=text,
                char_count=len(text),
            )
            pages[page_num] = content

            if content.is_empty:
                empty_pages.append(page_num)

        doc.close()
        extracted = total_pages - len(empty_pages)

        return ExtractionResult(
            success=True,
            document_id=document_id,
            filename=filename,
            pages=pages,
            total_pages=total_pages,
            extracted_pages=extracted,
            empty_pages=empty_pages,
            duration_seconds=round(time.time() - start, 3),
        )

    except FileNotFoundError:
        return ExtractionResult(
            success=False,
            document_id=document_id,
            filename=filename,
            pages={},
            total_pages=0,
            extracted_pages=0,
            empty_pages=[],
            duration_seconds=round(time.time() - start, 3),
            error=f"File not found: {file_path}",
        )
    except Exception as exc:  # noqa: BLE001
        return ExtractionResult(
            success=False,
            document_id=document_id,
            filename=filename,
            pages={},
            total_pages=0,
            extracted_pages=0,
            empty_pages=[],
            duration_seconds=round(time.time() - start, 3),
            error=str(exc),
        )
