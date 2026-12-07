import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import type { ArchitectureReport, HealthResponse, ScanReport } from './types/schemas';

const mocks = vi.hoisted(() => ({ health: vi.fn(), architecture: vi.fn(), scan: vi.fn(), pdf: vi.fn(), upload: vi.fn() }));
vi.mock('./api/client', () => ({
  apiClient: {
    getHealth: mocks.health,
    inspectArchitecture: mocks.architecture,
    triggerScan: mocks.scan,
    downloadReportPdf: mocks.pdf,
    getReportPdfUrl: (id: string) => `http://localhost:8000/api/v1/scan/${id}/report`,
    uploadWorkspace: mocks.upload,
  },
  ApiError: class ApiError extends Error { status = 0; },
}));
vi.mock('./components/reports/PdfCanvasViewer', () => ({
  PdfCanvasViewer: ({ blob }: {blob:Blob}) => <div data-testid="pdf-preview">PDF preview loaded ({blob.size} bytes)</div>,
}));

const health: HealthResponse = { status: 'ok', version: '1.0', llm_available: false, scanners_available: ['semgrep'] };
const architecture: ArchitectureReport = {
  project: 'sample-app', root: 'C:/sample-app', files_seen: 2, files_mapped: 2, truncated: false,
  nodes: [{ id: 'routes.py', file: 'routes.py', kind: 'entry point', imports: 1, review_signals: 0 }, { id: 'data.py', file: 'data.py', kind: 'data layer', imports: 0, review_signals: 1 }],
  edges: [{ from: 'routes.py', to: 'data.py' }],
  review_candidates: [{ file: 'data.py', line: 8, signal: 'unsafe deserialization', rationale: 'Review untrusted input.' }],
  notice: 'Heuristic review candidates, not confirmed vulnerabilities.',
};
const report: ScanReport = {
  scan_id: 'scan-1', timestamp: '2026-10-21T00:00:00Z', target: 'sample-app',
  summary: { total_raw: 3, after_dedup: 2, critical: 1, high: 0, medium: 1, low: 0 },
  findings: [{ id: 'finding-1', title: 'Unsafe deserialization in data.py', file: 'data.py', line_start: 8, severity: 'CRITICAL', vuln_type: 'INSECURE_DESERIALIZATION', description: 'Untrusted data is deserialized.', confidence: .8, sources: ['semgrep'], risk_score: .9, risk_category: 'CRITICAL', category_source: 'score', category_reason: 'critical', llm_explanation: 'A potentially unsafe deserialization path requires validation.', fix_suggestion: 'Use a safe data format.', business_impact: 'Impact depends on whether an attacker can supply the serialized input.', attack_path: 'UNKNOWN', next_test: 'Use a local test fixture.', verification_status: 'UNCONFIRMED' }],
  executive_summary: 'One review candidate needs validation.', scan_duration_ms: 1200, scanners_used: ['semgrep'], scanner_versions: {},
  owasp_coverage: [{ category_id: 'A03', category_name: 'Injection', coverage: 'Partial', findings_count: 1, notes: 'Static checks only.' }],
  coverage_gaps: [{ category: 'Broken Access Control', status: 'REQUIRES_MANUAL_REVIEW', reason: 'No multi-user runtime tests were run.', recommendation: 'Validate tenant boundaries with authorized test accounts.' }],
};

describe('new project-first workspace', () => {
  afterEach(() => vi.clearAllMocks());

  it('shows the operational status and local project entry point', async () => {
    mocks.health.mockResolvedValue(health);
    render(<App/>);
    expect(await screen.findByText('API online')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /know what puts your business at risk/i })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /project folder path/i })).toBeInTheDocument();
  });

  it('maps import relationships and reports heuristic candidates clearly', async () => {
    mocks.health.mockResolvedValue(health);
    mocks.architecture.mockResolvedValue(architecture);
    render(<App/>);
    await screen.findByText('API online');
    fireEvent.change(screen.getByRole('textbox', { name: /project folder path/i }), { target: { value: 'C:/sample-app' } });
    fireEvent.click(screen.getByRole('button', { name: /map project structure/i }));
    expect(await screen.findByText('A map of your application.')).toBeInTheDocument();
    expect(screen.getByText('unsafe deserialization')).toBeInTheDocument();
    expect(screen.getAllByText(/not confirmed vulnerabilities/i).length).toBeGreaterThan(0);
  });

  it('shows a business-calibrated summary, severity chart and findings after a scan', async () => {
    mocks.health.mockResolvedValue(health);
    mocks.scan.mockResolvedValue(report);
    mocks.pdf.mockResolvedValue(new Blob(['pdf']));
    render(<App/>);
    await screen.findByText('API online');
    fireEvent.change(screen.getByRole('textbox', { name: /project folder path/i }), { target: { value: 'C:/sample-app' } });
    fireEvent.click(screen.getByRole('button', { name: /run security scan/i }));
    expect(await screen.findByText('One review candidate needs validation.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Priority vulnerabilities' })).toBeInTheDocument();
    expect(screen.getByText('Use a safe data format.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Coverage' }));
    expect(screen.getByText('OWASP coverage & open gaps')).toBeInTheDocument();
    expect(screen.getByText(/No multi-user runtime tests were run/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Findings (1)' }));
    expect(screen.getByText('UNCONFIRMED')).toBeInTheDocument();
    expect(screen.getByText('RECOMMENDED FIX')).toBeInTheDocument();
    expect(screen.getByText(/attacker can supply the serialized input/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'PDF report' }));
    expect(await screen.findByTestId('pdf-preview')).toHaveTextContent('PDF preview loaded');
    await waitFor(() => expect(mocks.pdf).toHaveBeenCalled());
  });

  it('passes selected scan depth and LLM preference to the API', async () => {
    mocks.health.mockResolvedValue(health);
    mocks.scan.mockResolvedValue(report);
    render(<App/>);
    await screen.findByText('API online');
    fireEvent.change(screen.getByRole('textbox', { name: /project folder path/i }), { target: { value: 'C:/sample-app' } });
    fireEvent.change(screen.getByLabelText('Scan depth'), { target: { value: 'deep' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /llm explanations/i }));
    fireEvent.click(screen.getByRole('button', { name: /run security scan/i }));
    await waitFor(() => expect(mocks.scan).toHaveBeenCalledWith(expect.objectContaining({ config: { scan_mode: 'deep', llm: { enabled: false } } })));
  });
});
