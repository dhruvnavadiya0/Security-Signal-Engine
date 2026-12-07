"""
FastAPI application for the Security Signal Engine.

Provides REST API endpoints per PRD Section 7.5:
  POST /api/v1/scan         — Trigger full scan pipeline
  GET  /api/v1/scan/{id}    — Retrieve previous scan by ID
  GET  /api/v1/scan/{id}/report — Download PDF report
  GET  /api/v1/health       — Health check including Ollama status
  GET  /api/v1/docs         — Auto-generated OpenAPI docs (built-in)
"""

from __future__ import annotations

import asyncio
import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import io
import shutil
import uuid
import zipfile

from src.config import get_settings
from src.llm.client import OllamaClient
from src.models.schemas import ScanConfig, ScanReport
from src.pipeline import ScanPipeline
from src.reports.pdf_report import generate_pdf_report, plan_pdf_report_path
from src.scanners.orchestrator import is_openapi_target, is_url_target
from src.scanners.architecture import inspect_project
from src.scanners.openapi_analyzer import parse_openapi

logger = logging.getLogger(__name__)

# In-memory report store (MVP — upgrade to SQLite in V1)
_report_store: dict[str, ScanReport] = {}
_pdf_errors: dict[str, str] = {}

# ── App Setup ──────────────────────────────────────────────
app = FastAPI(
    title="Security Signal Engine",
    description=(
        "Intelligent Cybersecurity Analysis & Prioritization Platform. "
        "Aggregates, deduplicates, and risk-scores security scanner output, "
        "then enriches findings with AI-powered explanations and fix suggestions."
    ),
    version="1.0.0",
    docs_url="/api/v1/docs",
    redoc_url="/api/v1/redoc",
    openapi_url="/api/v1/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response Models ──────────────────────────────

class ScanRequest(BaseModel):
    """Request body for triggering a scan."""
    target: str = Field(..., description="Path to project directory or URL to scan")
    config: Optional[dict] = Field(default=None, description="Optional config overrides")


class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "ok"
    version: str = "1.0.0"
    llm_available: bool = False
    scanners_available: list[str] = []


class WorkspaceUploadResponse(BaseModel):
    """Response containing server-side target path of uploaded workspace."""
    workspace_id: str
    project_name: str
    target_path: str
    file_count: int


class VerifyPathRequest(BaseModel):
    """Request to verify an existing server-side path."""
    path: str


class VerifyPathResponse(BaseModel):
    """Verification details of a server-side directory."""
    valid: bool
    target_path: str
    project_name: str
    is_dir: bool


class ArchitectureRequest(BaseModel):
    target: str = Field(..., description="Local project directory readable by the API process")


# ── Workspace Adapter Endpoints ───────────────────────────

def _safe_extract_zip(zip_bytes: bytes, dest_dir: Path) -> int:
    """Safely extract zip archive preventing Zip Slip directory traversal vulnerabilities."""
    dest_dir = dest_dir.resolve()
    dest_dir.mkdir(parents=True, exist_ok=True)
    file_count = 0

    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for member in zf.infolist():
            # Resolve target path and verify it stays inside dest_dir
            member_path = (dest_dir / member.filename).resolve()
            if not str(member_path).startswith(str(dest_dir)):
                raise HTTPException(
                    status_code=400,
                    detail=f"Security violation: Archive member '{member.filename}' escapes target workspace directory.",
                )
            if member.is_dir():
                member_path.mkdir(parents=True, exist_ok=True)
            else:
                member_path.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(member) as source, open(member_path, "wb") as target_file:
                    shutil.copyfileobj(source, target_file)
                file_count += 1

    return file_count


@app.post("/api/v1/workspace/upload", response_model=WorkspaceUploadResponse)
async def upload_workspace_archive(file: UploadFile = File(...)):
    """
    Isolated adapter endpoint for browser-based local project scanning.
    Accepts a project archive (.zip), extracts it to an isolated server workspace,
    and returns the verified server-side path for use in /api/v1/scan.
    """
    filename = file.filename or "uploaded_project.zip"
    if not filename.lower().endswith(".zip"):
        raise HTTPException(
            status_code=400,
            detail="Currently project upload requires a .zip archive. Please upload a zip archive of the project.",
        )

    workspace_id = str(uuid.uuid4())[:8]
    raw_name = Path(filename).stem
    # Clean project name
    clean_name = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in raw_name).strip("_") or "project"
    
    workspace_root = Path(".sse") / "workspaces" / workspace_id / clean_name
    workspace_root = workspace_root.resolve()

    try:
        content = await file.read()
        file_count = _safe_extract_zip(content, workspace_root)

        # If zip contains a single root folder, use that inner folder as target
        entries = list(workspace_root.iterdir())
        target_path = workspace_root
        if len(entries) == 1 and entries[0].is_dir():
            target_path = entries[0]

        return WorkspaceUploadResponse(
            workspace_id=workspace_id,
            project_name=clean_name,
            target_path=str(target_path.resolve()),
            file_count=file_count,
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to unpack workspace: %s", e)
        raise HTTPException(status_code=500, detail=f"Failed to process project archive: {str(e)}")


@app.post("/api/v1/workspace/verify-path", response_model=VerifyPathResponse)
async def verify_server_path(request: VerifyPathRequest):
    """
    Verifies and normalizes an existing local server filesystem path.
    Allows local development workflows to directly target existing project folders.
    """
    raw_path = request.path.strip().strip('"').strip("'")
    if not raw_path:
        raise HTTPException(status_code=400, detail="Path cannot be empty")

    p = Path(raw_path)
    if not p.exists():
        raise HTTPException(status_code=404, detail=f"Target path does not exist on server: {raw_path}")
    if not p.is_dir():
        raise HTTPException(status_code=400, detail=f"Target path exists but is not a directory: {raw_path}")

    resolved = p.resolve()
    return VerifyPathResponse(
        valid=True,
        target_path=str(resolved),
        project_name=resolved.name or "project",
        is_dir=True,
    )


# ── Routes ─────────────────────────────────────────────────

@app.post("/api/v1/scan", response_model=ScanReport)
async def trigger_scan(request: ScanRequest):
    """
    Trigger a full security scan pipeline.
    
    Accepts a target directory path or URL and optional config overrides.
    Returns a complete scan report with enriched findings.
    """
    target = request.target

    # Validate target — URL, project directory, or local OpenAPI document.
    if not is_url_target(target):
        target_path = Path(target)
        if not target_path.exists():
            raise HTTPException(status_code=400, detail=f"Target path does not exist: {target}")
        if not target_path.is_dir() and not is_openapi_target(str(target_path)):
            raise HTTPException(status_code=400, detail=f"Target must be a project directory or OpenAPI JSON/YAML file: {target}")
        if target_path.is_file():
            try:
                if target_path.stat().st_size > 2_000_000:
                    raise HTTPException(status_code=413, detail="OpenAPI specification exceeds the 2 MB scan limit")
                if parse_openapi(target_path.read_text(encoding="utf-8"), "application/yaml") is None:
                    raise HTTPException(status_code=400, detail="File is not a valid OpenAPI/Swagger JSON or YAML document")
            except UnicodeDecodeError as exc:
                raise HTTPException(status_code=400, detail="OpenAPI specification must be UTF-8 text") from exc
            except OSError as exc:
                raise HTTPException(status_code=400, detail=f"Could not read OpenAPI specification: {exc}") from exc
        target = str(target_path.resolve())

    # Build config
    settings = get_settings()
    scan_config = ScanConfig(
        scanners_enabled=settings.scanners_enabled,
        semgrep=settings.semgrep,
        llm=settings.llm,
        scoring=settings.scoring,
    )

    # Apply any config overrides from request
    if request.config:
        for key, value in request.config.items():
            if hasattr(scan_config, key):
                current_val = getattr(scan_config, key)
                if isinstance(current_val, BaseModel) and isinstance(value, dict):
                    # Safely merge nested configuration object
                    for sub_k, sub_v in value.items():
                        if hasattr(current_val, sub_k):
                            setattr(current_val, sub_k, sub_v)
                else:
                    setattr(scan_config, key, value)

    # Route URL scans through pentest model (align with CLI behavior)
    if is_url_target(target):
        scan_config.llm.model = scan_config.pentest_model

    try:
        pipeline = ScanPipeline(config=scan_config)
        report = await asyncio.to_thread(pipeline.run, target, None, False)

        # Finish the PDF before marking the scan complete so clients never get
        # stuck polling a report that failed to generate in the background.
        planned_pdf_path = plan_pdf_report_path(report.scan_id)
        try:
            report.report_path = await asyncio.to_thread(
                generate_pdf_report, report, planned_pdf_path
            )
            _pdf_errors.pop(report.scan_id, None)
        except Exception as pdf_error:
            report.report_path = planned_pdf_path
            _pdf_errors[report.scan_id] = str(pdf_error)
            logger.exception("PDF report generation failed for scan %s", report.scan_id)

        # Store report for later retrieval
        _report_store[report.scan_id] = report

        return report
    except Exception as e:
        logger.error("Scan failed: %s", e)
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")


@app.post("/api/v1/architecture")
async def get_project_architecture(request: ArchitectureRequest):
    """Return a bounded source map and heuristic file review candidates."""
    target = Path(request.target).expanduser()
    if not target.exists() or not target.is_dir():
        raise HTTPException(status_code=400, detail="Target must be an existing project directory")
    try:
        return await asyncio.to_thread(inspect_project, str(target.resolve()))
    except (OSError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=f"Could not inspect project: {exc}") from exc


@app.get("/api/v1/scan/{scan_id}", response_model=ScanReport)
async def get_scan(scan_id: str):
    """Retrieve a previous scan report by ID."""
    report = _report_store.get(scan_id)
    if report is None:
        raise HTTPException(status_code=404, detail=f"Scan not found: {scan_id}")
    return report


@app.get("/api/v1/scan/{scan_id}/report")
async def get_scan_report(scan_id: str):
    """
    Download the PDF report for a scan.
    
    Returns the PDF file as a download with Content-Type: application/pdf.
    """
    report = _report_store.get(scan_id)
    if report is None:
        raise HTTPException(status_code=404, detail=f"Scan not found: {scan_id}")

    if scan_id in _pdf_errors:
        raise HTTPException(
            status_code=500,
            detail=f"PDF generation failed: {_pdf_errors[scan_id]}",
        )

    if not report.report_path:
        raise HTTPException(
            status_code=404,
            detail="PDF report was not generated for this scan",
        )

    pdf_path = Path(report.report_path)
    if not pdf_path.exists():
        raise HTTPException(
            status_code=202,
            detail="PDF report is still being generated. Retry shortly.",
        )

    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        filename=pdf_path.name,
        content_disposition_type="inline",
    )


@app.get("/api/v1/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint.
    
    Returns system status including LLM availability and
    which scanners are installed.
    """
    import shutil

    settings = get_settings()
    ollama = OllamaClient(settings.llm)

    scanners = []
    if shutil.which("semgrep"):
        scanners.append("semgrep")

    return HealthResponse(
        status="ok",
        version="1.0.0",
        llm_available=ollama.is_available(),
        scanners_available=scanners,
    )
