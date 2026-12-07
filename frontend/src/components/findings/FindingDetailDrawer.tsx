import React from 'react';
import type { EnrichedFinding } from '../../types/schemas';
import { StatusChip } from '../ui/StatusChip';

interface FindingDetailDrawerProps {
  finding: EnrichedFinding | null;
  onClose: () => void;
}

export const FindingDetailDrawer: React.FC<FindingDetailDrawerProps> = ({
  finding,
  onClose,
}) => {
  if (!finding) return null;

  // Format code snippet safely with line numbering
  const renderCodeSnippet = (code: string | null | undefined, startLine: number) => {
    if (!code) {
      return (
        <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#999999] text-xs font-mono">
          No code snippet available for this finding.
        </div>
      );
    }

    const lines = code.split('\n');
    return (
      <div className="bg-[#000000] border border-[rgba(255,255,255,0.145)] overflow-x-auto text-xs font-mono py-2">
        {lines.map((lineText, idx) => {
          const currentLineNum = startLine ? startLine + idx : idx + 1;
          const isTargetLine = idx === 0; // First line is usually the match location

          return (
            <div
              key={idx}
              className={`flex items-start px-3 py-0.5 ${
                isTargetLine
                  ? 'bg-[rgba(82,168,255,0.1)] border-l-2 border-[#52a8ff]'
                  : 'hover:bg-[rgba(255,255,255,0.02)]'
              }`}
            >
              <span className="w-10 shrink-0 text-[#999999] text-right select-none pr-3">
                {currentLineNum}
              </span>
              <pre className="text-[#E7E7E7] font-mono whitespace-pre overflow-x-auto leading-relaxed">
                {lineText}
              </pre>
            </div>
          );
        })}
      </div>
    );
  };

  const riskPct = Math.min(Math.max(finding.risk_score * 100, 0), 100);

  return (
    <aside
      className="fixed inset-0 lg:static lg:inset-auto z-50 lg:z-auto w-full lg:w-[540px] xl:w-[600px] shrink-0 bg-[#0a0a0a] border-l border-[rgba(255,255,255,0.145)] flex flex-col h-full lg:h-auto overflow-y-auto"
      aria-label="Finding Details"
    >
      {/* Drawer Header */}
      <div className="p-4 sm:p-5 border-b border-[rgba(255,255,255,0.145)] bg-[#000000] sticky top-0 z-10 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <StatusChip value={finding.severity} />
            <span className="text-[11px] font-mono text-[#999999] uppercase">
              ID: {finding.id.slice(0, 8)}
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#FFFFFF] font-sans leading-snug">
            {finding.title || finding.vuln_type}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-xs font-mono border border-[rgba(255,255,255,0.2)] text-[#999999] hover:text-[#FFFFFF] hover:border-[#FFFFFF] transition-colors rounded-none cursor-pointer"
        >
          [CLOSE ✕]
        </button>
      </div>

      {/* Drawer Body */}
      <div className="p-4 sm:p-6 space-y-6 flex-1 font-mono text-xs">
        {/* Risk Score & Categorization Engine Card */}
        <div className="border border-[rgba(255,255,255,0.145)] bg-[#000000] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[#999999] uppercase tracking-wider text-[11px]">
              RISK SCORE
            </span>
            <span className="text-lg font-bold text-[#FFFFFF]">
              {finding.risk_score.toFixed(2)}
            </span>
          </div>

          {/* Simple horizontal indicator - #52a8ff, no gradient */}
          <div className="w-full bg-[rgba(255,255,255,0.1)] h-2 rounded-none overflow-hidden">
            <div
              className="bg-[#52a8ff] h-full"
              style={{ width: `${riskPct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[rgba(255,255,255,0.08)]">
            <div>
              <div className="text-[10px] text-[#999999] uppercase">CATEGORY</div>
              <div className="text-xs font-semibold text-[#FFFFFF] mt-0.5">
                {finding.risk_category}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#999999] uppercase">CATEGORY SOURCE</div>
              <div className="text-xs text-[#52a8ff] mt-0.5">
                {finding.category_source || 'score'}
              </div>
            </div>
          </div>

          {finding.category_reason && (
            <div className="pt-2 border-t border-[rgba(255,255,255,0.08)] text-[11px]">
              <span className="text-[#999999] uppercase">CATEGORY REASON: </span>
              <span className="text-[#E7E7E7]">{finding.category_reason}</span>
            </div>
          )}
        </div>

        {/* Technical Metadata Grid */}
        <div className="grid grid-cols-2 gap-3 p-3 bg-[#000000] border border-[rgba(255,255,255,0.145)]">
          <div>
            <div className="text-[10px] text-[#999999] uppercase">VULNERABILITY TYPE</div>
            <div className="text-[#FFFFFF] mt-0.5 break-words">{finding.vuln_type}</div>
          </div>
          <div>
            <div className="text-[10px] text-[#999999] uppercase">CONFIDENCE</div>
            <div className="text-[#FFFFFF] mt-0.5">
              {Math.round(finding.confidence * 100)}%
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#999999] uppercase">RULE ID</div>
            <div className="text-[#52a8ff] mt-0.5 break-all text-[11px]">
              {finding.rule_id || '—'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#999999] uppercase">CWE / CVSS</div>
            <div className="text-[#FFFFFF] mt-0.5">
              {finding.cwe_id || '—'} {finding.cvss_score ? `(CVSS ${finding.cvss_score})` : ''}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-[10px] text-[#999999] uppercase">FILE / URL</div>
            <div className="text-[#52a8ff] mt-0.5 break-all">
              {finding.file} {finding.line_start ? `(Line ${finding.line_start}${finding.line_end ? `-${finding.line_end}` : ''})` : ''}
            </div>
          </div>
          <div className="col-span-2">
            <div className="text-[10px] text-[#999999] uppercase">DETECTION SOURCES</div>
            <div className="text-[#E7E7E7] mt-0.5 uppercase">
              {finding.sources?.join(', ') || 'Engine'}
            </div>
          </div>
        </div>

        {/* Description Section */}
        {finding.description && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#999999] mb-1.5">
              DESCRIPTION
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed">
              {finding.description}
            </div>
          </div>
        )}

        {/* Code Snippet Panel */}
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#999999] mb-1.5 flex justify-between">
            <span>CODE SNIPPET</span>
            <span className="text-[10px] text-[#999999]">
              {finding.line_start ? `Line ${finding.line_start}` : ''}
            </span>
          </div>
          {renderCodeSnippet(finding.code_snippet, finding.line_start)}
        </div>

        {/* AI Explanation */}
        {finding.llm_explanation && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#52a8ff] mb-1.5 flex items-center gap-2">
              <span>● AI EXPLANATION</span>
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed font-sans text-xs">
              {finding.llm_explanation}
            </div>
          </div>
        )}

        {/* Fix Suggestion */}
        {finding.fix_suggestion && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#62c073] mb-1.5 flex items-center gap-2">
              <span>✓ FIX RECOMMENDATION</span>
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed font-mono text-xs whitespace-pre-wrap">
              {finding.fix_suggestion}
            </div>
          </div>
        )}

        {/* Business Impact */}
        {finding.business_impact && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#999999] mb-1.5">
              BUSINESS IMPACT
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed font-sans text-xs">
              {finding.business_impact}
            </div>
          </div>
        )}

        {/* Attack Path */}
        {finding.attack_path && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#999999] mb-1.5">
              ATTACK PATH
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed font-sans text-xs">
              {finding.attack_path}
            </div>
          </div>
        )}

        {/* Next Test */}
        {finding.next_test && (
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[#999999] mb-1.5">
              NEXT VALIDATION TEST
            </div>
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)] text-[#E7E7E7] leading-relaxed font-sans text-xs">
              {finding.next_test}
            </div>
          </div>
        )}

        {/* Verification Status & OWASP Category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {finding.verification_status && (
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)]">
              <div className="text-[10px] text-[#999999] uppercase">VERIFICATION STATUS</div>
              <div className="text-xs text-[#FFFFFF] mt-1 font-semibold">
                {finding.verification_status}
              </div>
              {finding.verification_evidence && (
                <div className="text-[11px] text-[#999999] mt-1 break-words">
                  {finding.verification_evidence}
                </div>
              )}
            </div>
          )}

          {finding.owasp_category && (
            <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.1)]">
              <div className="text-[10px] text-[#999999] uppercase">OWASP CATEGORY</div>
              <div className="text-xs text-[#FFFFFF] mt-1">
                {finding.owasp_category}
              </div>
              {finding.owasp_coverage && (
                <div className="text-[11px] text-[#52a8ff] mt-1">
                  Coverage: {finding.owasp_coverage}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
