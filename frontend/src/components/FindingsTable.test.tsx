import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FindingsTable } from './findings/FindingsTable';
import type { EnrichedFinding } from '../types/schemas';

const mockFindings: EnrichedFinding[] = [
  {
    id: 'f1',
    title: 'Hardcoded Secret Key',
    file: 'src/config.py',
    line_start: 42,
    severity: 'CRITICAL',
    vuln_type: 'HARDCODED_SECRET',
    description: 'Found high-entropy AWS secret string',
    confidence: 0.9,
    sources: ['semgrep'],
    risk_score: 0.88,
    risk_category: 'CRITICAL',
    category_source: 'score',
    category_reason: 'High confidence secret detection',
    llm_explanation: 'API key hardcoded in source repository',
    fix_suggestion: 'Load secrets from environment variable',
    business_impact: 'Account takeover risk',
    attack_path: 'Attacker reads repo and extracts key',
    next_test: 'Verify whether key has active IAM permissions',
  },
  {
    id: 'f2',
    title: 'Missing CSP Header',
    file: 'https://example.com',
    line_start: 0,
    severity: 'LOW',
    vuln_type: 'MISSING_HEADER',
    description: 'Content-Security-Policy header is missing',
    confidence: 1.0,
    sources: ['url_scanner'],
    risk_score: 0.25,
    risk_category: 'LOW',
    category_source: 'score',
    category_reason: 'Low impact missing header',
    llm_explanation: 'Browsers will not enforce strict script origins',
    fix_suggestion: 'Add Content-Security-Policy header to web server',
    business_impact: 'Increased vulnerability to XSS',
    attack_path: 'Cross-site scripting injection if input reflected',
    next_test: 'Check if script injection payload executes',
  },
];

describe('FindingsTable Component', () => {
  it('renders all findings columns correctly', () => {
    const onSelect = vi.fn();
    render(
      <FindingsTable
        findings={mockFindings}
        selectedFindingId={null}
        onSelectFinding={onSelect}
      />
    );

    expect(screen.getByText('Hardcoded Secret Key')).toBeInTheDocument();
    expect(screen.getByText('Missing CSP Header')).toBeInTheDocument();
    expect(screen.getByText('HARDCODED_SECRET')).toBeInTheDocument();
    expect(screen.getByText('src/config.py')).toBeInTheDocument();
    expect(screen.getByText('0.88')).toBeInTheDocument();
    expect(screen.getByText('CRITICAL')).toBeInTheDocument();
  });

  it('filters findings by severity correctly', () => {
    const onSelect = vi.fn();
    render(
      <FindingsTable
        findings={mockFindings}
        selectedFindingId={null}
        onSelectFinding={onSelect}
      />
    );

    // Click on CRITICAL filter tab
    const criticalBtn = screen.getByRole('button', { name: /CRITICAL/i });
    fireEvent.click(criticalBtn);

    expect(screen.getByText('Hardcoded Secret Key')).toBeInTheDocument();
    expect(screen.queryByText('Missing CSP Header')).not.toBeInTheDocument();
  });

  it('filters findings by search query', () => {
    const onSelect = vi.fn();
    render(
      <FindingsTable
        findings={mockFindings}
        selectedFindingId={null}
        onSelectFinding={onSelect}
      />
    );

    const input = screen.getByPlaceholderText(/Filter title, file, rule ID/i);
    fireEvent.change(input, { target: { value: 'config.py' } });

    expect(screen.getByText('Hardcoded Secret Key')).toBeInTheDocument();
    expect(screen.queryByText('Missing CSP Header')).not.toBeInTheDocument();
  });

  it('fires onSelectFinding when a row is clicked', () => {
    const onSelect = vi.fn();
    render(
      <FindingsTable
        findings={mockFindings}
        selectedFindingId={null}
        onSelectFinding={onSelect}
      />
    );

    fireEvent.click(screen.getByText('Hardcoded Secret Key'));
    expect(onSelect).toHaveBeenCalledWith(mockFindings[0]);
  });
});
