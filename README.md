# FactoryGPT – Milestone 1: Document Ingestion & Processing

**An Offline AI Assistant for Industrial Knowledge Retrieval using Production-Grade RAG**

---

## Architecture Overview (Milestone 1)

This release implements **Milestone 1 (Document Ingestion and Processing)** inside `factory gravity/`:

- **Backend (`backend/`, `services/`, `config/`):** Preserves the existing Python PyMuPDF extraction (`backend/pdf_extractor.py`), regex text cleaning (`backend/text_cleaner.py`), character-window chunking (`backend/chunker.py`), and SQLite persistence (`backend/database.py`), exposed through a thin ASGI REST API (`backend/api.py` via Starlette + Uvicorn).
- **Frontend (`frontend/`):** React + TypeScript + Tailwind CSS v4 + **21st.dev MCP components** (`AnimatedSidebar`, `FileDropzone` `[id: 19201]`, `Animated Progress Stepper` `[id: 28558]`, and the custom `Anodized Foundry & Precision Steel Teal` industrial theme).
- **Pages Implemented (Milestone 1 Only):**
  1. **Dashboard** (`/`) — Project overview, live backend health, genuine SQLite statistics, Milestone 1 pipeline readiness, recent activity, and quick navigation.
  2. **Document Management** (`/documents`) — PDF upload via 21st.dev `FileDropzone` with extension/`%PDF-`/size validation, SHA-256 & filename duplicate detection, sortable/searchable library table, and document details dialog.
  3. **Document Processing** (`/processing`) — Stage-by-stage inspection of **PDF Extraction** (page-indexed + empty-page detection), **Text Cleaning** (Extracted / Cleaned / Side-by-side + Line Diff Comparison), **Text Chunking** (configurable chunk size/overlap, chunk IDs, page numbers, char counts, metadata), and **Processing Summary**.

Future milestones (Embeddings/ChromaDB, BM25/RRF Hybrid Retrieval, Ollama Grounded QA, RAGAS Evaluation) are intentionally deferred.

---

## Project Structure

```text
factory gravity/
├── backend/
│   ├── __init__.py
│   ├── api.py                 # Starlette REST API & static SPA serving
│   ├── chunker.py             # Character sliding-window chunker
│   ├── database.py            # SQLite documents & chunks CRUD
│   ├── pdf_extractor.py       # PyMuPDF page-wise PDF extraction
│   └── text_cleaner.py        # Regex PDF noise cleaning
├── config/
│   ├── __init__.py
│   └── settings.py            # Paths, upload limits, chunk defaults
├── services/
│   ├── __init__.py
│   └── pipeline.py            # Stage orchestration & artifact caching
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── index.css          # Anodized Foundry & Precision Steel Teal theme tokens
│       ├── types/factorygpt.ts
│       ├── services/api.ts
│       ├── pages/
│       │   ├── DashboardPage.tsx
│       │   ├── DocumentsPage.tsx
│       │   └── DocumentProcessingPage.tsx
│       └── components/
│           ├── ui/
│           │   ├── animated-sidebar.tsx         # 21st.dev (starc007)
│           │   ├── app-dashboard-shell.tsx      # 21st.dev [id: 43212]
│           │   ├── file-dropzone.tsx            # 21st.dev [id: 19201]
│           │   ├── stepper-03.tsx               # 21st.dev [id: 28558]
│           │   ├── separator.tsx
│           │   ├── button.tsx
│           │   ├── animated-sidebar-utils/
│           │   │   ├── ease.ts
│           │   │   └── shared-layout-bg.tsx
│           │   ├── app-dashboard-shell-utils/app-block-kit.tsx
│           │   └── file-dropzone-utils/use-file-upload.ts
│           ├── Sidebar.tsx
│           ├── StatusBadge.tsx
│           ├── StatisticCard.tsx
│           ├── PipelineStatus.tsx
│           ├── DocumentTable.tsx
│           ├── DocumentDetailDialog.tsx
│           ├── UploadComponent.tsx
│           └── TextPreview.tsx
├── python-ollama/
│   └── test_ollama.py         # Stage 0 Ollama verification script
├── sample_docs/               # Sample industrial PDFs for upload testing
├── data/                      # Created at runtime (uploads/, artifacts/, factorygpt.db)
├── requirements.txt
└── .env.example
```

---

## Running the Application

### Option 1: Single-Server Production Mode (Recommended for Demo)

1. Install Python dependencies (if not already installed):
   ```powershell
   pip install -r requirements.txt
   ```
2. Build the React frontend (already built in `frontend/dist` if unchanged):
   ```powershell
   cd frontend
   npm install
   npm run build
   cd ..
   ```
3. Start the FactoryGPT server from `factory gravity/`:
   ```powershell
   uvicorn backend.api:app --host 127.0.0.1 --port 8000
   ```
4. Open **http://127.0.0.1:8000** in your browser.

### Option 2: Development Mode (Vite HMR + API Server)

Terminal 1 (Backend API):
```powershell
uvicorn backend.api:app --host 127.0.0.1 --port 8000 --reload
```

Terminal 2 (React Frontend):
```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** (Vite proxies `/api/*` to `http://127.0.0.1:8000`).

---

## Extending for Future Milestones

- **Milestone 2 (Knowledge Base & Embeddings):** Add `backend/embedder.py` & `backend/vector_store.py`, expose `POST /api/documents/{doc_id}/index` in `backend/api.py`, add `KnowledgeBasePage.tsx` in `frontend/src/pages/`, and register the route in `MILESTONE_1_NAV` (`frontend/src/components/Sidebar.tsx`).
- **Milestone 3 (Hybrid Retrieval):** Add `GET/POST /api/retrieve` and `RetrievalExplorerPage.tsx`.
- **Milestone 4 (Grounded RAG QA):** Connect `python-ollama` (`llama3.1:latest`), add `POST /api/chat` and `AssistantPage.tsx` with citations & insufficient-evidence display.
- **Milestone 5 (Evaluation):** Add RAGAS benchmarking endpoints and `EvaluationPage.tsx`.
