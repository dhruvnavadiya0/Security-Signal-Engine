import React, { useState } from 'react';
import type { EnrichedFinding } from '../../types/schemas';
import { StatusChip } from '../ui/StatusChip';

interface AttackSurfaceTreeProps {
  target: string;
  findings: EnrichedFinding[];
  selectedFindingId: string | null;
  onSelectFinding: (finding: EnrichedFinding) => void;
}

export const AttackSurfaceTree: React.FC<AttackSurfaceTreeProps> = ({
  target,
  findings,
  selectedFindingId,
  onSelectFinding,
}) => {
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Group findings by vulnerability type
  const groupedByType = findings.reduce<Record<string, EnrichedFinding[]>>((acc, f) => {
    const key = f.vuln_type || 'OTHER';
    if (!acc[key]) acc[key] = [];
    acc[key].push(f);
    return acc;
  }, {});

  const toggleCategory = (cat: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [cat]: prev[cat] === false ? true : false, // Default is expanded
    }));
  };

  const selectedFinding = findings.find((f) => f.id === selectedFindingId) || findings[0];

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[rgba(255,255,255,0.145)] gap-2">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-[#52a8ff] uppercase block">
            HIERARCHICAL TREE DIAGRAM
          </span>
          <h3 className="text-base font-semibold text-[#FFFFFF] font-sans">
            Attack Surface Vulnerability Tree
          </h3>
        </div>
        <div className="text-xs font-mono text-[#999999]">
          {Object.keys(groupedByType).length} Vulnerability Classes | {findings.length} Total Endpoints
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Tree Structure */}
        <div className="lg:col-span-7 bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 font-mono text-xs overflow-x-auto max-h-[500px] overflow-y-auto">
          {/* Root Node: Target */}
          <div className="flex items-center gap-2 text-[#FFFFFF] font-semibold pb-2 border-b border-[rgba(255,255,255,0.1)]">
            <span className="text-[#52a8ff]">▼ [TARGET ROOT]</span>
            <span className="break-all">{target}</span>
          </div>

          {/* Category Branches */}
          <div className="pl-4 pt-2 space-y-2">
            {Object.entries(groupedByType).map(([vulnType, items]) => {
              const isExpanded = expandedCategories[vulnType] !== false; // default open
              const maxSeverity = items.reduce(
                (prev, curr) => (curr.severity === 'CRITICAL' ? curr : prev),
                items[0]
              ).severity;

              return (
                <div key={vulnType} className="border-l border-[rgba(255,255,255,0.15)] pl-3 py-1">
                  {/* Category Node */}
                  <div
                    onClick={() => toggleCategory(vulnType)}
                    className="flex items-center justify-between gap-2 cursor-pointer hover:text-[#52a8ff] text-[#E7E7E7] font-medium py-1 select-none"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#999999]">{isExpanded ? '▼' : '►'}</span>
                      <span className="uppercase">{vulnType}</span>
                      <span className="text-[#999999] text-[11px]">({items.length})</span>
                    </div>
                    <StatusChip value={maxSeverity} />
                  </div>

                  {/* Leaf Findings */}
                  {isExpanded && (
                    <div className="pl-4 pt-1 space-y-1.5 border-l border-dashed border-[rgba(255,255,255,0.1)] ml-1">
                      {items.map((finding) => {
                        const isSelected = selectedFindingId === finding.id;
                        const shortFile = finding.file.replace(/\\/g, '/');

                        return (
                          <div
                            key={finding.id}
                            onClick={() => onSelectFinding(finding)}
                            className={`p-2 border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              isSelected
                                ? 'border-[#52a8ff] bg-[rgba(82,168,255,0.08)] text-[#FFFFFF]'
                                : 'border-[rgba(255,255,255,0.08)] bg-[#0a0a0a] text-[#E7E7E7] hover:border-[rgba(255,255,255,0.3)]'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#999999] shrink-0">└─</span>
                              <span className="truncate text-xs font-sans font-medium" title={finding.title}>
                                {finding.title || finding.vuln_type}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 text-[11px]">
                              <span className="text-[#52a8ff] truncate max-w-[150px]" title={shortFile}>
                                {shortFile}:{finding.line_start}
                              </span>
                              <span className="text-[#999999] font-mono">
                                [{finding.risk_score.toFixed(2)}]
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Finding Attack Path Diagram */}
        <div className="lg:col-span-5 bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono text-[#52a8ff] uppercase tracking-wider mb-2">
              ATTACK PATH CHAIN DIAGRAM
            </div>
            <div className="text-sm font-semibold text-[#FFFFFF] font-sans mb-3">
              {selectedFinding?.title || 'Selected Threat Vector'}
            </div>

            {/* Attack Chain Stages */}
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a]">
                <div className="text-[10px] text-[#999999] uppercase mb-1">
                  1. THREAT ENTRY VECTOR
                </div>
                <div className="text-[#E7E7E7]">
                  {selectedFinding?.vuln_type.replace(/_/g, ' ')} identified via{' '}
                  <span className="text-[#52a8ff]">{selectedFinding?.sources.join(', ') || 'Engine'}</span>
                </div>
              </div>

              <div className="text-center text-[#52a8ff] text-xs">▼</div>

              <div className="p-3 border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a]">
                <div className="text-[10px] text-[#999999] uppercase mb-1">
                  2. VULNERABLE COMPONENT / SINK
                </div>
                <div className="text-[#FFFFFF] break-all">
                  {selectedFinding?.file} (Line {selectedFinding?.line_start || 0})
                </div>
                {selectedFinding?.rule_id && (
                  <div className="text-[10px] text-[#999999] mt-1 break-all">
                    Rule ID: {selectedFinding.rule_id}
                  </div>
                )}
              </div>

              <div className="text-center text-[#52a8ff] text-xs">▼</div>

              <div className="p-3 border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a]">
                <div className="text-[10px] text-[#999999] uppercase mb-1">
                  3. EXPLOITATION & BUSINESS IMPACT
                </div>
                <div className="text-[#E7E7E7] font-sans text-[11px] leading-relaxed">
                  {selectedFinding?.attack_path || selectedFinding?.business_impact || selectedFinding?.description}
                </div>
              </div>

              <div className="text-center text-[#52a8ff] text-xs">▼</div>

              <div className="p-3 border border-[#62c073] bg-[rgba(98,192,115,0.04)]">
                <div className="text-[10px] text-[#62c073] uppercase mb-1">
                  4. REMEDIATION & NEXT TEST
                </div>
                <div className="text-[#E7E7E7] text-[11px] leading-relaxed">
                  {selectedFinding?.next_test || selectedFinding?.fix_suggestion || 'Review code snippet for sanitization.'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[rgba(255,255,255,0.1)] text-[10px] font-mono text-[#999999]">
            Click any node on the tree to inspect its chain.
          </div>
        </div>
      </div>
    </div>
  );
};
