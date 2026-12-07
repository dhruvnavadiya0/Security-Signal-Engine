import React from 'react';
import type { SessionScanRecord } from '../../types/schemas';
import { StatusChip } from '../ui/StatusChip';

interface HistoryViewProps {
  sessionScans: SessionScanRecord[];
  onSelectScan: (scanId: string) => void;
  onNewScan: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessionScans,
  onSelectScan,
  onNewScan,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#52a8ff] bg-[rgba(82,168,255,0.1)] px-2 py-0.5 border border-[#52a8ff]">
                CURRENT SESSION
              </span>
              <span className="text-xs font-mono text-[#999999]">
                IN-MEMORY STORE
              </span>
            </div>
            <h2 className="text-lg font-bold text-[#FFFFFF] font-sans">
              Scan Execution Log
            </h2>
            <p className="text-xs text-[#999999] font-mono mt-1">
              Scans recorded during current backend session. Backend in-memory stores do not persist across server restarts.
            </p>
          </div>

          <button
            type="button"
            onClick={onNewScan}
            className="px-4 py-2 text-xs font-mono uppercase tracking-wider bg-[#FFFFFF] text-[#000000] hover:bg-[#E7E7E7] transition-colors rounded-none font-semibold cursor-pointer shrink-0"
          >
            + NEW SCAN
          </button>
        </div>
      </div>

      {/* Scans List Table */}
      <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a]">
        {sessionScans.length === 0 ? (
          <div className="p-12 text-center font-mono">
            <div className="text-sm text-[#FFFFFF] uppercase tracking-wider mb-2">
              NO SESSION SCANS RECORDED
            </div>
            <div className="text-xs text-[#999999] max-w-md mx-auto mb-6">
              Launch a project or website scan from the Scanner console to populate session history.
            </div>
            <button
              type="button"
              onClick={onNewScan}
              className="px-4 py-2 text-xs font-mono uppercase tracking-wider border border-[#52a8ff] text-[#52a8ff] hover:bg-[rgba(82,168,255,0.08)] transition-colors rounded-none"
            >
              START A SCAN NOW ↗
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono min-w-[700px]">
              <thead className="bg-[#000000] text-[#999999] border-b border-[rgba(255,255,255,0.145)] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4 w-36">SCAN ID</th>
                  <th className="py-3 px-4">TARGET</th>
                  <th className="py-3 px-4 w-28">TYPE</th>
                  <th className="py-3 px-4 w-44">TIMESTAMP</th>
                  <th className="py-3 px-4 w-28">STATUS</th>
                  <th className="py-3 px-4 w-28 text-right">FINDINGS</th>
                  <th className="py-3 px-4 w-24 text-right">DURATION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(255,255,255,0.06)]">
                {sessionScans.map((record) => (
                  <tr
                    key={record.scan_id}
                    onClick={() => onSelectScan(record.scan_id)}
                    className="hover:bg-[rgba(255,255,255,0.03)] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 text-[#52a8ff] font-medium">
                      {record.scan_id.slice(0, 8)}...
                    </td>
                    <td className="py-3.5 px-4 text-[#FFFFFF] max-w-xs truncate" title={record.target}>
                      {record.target}
                    </td>
                    <td className="py-3.5 px-4 text-[#999999]">
                      {record.target_type}
                    </td>
                    <td className="py-3.5 px-4 text-[#999999]">
                      {new Date(record.timestamp).toLocaleTimeString()} ({new Date(record.timestamp).toLocaleDateString()})
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusChip value={record.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-[#FFFFFF]">
                      {record.findings_count}
                    </td>
                    <td className="py-3.5 px-4 text-right text-[#999999]">
                      {(record.duration_ms / 1000).toFixed(1)}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
