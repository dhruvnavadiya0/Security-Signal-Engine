import React, { useState } from 'react';
import type { EnrichedFinding, Severity } from '../../types/schemas';
import { StatusChip } from '../ui/StatusChip';

interface FindingsTableProps {
  findings: EnrichedFinding[];
  selectedFindingId: string | null;
  onSelectFinding: (finding: EnrichedFinding) => void;
}

export const FindingsTable: React.FC<FindingsTableProps> = ({
  findings,
  selectedFindingId,
  onSelectFinding,
}) => {
  const [filterSeverity, setFilterSeverity] = useState<Severity | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = findings.filter((f) => {
    if (filterSeverity !== 'ALL' && f.severity !== filterSeverity) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (f.title || '').toLowerCase().includes(q);
      const matchFile = (f.file || '').toLowerCase().includes(q);
      const matchType = (f.vuln_type || '').toLowerCase().includes(q);
      const matchDesc = (f.description || '').toLowerCase().includes(q);
      const matchRule = (f.rule_id || '').toLowerCase().includes(q);
      return matchTitle || matchFile || matchType || matchDesc || matchRule;
    }
    return true;
  });

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] flex flex-col">
      {/* Table Toolbar */}
      <div className="p-4 border-b border-[rgba(255,255,255,0.145)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Severity Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1">
          {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => {
            const count =
              lvl === 'ALL'
                ? findings.length
                : findings.filter((f) => f.severity === lvl).length;
            const active = filterSeverity === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterSeverity(lvl)}
                className={`px-2.5 py-1 text-xs font-mono uppercase tracking-wider rounded-none border transition-colors ${
                  active
                    ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                    : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF] bg-[#000000]'
                }`}
              >
                {lvl} ({count})
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="w-full sm:w-64">
          <input
            type="text"
            placeholder="Filter title, file, rule ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-1.5 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
          />
        </div>
      </div>

      {/* Table Container - horizontally scrollable for mobile */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono min-w-[750px]">
          <thead className="bg-[#000000] text-[#999999] border-b border-[rgba(255,255,255,0.145)] uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-4 w-28">SEVERITY</th>
              <th className="py-3 px-4">TITLE</th>
              <th className="py-3 px-4 w-36">TYPE</th>
              <th className="py-3 px-4 w-48">FILE / URL</th>
              <th className="py-3 px-4 w-16 text-right">LINE</th>
              <th className="py-3 px-4 w-20 text-right">RISK</th>
              <th className="py-3 px-4 w-20 text-right">CONFIDENCE</th>
              <th className="py-3 px-4 w-24">SOURCE</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(255,255,255,0.06)]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-[#999999] font-mono">
                  No findings matching current filters.
                </td>
              </tr>
            ) : (
              filtered.map((finding) => {
                const isSelected = selectedFindingId === finding.id;
                const fileDisplay = finding.file.replace(/\\/g, '/');

                return (
                  <tr
                    key={finding.id}
                    onClick={() => onSelectFinding(finding)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[rgba(82,168,255,0.08)] border-l-2 border-l-[#52a8ff]'
                        : 'hover:bg-[rgba(255,255,255,0.03)]'
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusChip value={finding.severity} />
                    </td>
                    <td className="py-3 px-4 text-[#FFFFFF] font-medium font-sans max-w-xs truncate">
                      {finding.title || finding.vuln_type}
                    </td>
                    <td className="py-3 px-4 text-[#E7E7E7] text-[11px] truncate">
                      {finding.vuln_type}
                    </td>
                    <td className="py-3 px-4 text-[#52a8ff] text-[11px] max-w-[200px] truncate" title={fileDisplay}>
                      {fileDisplay}
                    </td>
                    <td className="py-3 px-4 text-[#999999] text-right">
                      {finding.line_start || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-[#FFFFFF]">
                      {finding.risk_score.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right text-[#999999]">
                      {Math.round(finding.confidence * 100)}%
                    </td>
                    <td className="py-3 px-4 text-[#E7E7E7] text-[11px] uppercase">
                      {finding.sources && finding.sources.length > 0
                        ? finding.sources.join(', ')
                        : 'engine'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer info */}
      <div className="p-3 border-t border-[rgba(255,255,255,0.1)] text-[11px] font-mono text-[#999999] flex justify-between items-center">
        <span>
          Showing {filtered.length} of {findings.length} findings
        </span>
        <span className="text-[10px] uppercase">
          Select row to inspect technical details
        </span>
      </div>
    </div>
  );
};
