import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PipelineFlowchart } from './visualization/PipelineFlowchart';
import { AttackSurfaceTree } from './visualization/AttackSurfaceTree';
import { RiskDistributionGraph } from './visualization/RiskDistributionGraph';
import type { ScanReport, EnrichedFinding } from '../types/schemas';

const mockFinding: EnrichedFinding = {
  id: 'f-sql-1',
  title: 'SQL Injection in /api/v1/users',
  file: 'src/api/users.py',
  line_start: 55,
  severity: 'CRITICAL',
  vuln_type: 'SQL_INJECTION',
  description: 'User input in SQL query',
  confidence: 0.95,
  sources: ['semgrep'],
  risk_score: 0.92,
  risk_category: 'CRITICAL',
  category_source: 'score',
  category_reason: 'High CVSS',
  llm_explanation: 'Direct concatenation of request params',
  fix_suggestion: 'Use ORM or parameterized query',
  business_impact: 'Data leak',
  attack_path: 'Attacker queries user records',
  next_test: 'Verify parameter sanitization',
};

const mockReport: ScanReport = {
  scan_id: 'scan-viz-test-1',
  timestamp: new Date().toISOString(),
  target: 'C:\\projects\\demo-app',
  summary: {
    total_raw: 20,
    after_dedup: 5,
    critical: 1,
    high: 2,
    medium: 1,
    low: 1,
  },
  findings: [mockFinding],
  executive_summary: '5 security vulnerabilities detected.',
  scan_duration_ms: 4500,
  scanners_used: ['semgrep'],
  scanner_versions: { semgrep: '1.159.0' },
  coverage_gaps: [],
  owasp_coverage: [
    {
      category_id: 'A05',
      category_name: 'Injection',
      coverage: 'Strong',
      findings_count: 1,
      notes: 'SQL injection detected',
    },
  ],
};

describe('Visualization Components', () => {
  it('renders PipelineFlowchart with real stage metrics and noise reduction', () => {
    render(<PipelineFlowchart report={mockReport} />);

    expect(screen.getByText('PIPELINE FLOW DIAGRAM')).toBeInTheDocument();
    expect(screen.getByText('Target Ingestion')).toBeInTheDocument();
    expect(screen.getByText('20 RAW SIGNALS')).toBeInTheDocument();
    expect(screen.getByText('5 UNIQUE')).toBeInTheDocument();
    expect(screen.getByText('-75.0% NOISE')).toBeInTheDocument();
  });

  it('renders AttackSurfaceTree with hierarchy and triggers selection', () => {
    const onSelect = vi.fn();
    render(
      <AttackSurfaceTree
        target={mockReport.target}
        findings={mockReport.findings}
        selectedFindingId={mockFinding.id}
        onSelectFinding={onSelect}
      />
    );

    expect(screen.getByText('HIERARCHICAL TREE DIAGRAM')).toBeInTheDocument();
    expect(screen.getByText(/\[TARGET ROOT\]/i)).toBeInTheDocument();
    expect(screen.getByText('SQL_INJECTION')).toBeInTheDocument();
    expect(screen.getByText('ATTACK PATH CHAIN DIAGRAM')).toBeInTheDocument();

    // Click on finding node
    fireEvent.click(screen.getByText(/src\/api\/users.py:55/i));
    expect(onSelect).toHaveBeenCalledWith(mockFinding);
  });

  it('renders RiskDistributionGraph with severity and OWASP data', () => {
    render(<RiskDistributionGraph report={mockReport} />);

    expect(screen.getByText('STATISTICAL VISUALIZATION')).toBeInTheDocument();
    expect(screen.getByText('SEVERITY COMPOSITION')).toBeInTheDocument();
    expect(screen.getByText('RISK SCORE SPECTRUM')).toBeInTheDocument();
    expect(screen.getByText('OWASP TOP 10 FREQUENCY')).toBeInTheDocument();
    expect(screen.getByText('A05: Injection')).toBeInTheDocument();
  });
});
