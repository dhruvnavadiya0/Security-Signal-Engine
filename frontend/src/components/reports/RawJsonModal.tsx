import React, { useState } from 'react';
import type { ScanReport } from '../../types/schemas';

interface RawJsonModalProps {
  report: ScanReport | null;
  isOpen: boolean;
  onClose: () => void;
}

export const RawJsonModal: React.FC<RawJsonModalProps> = ({
  report,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !report) return null;

  const jsonString = JSON.stringify(report, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scan_${report.scan_id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.85)] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#0a0a0a] border border-[rgba(255,255,255,0.145)] w-full max-w-4xl max-h-[85vh] flex flex-col rounded-none">
        {/* Modal Header */}
        <div className="p-4 border-b border-[rgba(255,255,255,0.145)] bg-[#000000] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[#FFFFFF] font-semibold">
              RAW SCAN REPORT JSON
            </span>
            <span className="text-[11px] font-mono text-[#999999]">
              SCAN ID: {report.scan_id}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1 text-xs font-mono uppercase tracking-wider border border-[rgba(255,255,255,0.2)] text-[#FFFFFF] hover:border-[#52a8ff] hover:text-[#52a8ff] transition-colors rounded-none cursor-pointer"
            >
              {copied ? '[COPIED ✓]' : '[COPY JSON]'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 py-1 text-xs font-mono uppercase tracking-wider border border-[rgba(255,255,255,0.2)] text-[#FFFFFF] hover:border-[#52a8ff] hover:text-[#52a8ff] transition-colors rounded-none cursor-pointer"
            >
              [DOWNLOAD JSON]
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-xs font-mono text-[#999999] hover:text-[#FFFFFF] ml-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Modal Code Body */}
        <div className="p-4 overflow-y-auto flex-1 bg-[#000000]">
          <pre className="text-xs font-mono text-[#E7E7E7] leading-relaxed select-text whitespace-pre overflow-x-auto">
            {jsonString}
          </pre>
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] text-[11px] font-mono text-[#999999] flex justify-between">
          <span>Unmodified Backend Response Model: ScanReport</span>
          <span>Size: {(new Blob([jsonString]).size / 1024).toFixed(1)} KB</span>
        </div>
      </div>
    </div>
  );
};
