import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { apiClient, ApiError } from './client';
import type { HealthResponse, ScanReport } from '../types/schemas';

describe('apiClient', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('fetches health status correctly', async () => {
    const mockHealth: HealthResponse = {
      status: 'ok',
      version: '1.0.0',
      llm_available: true,
      scanners_available: ['semgrep'],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockHealth,
    } as unknown as Response);

    const res = await apiClient.getHealth();
    expect(res.status).toBe('ok');
    expect(res.llm_available).toBe(true);
    expect(res.scanners_available).toContain('semgrep');
  });

  it('triggers a scan and captures returned scan_id and findings', async () => {
    const mockReport: Partial<ScanReport> = {
      scan_id: 'test-scan-1234',
      target: 'http://example.com',
      summary: {
        total_raw: 10,
        after_dedup: 4,
        critical: 1,
        high: 1,
        medium: 1,
        low: 1,
      },
      findings: [
        {
          id: 'find-1',
          title: 'SQL Injection in /api/login',
          file: 'http://example.com/api/login',
          line_start: 1,
          severity: 'CRITICAL',
          vuln_type: 'SQL_INJECTION',
          description: 'Vulnerable query parameter',
          confidence: 0.95,
          sources: ['url_scanner'],
          risk_score: 0.92,
          risk_category: 'CRITICAL',
          category_source: 'score',
          category_reason: 'High CVSS',
          llm_explanation: 'User input concatenated into SQL query.',
          fix_suggestion: 'Use parameterized queries.',
          business_impact: 'Data exfiltration possible.',
          attack_path: 'Attacker injects UNION SELECT',
          next_test: 'Test blind time delay payload',
        },
      ],
      executive_summary: 'Critical vulnerability detected.',
      scan_duration_ms: 1200,
      scanners_used: ['url_scanner'],
      scanner_versions: {},
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockReport,
    } as unknown as Response);

    const report = await apiClient.triggerScan({
      target: 'http://example.com',
      config: { scan_mode: 'quick' },
    });

    expect(report.scan_id).toBe('test-scan-1234');
    expect(report.summary.total_raw).toBe(10);
    expect(report.findings.length).toBe(1);
    expect(report.findings[0].severity).toBe('CRITICAL');
  });

  it('handles backend 400 error cleanly', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      json: async () => ({ detail: 'Target path does not exist: /invalid' }),
    } as unknown as Response);

    await expect(
      apiClient.triggerScan({ target: '/invalid' })
    ).rejects.toThrow('TARGET INVALID: Target path does not exist: /invalid');
  });

  it('handles backend 500 error cleanly', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => ({ detail: 'Pipeline failure during execution' }),
    } as unknown as Response);

    await expect(
      apiClient.triggerScan({ target: './my-project' })
    ).rejects.toThrow('ENGINE ERROR: Pipeline failure during execution');
  });

  it('handles network connection failure gracefully', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    await expect(apiClient.getHealth()).rejects.toThrow(ApiError);
  });

  it('downloads PDF report blob from /api/v1/scan/{id}/report', async () => {
    const mockBlob = new Blob(['%PDF-1.4 test content'], { type: 'application/pdf' });
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => mockBlob,
    } as unknown as Response);

    const blob = await apiClient.downloadReportPdf('test-scan-123');
    expect(blob.type).toBe('application/pdf');
  });

  it('uses the same-origin PDF route so the development proxy can serve it', () => {
    expect(apiClient.getReportPdfUrl('test-scan-123')).toBe('/api/v1/scan/test-scan-123/report');
  });
});
