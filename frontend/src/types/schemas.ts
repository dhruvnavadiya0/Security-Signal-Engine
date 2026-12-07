export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';

export type RiskCategory = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface EnrichedFinding {
  id: string;
  title: string;
  file: string;
  line_start: number;
  line_end?: number | null;
  severity: Severity;
  vuln_type: string;
  description: string;
  rule_id?: string | null;
  confidence: number;
  cwe_id?: string | null;
  cvss_score?: number | null;
  code_snippet?: string | null;
  sources: string[];
  risk_score: number;
  risk_category: RiskCategory;
  category_source: string;
  category_reason: string;
  llm_explanation: string;
  fix_suggestion: string;
  business_impact: string;
  attack_path: string;
  next_test: string;
  verification_status?: string;
  verification_evidence?: string;
  owasp_category?: string;
  owasp_coverage?: string;
  raw?: Record<string, unknown>;
}

export interface ScanSummary {
  total_raw: number;
  after_dedup: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface CoverageGap {
  category: string;
  status: string;
  reason: string;
  recommendation: string;
}

export interface OWASPCoverageSummary {
  category_id: string;
  category_name: string;
  coverage: string;
  findings_count: number;
  notes: string;
}

export interface ScanReport {
  scan_id: string;
  timestamp: string;
  target: string;
  summary: ScanSummary;
  findings: EnrichedFinding[];
  executive_summary: string;
  scan_duration_ms: number;
  report_path?: string | null;
  scanners_used: string[];
  scanner_versions: Record<string, string>;
  coverage_gaps?: CoverageGap[];
  owasp_coverage?: OWASPCoverageSummary[];
  scan_completeness?: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  llm_available: boolean;
  scanners_available: string[];
}

export interface ArchitectureNode { id: string; file: string; kind: string; imports: number; review_signals: number }
export interface ArchitectureEdge { from: string; to: string }
export interface ArchitectureCandidate { file: string; line: number; signal: string; rationale: string }
export interface ArchitectureReport {
  project: string; root: string; files_seen: number; files_mapped: number; truncated: boolean;
  nodes: ArchitectureNode[]; edges: ArchitectureEdge[]; review_candidates: ArchitectureCandidate[]; notice: string;
}

export interface WorkspaceUploadResponse {
  workspace_id: string;
  project_name: string;
  target_path: string;
  file_count: number;
}

export interface VerifyPathResponse {
  valid: boolean;
  target_path: string;
  project_name: string;
  is_dir: boolean;
}

export interface ScanConfigOverrides {
  scan_mode?: 'quick' | 'standard' | 'deep';
  scope_mode?: 'auto' | 'diff' | 'full';
  fail_on?: 'critical' | 'high' | 'medium' | 'low' | null;
  instruction?: string;
  max_budget?: number | null;
  max_turns?: number;
  pentest_model?: string;
  llm?: {
    enabled?: boolean;
    model?: string;
    base_url?: string;
  };
  [key: string]: unknown;
}

export interface ScanRequest {
  target: string;
  config?: ScanConfigOverrides;
}

export interface SessionScanRecord {
  scan_id: string;
  target: string;
  target_type: 'PROJECT' | 'WEBSITE';
  timestamp: string;
  status: 'COMPLETED' | 'FAILED' | 'RUNNING';
  findings_count: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  duration_ms: number;
  report?: ScanReport;
}
