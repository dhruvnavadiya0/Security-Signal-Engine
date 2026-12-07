import React, { useState } from 'react';
import type { CoverageGap, OWASPCoverageSummary } from '../../types/schemas';

interface OwaspCoveragePanelProps {
  coverageGaps?: CoverageGap[];
  owaspCoverage?: OWASPCoverageSummary[];
}

export const OwaspCoveragePanel: React.FC<OwaspCoveragePanelProps> = ({
  coverageGaps = [],
  owaspCoverage = [],
}) => {
  const [activeTab, setActiveTab] = useState<'OWASP' | 'GAPS'>('OWASP');

  if (coverageGaps.length === 0 && owaspCoverage.length === 0) {
    return null;
  }

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.145)] pb-4 mb-4">
        <div>
          <span className="text-[11px] font-mono text-[#999999] uppercase tracking-wider block">
            ASSESSMENT RIGOR & COVERAGE
          </span>
          <h3 className="text-sm sm:text-base font-semibold text-[#FFFFFF] font-sans">
            OWASP Top 10 Coverage Matrix & Honest Assessment Gaps
          </h3>
        </div>

        <div className="flex items-center gap-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('OWASP')}
            className={`px-3 py-1.5 uppercase tracking-wider border rounded-none transition-colors ${
              activeTab === 'OWASP'
                ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF]'
            }`}
          >
            OWASP TOP 10 ({owaspCoverage.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GAPS')}
            className={`px-3 py-1.5 uppercase tracking-wider border rounded-none transition-colors ${
              activeTab === 'GAPS'
                ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF]'
            }`}
          >
            COVERAGE GAPS ({coverageGaps.length})
          </button>
        </div>
      </div>

      {activeTab === 'OWASP' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono min-w-[650px]">
            <thead className="bg-[#000000] text-[#999999] border-b border-[rgba(255,255,255,0.1)] uppercase text-[10px]">
              <tr>
                <th className="py-2.5 px-3 w-16">ID</th>
                <th className="py-2.5 px-3">CATEGORY NAME</th>
                <th className="py-2.5 px-3 w-32">COVERAGE</th>
                <th className="py-2.5 px-3 w-20 text-right">FINDINGS</th>
                <th className="py-2.5 px-3">ASSESSMENT LIMITATION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(255,255,255,0.06)]">
              {owaspCoverage.map((item) => (
                <tr key={item.category_id} className="hover:bg-[rgba(255,255,255,0.02)]">
                  <td className="py-2.5 px-3 font-semibold text-[#52a8ff]">
                    {item.category_id}
                  </td>
                  <td className="py-2.5 px-3 text-[#FFFFFF]">
                    {item.category_name}
                  </td>
                  <td className="py-2.5 px-3 text-[#E7E7E7]">
                    {item.coverage}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#FFFFFF] font-medium">
                    {item.findings_count}
                  </td>
                  <td className="py-2.5 px-3 text-[#999999] text-[11px]">
                    {item.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {coverageGaps.map((gap, idx) => (
            <div
              key={idx}
              className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] font-mono text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[#FFFFFF] font-semibold">{gap.category}</span>
                <span className="text-[10px] text-[#ededed] border border-[rgba(255,255,255,0.2)] px-2 py-0.5 uppercase">
                  {gap.status}
                </span>
              </div>
              <div className="text-[#999999] text-[11px] leading-relaxed">
                <span className="text-[#E7E7E7]">Reason: </span>
                {gap.reason}
              </div>
              {gap.recommendation && (
                <div className="text-[#52a8ff] text-[11px] leading-relaxed">
                  <span className="text-[#E7E7E7]">Remediation: </span>
                  {gap.recommendation}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
