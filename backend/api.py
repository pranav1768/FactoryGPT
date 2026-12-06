"""
FactoryGPT – Milestone 1 HTTP API
Exposes the Milestone 1 Python ingestion pipeline over clean JSON REST endpoints
so the React (21st.dev) frontend interacts exclusively with real backend logic.
"""
from contextlib import asynccontextmanager
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import FileResponse, JSONResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from config.settings import DEFAULT_CHUNK_OVERLAP, DEFAULT_CHUNK_SIZE, ROOT_DIR
from services.pipeline import (
    check_duplicate_upload,
    get_dashboard_overview,
    get_document_bundle,
    get_system_health,
    initialise,
    list_documents,
    run_chunking_stage,
    run_cleaning_stage,
    run_extraction_stage,
    run_full_pipeline,
    store_document,
    validate_pdf_upload,
)


@asynccontextmanager
async def lifespan(_app: Starlette):
    initialise()
    yield


async def health_endpoint(_request: Request) -> JSONResponse:
    return JSONResponse(get_system_health())


async def dashboard_endpoint(_request: Request) -> JSONResponse:
    return JSONResponse(get_dashboard_overview())


async def list_documents_endpoint(_request: Request) -> JSONResponse:
    return JSONResponse({"documents": list_documents()})


async def upload_document_endpoint(request: Request) -> JSONResponse:
    try:
        form = await request.form()
    except Exception as exc:  # noqa: BLE001
        return JSONResponse({"error": f"Invalid multipart upload: {exc}"}, status_code=400)

    upload = form.get("file")
    if upload is None or not hasattr(upload, "read"):
        return JSONResponse({"error": "No PDF file provided under field 'file'."}, status_code=400)

    filename = getattr(upload, "filename", "") or ""
    file_bytes = await upload.read()

    errors = validate_pdf_upload(file_bytes, filename)
    if errors:
        return JSONResponse({"error": " ".join(errors), "errors": errors}, status_code=400)

    allow_duplicate = str(form.get("allow_duplicate", "false")).lower() == "true"
    dup = check_duplicate_upload(file_bytes, filename)
    if dup and not allow_duplicate:
        return JSONResponse(
            {
                "error": dup["message"],
                "duplicate": dup,
            },
            status_code=409,
        )

    record = store_document(file_bytes, filename)
    return JSONResponse({"document": record}, status_code=201)


async def get_document_endpoint(request: Request) -> JSONResponse:
    doc_id = request.path_params["doc_id"]
    bundle = get_document_bundle(doc_id)
    if bundle is None:
        return JSONResponse({"error": f"Document '{doc_id}' not found."}, status_code=404)
    return JSONResponse(bundle)


async def extract_document_endpoint(request: Request) -> JSONResponse:
    doc_id = request.path_params["doc_id"]
    result = run_extraction_stage(doc_id)
    status_code = 200 if result.get("success") else (404 if "not found" in str(result.get("error", "")).lower() else 422)
    return JSONResponse(result, status_code=status_code)


async def clean_document_endpoint(request: Request) -> JSONResponse:
    doc_id = request.path_params["doc_id"]
    result = run_cleaning_stage(doc_id)
    err = str(result.get("error", "")).lower()
    if result.get("success"):
        code = 200
    elif "not found" in err:
        code = 404
    elif "must complete" in err:
        code = 400
    else:
        code = 422
    return JSONResponse(result, status_code=code)


async def chunk_document_endpoint(request: Request) -> JSONResponse:
    doc_id = request.path_params["doc_id"]
    try:
        body = await request.json()
    except Exception:
        body = {}

    try:
        chunk_size = int(body.get("chunk_size", DEFAULT_CHUNK_SIZE))
        chunk_overlap = int(body.get("chunk_overlap", DEFAULT_CHUNK_OVERLAP))
    except (TypeError, ValueError):
        return JSONResponse(
            {"success": False, "error": "chunk_size and chunk_overlap must be integers."},
            status_code=400,
        )

    if chunk_size < 100 or chunk_size > 5000:
        return JSONResponse(
            {"success": False, "error": "chunk_size must be between 100 and 5000 characters."},
            status_code=400,
        )
    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        return JSONResponse(
            {"success": False, "error": "chunk_overlap must be between 0 and chunk_size - 1."},
            status_code=400,
        )

    result = run_chunking_stage(doc_id, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    err = str(result.get("error", "")).lower()
    if result.get("success"):
        code = 200
    elif "not found" in err:
        code = 404
    elif "must complete" in err:
        code = 400
    else:
        code = 422
    return JSONResponse(result, status_code=code)


async def process_document_endpoint(request: Request) -> JSONResponse:
    doc_id = request.path_params["doc_id"]
    try:
        body = await request.json()
    except Exception:
        body = {}

    try:
        chunk_size = int(body.get("chunk_size", DEFAULT_CHUNK_SIZE))
        chunk_overlap = int(body.get("chunk_overlap", DEFAULT_CHUNK_OVERLAP))
    except (TypeError, ValueError):
        return JSONResponse(
            {"success": False, "error": "chunk_size and chunk_overlap must be integers."},
            status_code=400,
        )

    if chunk_size < 100 or chunk_size > 5000 or chunk_overlap < 0 or chunk_overlap >= chunk_size:
        return JSONResponse(
            {
                "success": False,
                "error": "chunk_size must be 100-5000 and 0 <= chunk_overlap < chunk_size.",
            },
            status_code=400,
        )

    result = run_full_pipeline(doc_id, chunk_size=chunk_size, chunk_overlap=chunk_overlap)
    code = 200 if result.get("success") else 422
    return JSONResponse(result, status_code=code)


routes = [
    Route("/api/health", health_endpoint, methods=["GET"]),
    Route("/api/dashboard", dashboard_endpoint, methods=["GET"]),
    Route("/api/documents", list_documents_endpoint, methods=["GET"]),
    Route("/api/documents/upload", upload_document_endpoint, methods=["POST"]),
    Route("/api/documents/{doc_id}", get_document_endpoint, methods=["GET"]),
    Route("/api/documents/{doc_id}/extract", extract_document_endpoint, methods=["POST"]),
    Route("/api/documents/{doc_id}/clean", clean_document_endpoint, methods=["POST"]),
    Route("/api/documents/{doc_id}/chunk", chunk_document_endpoint, methods=["POST"]),
    Route("/api/documents/{doc_id}/process", process_document_endpoint, methods=["POST"]),
]

FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        routes.append(Mount("/assets", app=StaticFiles(directory=str(assets_dir)), name="assets"))

    async def spa_fallback(request: Request):
        if request.url.path.startswith("/api/"):
            return JSONResponse({"error": "Endpoint not found."}, status_code=404)
        return FileResponse(str(FRONTEND_DIST / "index.html"))

    routes.append(Route("/", spa_fallback, methods=["GET"]))
    routes.append(Route("/{full_path:path}", spa_fallback, methods=["GET"]))


app = Starlette(
    routes=routes,
    lifespan=lifespan,
    middleware=[
        Middleware(
            CORSMiddleware,
            allow_origins=[
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:4173",
                "http://127.0.0.1:4173",
            ],
            allow_methods=["*"],
            allow_headers=["*"],
        )
    ],
)
