# Security Signal Engine

A local-first application security review tool for source code and authorized web targets. The system maps project source files and imports, runs scanner checks, removes duplicate findings, ranks risk, and creates engineering recommendations plus a PDF report.

## What it does

- **Project architecture map:** reads supported source files on the API host, maps recognizable local import links, groups files into application areas, and surfaces a small set of explainable security-pattern review candidates. The heuristics are leads for review, not vulnerability findings.
- **Scan controls:** select quick, standard, or deep scanning and choose whether to request LLM enrichment. Ollama fallback behavior remains available.
- **Security scan:** runs the configured scanner pipeline, normalizes/deduplicates results, assigns risk categories, and optionally asks a local Ollama model to explain evidenced findings.
- **Business-focused report:** describes plausible business consequences and remediation while distinguishing confirmed evidence from assumptions. The LLM cannot mark a static finding `PROVEN` unless a scanner supplied validation evidence.
- **Review workflow:** compare severity counts, sort the next actions by risk, filter findings by severity, inspect attack path/verification evidence/safe next test, and review OWASP coverage plus assessment gaps.
- **Operational status:** checks the API, Ollama model and Semgrep availability and refreshes the header every 15 seconds.
- **Reports:** reviews severity distribution, file-level findings and an in-page PDF when report generation completes.
- **Recent reviews:** return to reports created earlier in the current browser session.
- **Fallback analysis:** scanner findings and deterministic remediation remain available without Ollama.
- **API contract review:** scan local OpenAPI/Swagger JSON or YAML files without contacting a live service; schema signals are clearly treated as leads that need implementation-level validation.
- **CI gate:** a GitHub Actions workflow runs the engine and Semgrep on pull requests, fails at the configured severity, and publishes SARIF.

## Requirements

- Python 3.11+
- Node.js 20.19+ or 22.12+ with npm
- Optional: Semgrep (`python -m pip install semgrep`) for source scanning
- Optional: [Ollama](https://ollama.com/download) for local LLM enrichment

## Install

Run these commands from the repository root. Create a new virtual environment; do not reuse a virtual environment copied from another computer or Windows account.

### Windows PowerShell — backend

```powershell
cd security-signal-engine
python -m venv .venv-local
.\.venv-local\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -e .
```

If script activation is restricted, use the Python executable directly:

```powershell
.\.venv-local\Scripts\python.exe -m pip install --upgrade pip
.\.venv-local\Scripts\python.exe -m pip install -e .
```

### macOS / Linux — backend

```bash
cd security-signal-engine
python3 -m venv .venv-local
source .venv-local/bin/activate
python -m pip install --upgrade pip
python -m pip install -e .
```

### Frontend

Open a second terminal at the repository root:

```bash
cd frontend
npm ci
```

## Start the app

Start the backend in terminal 1, from `security-signal-engine/`:

```powershell
.\.venv-local\Scripts\python.exe -m src.cli server --host 127.0.0.1 --port 8000
```

On macOS / Linux, activate `.venv-local` and run:

```bash
python -m src.cli server --host 127.0.0.1 --port 8000
```

Start the frontend in terminal 2:

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173**. Keep both terminals open. Press `Ctrl+C` in each to stop the services.

- API health: http://localhost:8000/api/v1/health
- API documentation: http://localhost:8000/api/v1/docs
- The Vite development server proxies `/api` requests to port `8000`.

## Use the workspace

1. Enter a local project directory path that the backend process can read, or upload a ZIP archive.
2. Choose **Map project structure** to see files, detected local imports, code areas, and heuristic review candidates.
3. Choose **Run security scan** to run the configured scanner pipeline. For a website, enter an authorized `https://` or `http://` URL; source architecture mapping applies only to local project files.
4. Review severity counts, file paths, verification labels, business context and remediation. Static matches are not proof of exploitability.
5. Review or open the PDF when background generation completes.

Only assess source code and websites you own or have permission to test. Live scans send requests to their target. Local source files are read by the backend on the machine where the API is running. ZIP uploads are extracted to `security-signal-engine/.sse/workspaces/`.

## Optional services

### Ollama

Install Ollama, start its local service, then pull the default model:

```bash
ollama pull llama3.1
```

The default API is `http://127.0.0.1:11434`. The frontend shows when Ollama is unavailable; analysis falls back to deterministic recommendations. To override the model service before starting the API, set `SSE_LLM__BASE_URL` and other `SSE_` settings in the backend environment.

### Semgrep

Install Semgrep inside the same Python environment as the API:

```bash
python -m pip install semgrep
semgrep --version
```

The API status reports it when available. The project also includes built-in URL checks.

## Configuration and commands

Backend settings can be supplied with the `SSE_` environment prefix; nested names use double underscores. For example, PowerShell can disable LLM enrichment with `$env:SSE_LLM__ENABLED="false"` before starting the API.

CLI scans from `security-signal-engine/`:

```bash
sse scan --path ./path-to-project
sse scan --url https://your-authorized-site.example
sse scan --path ./path-to-project --output json --output-file report.json
sse scan --path ./path-to-project --no-llm
sse scan --path ./openapi.yaml --output json --output-file api-review.json
```

The local OpenAPI analyzer checks declared operation security and global security schemes. It does not prove authorization behavior; BOLA/IDOR validation requires authorized accounts against a staging target.

Build and preview the frontend:

```bash
cd frontend
npm run build
npm run preview
```

For a separately hosted API, set `VITE_API_URL` before building, or route `/api` to the backend at your hosting layer.

## Verify changes

```bash
# Frontend build and UI tests
cd frontend
npm run build
npm test

# API and LLM prompt tests
cd ../security-signal-engine
python -m pytest tests/test_api.py tests/test_llm.py -q
```

## Troubleshooting

- **Backend offline:** check terminal output and open `http://localhost:8000/api/v1/health` directly. Ensure port 8000 is free.
- **Frontend can't connect:** start the API and Vite server; check the proxy target in `frontend/vite.config.ts`.
- **Path is rejected:** use an existing directory readable by the backend, or upload a ZIP.
- **LLM unavailable:** start Ollama and confirm the model is installed. The scan remains usable in fallback mode.
- **Architecture map has few relationships:** maps are static and best-effort; dynamic imports, generated modules, and runtime routing may not be resolvable from source imports.
- **No review candidates:** pattern coverage is intentionally narrow. Run the full scanner pipeline; an empty candidate list is not a security guarantee.
- **PDF preview is preparing:** report generation runs after scan completion; wait briefly and inspect API logs if it does not become available.

## Repository layout

```text
frontend/                 React + TypeScript application
security-signal-engine/   FastAPI backend, CLI and scan pipeline
security-signal-engine/src/scanners/architecture.py  source map analysis
security-signal-engine/src/llm/prompts.py            finding/summary prompts
reports/                  generated sample reports
```
