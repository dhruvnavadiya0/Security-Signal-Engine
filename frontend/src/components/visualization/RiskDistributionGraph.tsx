import React from 'react';
import type { ScanReport } from '../../types/schemas';

interface RiskDistributionGraphProps {
  report: ScanReport;
}

export const RiskDistributionGraph: React.FC<RiskDistributionGraphProps> = ({ report }) => {
  const { summary, findings, owasp_coverage = [] } = report;
  const totalFindings = findings.length || 1;

  // Severity Distribution data
  const severityData = [
    { label: 'CRITICAL', count: summary.critical, color: '#FFFFFF', bg: 'bg-[#FFFFFF]' },
    { label: 'HIGH', count: summary.high, color: '#E7E7E7', bg: 'bg-[#E7E7E7]' },
    { label: 'MEDIUM', count: summary.medium, color: '#999999', bg: 'bg-[#999999]' },
    { label: 'LOW', count: summary.low, color: '#52a8ff', bg: 'bg-[#52a8ff]' },
  ];

  // Risk Score Ranges
  const scoreBuckets = [
    { range: '0.75 – 1.00 (Critical)', count: findings.filter((f) => f.risk_score >= 0.75).length },
    { range: '0.55 – 0.74 (High)', count: findings.filter((f) => f.risk_score >= 0.55 && f.risk_score < 0.75).length },
    { range: '0.40 – 0.54 (Medium)', count: findings.filter((f) => f.risk_score >= 0.40 && f.risk_score < 0.55).length },
    { range: '0.00 – 0.39 (Low)', count: findings.filter((f) => f.risk_score < 0.40).length },
  ];
  const maxBucketCount = Math.max(...scoreBuckets.map((b) => b.count), 1);

  // Active OWASP categories with findings
  const activeOwasp = owasp_coverage.filter((o) => o.findings_count > 0);
  const maxOwaspCount = Math.max(...activeOwasp.map((o) => o.findings_count), 1);

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[rgba(255,255,255,0.145)] gap-2">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-[#52a8ff] uppercase block">
            STATISTICAL VISUALIZATION
          </span>
          <h3 className="text-base font-semibold text-[#FFFFFF] font-sans">
            Risk & Threat Distribution Graphs
          </h3>
        </div>
        <div className="text-xs font-mono text-[#999999]">
          Total Evaluated Signals: <span className="text-[#FFFFFF]">{findings.length}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Graph 1: Severity Ratio Horizontal Stack Bar */}
        <div className="bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono text-[#999999] uppercase tracking-wider mb-2">
              SEVERITY COMPOSITION
            </div>
            <div className="text-xs font-semibold text-[#FFFFFF] mb-3">
              Distribution Across Threat Tiers
            </div>

            {/* Stacked bar */}
            <div className="h-4 w-full bg-[rgba(255,255,255,0.05)] flex overflow-hidden border border-[rgba(255,255,255,0.1)] mb-4">
              {severityData.map((s) => {
                const pct = (s.count / totalFindings) * 100;
                if (pct === 0) return null;
                return (
                  <div
                    key={s.label}
                    style={{ width: `${pct}%` }}
                    className={`${s.bg} h-full transition-all`}
                    title={`${s.label}: ${s.count} (${pct.toFixed(1)}%)`}
                  />
                );
              })}
            </div>

            {/* Legend list */}
            <div className="space-y-2 font-mono text-xs">
              {severityData.map((s) => (
                <div key={s.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 inline-block ${s.bg}`} />
                    <span className="text-[#E7E7E7]">{s.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#FFFFFF] font-medium">{s.count}</span>
                    <span className="text-[#999999] text-[10px]">
                      ({((s.count / totalFindings) * 100).toFixed(0)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Graph 2: Risk Score Histogram Spectrum */}
        <div className="bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono text-[#999999] uppercase tracking-wider mb-2">
              RISK SCORE SPECTRUM
            </div>
            <div className="text-xs font-semibold text-[#FFFFFF] mb-3">
              Computed Risk Score Distribution
            </div>

            <div className="space-y-3 font-mono text-xs">
              {scoreBuckets.map((bucket) => {
                const pct = (bucket.count / maxBucketCount) * 100;
                return (
                  <div key={bucket.range} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#999999]">{bucket.range}</span>
                      <span className="text-[#FFFFFF] font-medium">{bucket.count}</span>
                    </div>
                    <div className="h-2 w-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full bg-[#52a8ff] transition-all"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-[10px] font-mono text-[#999999] mt-3 pt-2 border-t border-[rgba(255,255,255,0.08)]">
            Computed by dynamic multi-factor risk engine.
          </div>
        </div>

        {/* Graph 3: OWASP Top 10 Breakdown */}
        <div className="bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 flex flex-col justify-between md:col-span-2 lg:col-span-1">
          <div>
            <div className="text-[10px] font-mono text-[#999999] uppercase tracking-wider mb-2">
              OWASP TOP 10 FREQUENCY
            </div>
            <div className="text-xs font-semibold text-[#FFFFFF] mb-3">
              Findings per OWASP Category
            </div>

            {activeOwasp.length === 0 ? (
              <div className="py-6 text-center text-[#999999] font-mono text-xs">
                No OWASP categories triggered.
              </div>
            ) : (
              <div className="space-y-2.5 font-mono text-xs">
                {activeOwasp.map((cat) => {
                  const pct = (cat.findings_count / maxOwaspCount) * 100;
                  return (
                    <div key={cat.category_id} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#52a8ff]">{cat.category_id}: {cat.category_name}</span>
                        <span className="text-[#FFFFFF] font-medium">{cat.findings_count}</span>
                      </div>
                      <div className="h-1.5 w-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full bg-[#62c073] transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="text-[10px] font-mono text-[#999999] mt-3 pt-2 border-t border-[rgba(255,255,255,0.08)]">
            Mapped per OWASP Top 10:2025 specification.
          </div>
        </div>
      </div>
    </div>
  );
};
