"""
Tests for the FastAPI endpoints.
"""

import pytest
from fastapi.testclient import TestClient

from src.api.main import app


@pytest.fixture
def client():
    """Create a FastAPI test client."""
    return TestClient(app)


class TestHealthEndpoint:
    """Tests for the /api/v1/health endpoint."""

    def test_health_returns_ok(self, client):
        """Health check should return status ok."""
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["version"] == "1.0.0"
        assert "llm_available" in data
        assert "scanners_available" in data


class TestScanEndpoint:
    """Tests for the /api/v1/scan endpoint."""

    def test_scan_invalid_path(self, client):
        """Scanning a nonexistent path should return 400."""
        response = client.post(
            "/api/v1/scan",
            json={"target": "/nonexistent/path/to/project"},
        )
        assert response.status_code == 400

    def test_scan_missing_target(self, client):
        """Missing target field should return 422."""
        response = client.post("/api/v1/scan", json={})
        assert response.status_code == 422

    def test_scan_rejects_non_openapi_spec_file(self, client, tmp_path):
        spec = tmp_path / "openapi.yaml"
        spec.write_text("title: ordinary yaml document\n", encoding="utf-8")
        response = client.post("/api/v1/scan", json={"target": str(spec)})
        assert response.status_code == 400
        assert "valid OpenAPI" in response.json()["detail"]


class TestScanRetrievalEndpoint:
    """Tests for the /api/v1/scan/{scan_id} endpoint."""

    def test_get_nonexistent_scan(self, client):
        """Retrieving a nonexistent scan should return 404."""
        response = client.get("/api/v1/scan/nonexistent-id")
        assert response.status_code == 404

    def test_scan_waits_for_pdf_and_report_route_serves_it(self, client, tmp_path, monkeypatch):
        import src.api.main as api
        from src.models.schemas import ScanReport

        report = ScanReport(scan_id="pdf-route-test", target="sample-project")

        class FakePipeline:
            def __init__(self, config):
                pass

            def run(self, target, progress_callback=None, generate_pdf=False):
                return report

        pdf_path = tmp_path / "scan.pdf"

        def fake_generate_pdf(scan_report, output_path=None):
            pdf_path.write_bytes(b"%PDF-1.4 test report")
            return str(pdf_path)

        monkeypatch.setattr(api, "ScanPipeline", FakePipeline)
        monkeypatch.setattr(api, "generate_pdf_report", fake_generate_pdf)
        monkeypatch.setattr(api, "plan_pdf_report_path", lambda scan_id: str(pdf_path))

        scan_response = client.post("/api/v1/scan", json={"target": str(tmp_path)})
        assert scan_response.status_code == 200
        assert scan_response.json()["report_path"] == str(pdf_path)

        pdf_response = client.get("/api/v1/scan/pdf-route-test/report")
        assert pdf_response.status_code == 200
        assert pdf_response.headers["content-type"] == "application/pdf"
        assert pdf_response.content.startswith(b"%PDF-1.4")


class TestWorkspaceAdapter:
    """Tests for workspace upload and verification adapter endpoints."""

    def test_verify_server_path_valid(self, client):
        """Verifying an existing directory returns valid: True."""
        import os
        cwd = os.getcwd()
        response = client.post("/api/v1/workspace/verify-path", json={"path": cwd})
        assert response.status_code == 200
        data = response.json()
        assert data["valid"] is True
        assert data["is_dir"] is True
        assert "target_path" in data

    def test_verify_server_path_nonexistent(self, client):
        """Verifying a nonexistent path returns 404."""
        response = client.post("/api/v1/workspace/verify-path", json={"path": "C:\\nonexistent\\random_path_12345"})
        assert response.status_code == 404

    def test_upload_workspace_zip(self, client):
        """Uploading a zip archive creates a workspace directory."""
        import io
        import zipfile
        
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("test_project/main.py", "print('hello')\n")
            zf.writestr("test_project/config.json", "{}")
        buf.seek(0)

        response = client.post(
            "/api/v1/workspace/upload",
            files={"file": ("test_project.zip", buf, "application/zip")},
        )
        assert response.status_code == 200
        data = response.json()
        assert "target_path" in data
        assert data["file_count"] == 2
        assert data["workspace_id"] is not None


class TestArchitectureEndpoint:
    def test_architecture_map_rejects_missing_directory(self, client, tmp_path):
        response = client.post("/api/v1/architecture", json={"target": str(tmp_path / "missing")})
        assert response.status_code == 400

    def test_architecture_map_reports_imports_and_review_candidates(self, client, tmp_path):
        (tmp_path / "routes.py").write_text("from data import run\n", encoding="utf-8")
        (tmp_path / "data.py").write_text("import pickle\npayload = pickle.loads(blob)\n", encoding="utf-8")
        response = client.post("/api/v1/architecture", json={"target": str(tmp_path)})
        assert response.status_code == 200
        data = response.json()
        assert data["files_seen"] == 2
        assert any(edge["from"] == "routes.py" and edge["to"] == "data.py" for edge in data["edges"])
        assert any(item["signal"] == "unsafe deserialization" and item["file"] == "data.py" for item in data["review_candidates"])
        assert "not confirmed vulnerabilities" in data["notice"]


class TestOpenAPIDocs:
    """Tests for the OpenAPI documentation."""

    def test_openapi_docs_accessible(self, client):
        """OpenAPI docs should be accessible."""
        response = client.get("/api/v1/docs")
        assert response.status_code == 200

    def test_openapi_json_accessible(self, client):
        """OpenAPI JSON spec should be accessible."""
        response = client.get("/api/v1/openapi.json")
        assert response.status_code == 200
        data = response.json()
        assert data["info"]["title"] == "Security Signal Engine"
