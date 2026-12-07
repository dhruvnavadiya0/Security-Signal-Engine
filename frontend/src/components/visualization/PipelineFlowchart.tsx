import React from 'react';
import type { ScanReport } from '../../types/schemas';

interface PipelineFlowchartProps {
  report: ScanReport;
}

export const PipelineFlowchart: React.FC<PipelineFlowchartProps> = ({ report }) => {
  const { summary, scanners_used, scan_duration_ms, target } = report;
  const reductionPct =
    summary.total_raw > 0
      ? (((summary.total_raw - summary.after_dedup) / summary.total_raw) * 100).toFixed(1)
      : '0.0';

  const stages = [
    {
      id: 'STAGE 1',
      title: 'Target Ingestion',
      subtitle: target.startsWith('http') ? 'Live Web Target' : 'Local Codebase',
      metric: target.split(/[\\/]/).pop() || target,
      badge: 'VERIFIED',
    },
    {
      id: 'STAGE 2',
      title: 'Scanner Dispatch',
      subtitle: scanners_used.join(', ') || 'builtin',
      metric: `${summary.total_raw} RAW SIGNALS`,
      badge: 'SAST / DAST',
    },
    {
      id: 'STAGE 3',
      title: 'Deduplication',
      subtitle: 'Cluster & Collapse',
      metric: `${summary.after_dedup} UNIQUE`,
      badge: `-${reductionPct}% NOISE`,
      highlight: true,
    },
    {
      id: 'STAGE 4',
      title: 'Risk Scoring Engine',
      subtitle: 'Contextual Multi-factor',
      metric: `${summary.critical}C / ${summary.high}H / ${summary.medium}M / ${summary.low}L`,
      badge: 'CVSS + CONTEXT',
    },
    {
      id: 'STAGE 5',
      title: 'LLM Intelligence',
      subtitle: report.executive_summary.includes('fallback') || !report.executive_summary.includes('AI') ? 'Deterministic Fallback' : 'Ollama Enriched',
      metric: `${summary.after_dedup} ENRICHED`,
      badge: 'ANALYSIS READY',
    },
    {
      id: 'STAGE 6',
      title: 'Artifact Assembly',
      subtitle: `${(scan_duration_ms / 1000).toFixed(2)}s duration`,
      metric: 'PDF & JSON/SARIF',
      badge: 'STORED',
    },
  ];

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[rgba(255,255,255,0.145)] gap-2">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-[#52a8ff] uppercase block">
            PIPELINE FLOW DIAGRAM
          </span>
          <h3 className="text-base font-semibold text-[#FFFFFF] font-sans">
            Authoritative Engine Processing Sequence
          </h3>
        </div>
        <div className="text-xs font-mono text-[#999999]">
          Total Pipeline Latency: <span className="text-[#FFFFFF]">{(scan_duration_ms / 1000).toFixed(2)}s</span>
        </div>
      </div>

      {/* Horizontal Flowchart (wraps or scrolls on smaller displays) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-2 relative">
        {stages.map((stage, idx) => (
          <div key={stage.id} className="relative flex flex-col">
            <div
              className={`p-3.5 border bg-[#000000] flex flex-col justify-between h-full transition-colors ${
                stage.highlight
                  ? 'border-[#52a8ff] bg-[rgba(82,168,255,0.03)]'
                  : 'border-[rgba(255,255,255,0.145)] hover:border-[rgba(255,255,255,0.3)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span className="text-[10px] font-mono text-[#999999] tracking-wider uppercase">
                    {stage.id}
                  </span>
                  <span className="text-[9px] font-mono border border-[rgba(255,255,255,0.15)] text-[#E7E7E7] px-1.5 py-0.2 uppercase rounded-full">
                    {stage.badge}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#FFFFFF] font-sans">
                  {stage.title}
                </div>
                <div className="text-[11px] font-mono text-[#999999] mt-0.5 truncate" title={stage.subtitle}>
                  {stage.subtitle}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-[rgba(255,255,255,0.08)]">
                <div className="text-xs font-mono font-medium text-[#52a8ff] truncate" title={stage.metric}>
                  {stage.metric}
                </div>
              </div>
            </div>

            {/* Connecting arrow indicator for large screens */}
            {idx < stages.length - 1 && (
              <div className="hidden lg:flex absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#52a8ff] pointer-events-none select-none text-xs font-mono">
                →
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
