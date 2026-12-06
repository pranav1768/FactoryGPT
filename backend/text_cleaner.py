"""
FactoryGPT – Text Cleaning Module
Cleans extracted PDF text, removing artefacts while preserving technical content.
"""
import re
import time
from dataclasses import dataclass
from typing import Dict, List, Optional

from backend.pdf_extractor import PageContent


# ── Data model ────────────────────────────────────────────────────────────────

@dataclass
class CleaningResult:
    success: bool
    document_id: str
    cleaned_pages: Dict[int, str]   # {page_num: cleaned_text}
    total_pages: int
    duration_seconds: float
    warnings: List[str]             # Non-fatal issues encountered
    error: Optional[str] = None


# ── Cleaning function ─────────────────────────────────────────────────────────

def clean_text(
    extracted_pages: Dict[int, PageContent],
    document_id: str,
) -> CleaningResult:
    """
    Clean each page's extracted text.

    Operations applied
    ------------------
    1. Remove null bytes and common PDF encoding artefacts.
    2. Re-join words split across line breaks by hyphenation.
    3. Collapse runs of spaces to a single space per line.
    4. Collapse runs of blank lines to a single blank line.
    5. Remove standalone page numbers at the top or bottom of a page.
    6. Strip leading/trailing whitespace per page.
    """
    start = time.time()
    cleaned = {}
    warnings = []

    try:
        for page_num, page in extracted_pages.items():
            text = page.text

            if page.is_empty:
                cleaned[page_num] = ""
                continue

            # 1. Null bytes and common PDF junk characters
            text = text.replace("\x00", "")
            text = text.replace("\uf0b7", "•")   # Wingdings bullet
            text = text.replace("\uf0d8", ">")   # Wingdings arrow
            text = text.replace("\uf0a7", "§")
            text = text.replace("\r\n", "\n").replace("\r", "\n")

            # 2. Re-join hyphenated line-breaks (e.g. "hy-\nphen" → "hyphen")
            text = re.sub(r"-\n([a-z])", r"\1", text)

            # 3. Collapse runs of spaces within a line
            text = re.sub(r"[^\S\n]+", " ", text)

            # 4. Collapse 3+ consecutive blank lines → 2
            text = re.sub(r"\n{3,}", "\n\n", text)

            # 5. Remove standalone page numbers (a lone digit or digits on a line)
            text = re.sub(r"(?m)^\s*\d{1,4}\s*$", "", text)

            # 6. Strip
            text = text.strip()

            if not text and not page.is_empty:
                warnings.append(
                    f"Page {page_num}: entire content was removed during cleaning."
                )

            cleaned[page_num] = text

        return CleaningResult(
            success=True,
            document_id=document_id,
            cleaned_pages=cleaned,
            total_pages=len(cleaned),
            duration_seconds=round(time.time() - start, 3),
            warnings=warnings,
        )

    except Exception as exc:  # noqa: BLE001
        return CleaningResult(
            success=False,
            document_id=document_id,
            cleaned_pages={},
            total_pages=0,
            duration_seconds=round(time.time() - start, 3),
            warnings=warnings,
            error=str(exc),
        )
