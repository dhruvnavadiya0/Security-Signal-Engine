import React, { useState } from 'react';
import type { HealthResponse } from '../../types/schemas';
import { apiClient } from '../../api/client';
import { StatusChip } from '../ui/StatusChip';

interface SettingsViewProps {
  health: HealthResponse | null;
  healthLoading: boolean;
  healthError: string | null;
  onRefreshHealth: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  health,
  healthLoading,
  healthError,
  onRefreshHealth,
}) => {
  const currentApiUrl = apiClient.getBaseUrl();
  const [testEndpointMsg, setTestEndpointMsg] = useState<string | null>(null);

  const handleTestConnection = async () => {
    setTestEndpointMsg('Testing backend connection...');
    try {
      const res = await apiClient.getHealth();
      setTestEndpointMsg(`Backend reached successfully! Status: ${res.status}, Version: ${res.version}`);
      onRefreshHealth();
    } catch (err: unknown) {
      setTestEndpointMsg(`Connection failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6">
        <div className="text-[10px] font-mono uppercase tracking-widest text-[#999999] mb-1">
          SYSTEM ENVIRONMENT
        </div>
        <h2 className="text-lg font-bold text-[#FFFFFF] font-sans">
          Engine Runtime & Diagnostic Status
        </h2>
        <p className="text-xs text-[#999999] font-mono mt-1">
          Backend configuration derived dynamically from Security Signal Engine API.
        </p>
      </div>

      {/* System Information Cards */}
      <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 font-mono text-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[rgba(255,255,255,0.08)] gap-2">
          <span className="text-[#999999] uppercase tracking-wider">BACKEND API URL</span>
          <span className="text-[#52a8ff]">{currentApiUrl}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[rgba(255,255,255,0.08)] gap-2">
          <span className="text-[#999999] uppercase tracking-wider">ENGINE API STATUS</span>
          <div className="flex items-center gap-2">
            <StatusChip value={health ? 'ONLINE' : 'OFFLINE'} />
            <span className="text-[#FFFFFF]">v{health?.version || '1.0.0'}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[rgba(255,255,255,0.08)] gap-2">
          <span className="text-[#999999] uppercase tracking-wider">LOCAL LLM (OLLAMA)</span>
          <div className="flex items-center gap-2">
            <StatusChip value={health?.llm_available ? 'AVAILABLE' : 'UNAVAILABLE'} />
            {!health?.llm_available && (
              <span className="text-[#999999] text-[11px]">
                Deterministic fallback active
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[rgba(255,255,255,0.08)] gap-2">
          <span className="text-[#999999] uppercase tracking-wider">AVAILABLE SCANNERS</span>
          <div className="flex flex-wrap gap-2">
            {health?.scanners_available && health.scanners_available.length > 0 ? (
              health.scanners_available.map((sc) => (
                <StatusChip key={sc} value={sc.toUpperCase()} />
              ))
            ) : (
              <span className="text-[#999999]">No external scanners installed (built-in scanner active)</span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 gap-2">
          <span className="text-[#999999] uppercase tracking-wider">DIAGNOSTIC TEST</span>
          <button
            type="button"
            disabled={healthLoading}
            onClick={handleTestConnection}
            className="px-4 py-2 text-xs font-mono uppercase tracking-wider border border-[#52a8ff] text-[#52a8ff] hover:bg-[rgba(82,168,255,0.08)] transition-colors rounded-none cursor-pointer"
          >
            {healthLoading ? 'CHECKING...' : 'RUN HEALTH PROBE ↗'}
          </button>
        </div>

        {testEndpointMsg && (
          <div className="p-3 bg-[#000000] border border-[rgba(255,255,255,0.145)] text-[11px] text-[#E7E7E7]">
            {testEndpointMsg}
          </div>
        )}

        {healthError && (
          <div className="p-3 bg-[rgba(255,255,255,0.02)] border border-[#ededed] text-xs text-[#ededed]">
            Error contacting engine: {healthError}
          </div>
        )}
      </div>

      {/* Terminal Command Reference */}
      <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 font-mono text-xs space-y-3">
        <div className="text-[11px] text-[#999999] uppercase tracking-wider">
          PARITY WITH CLI COMMANDS
        </div>
        <div className="space-y-2 text-[#E7E7E7]">
          <div className="p-2.5 bg-[#000000] border border-[rgba(255,255,255,0.08)] flex justify-between">
            <span className="text-[#999999]">Start API Server:</span>
            <span className="text-[#52a8ff]">sse server</span>
          </div>
          <div className="p-2.5 bg-[#000000] border border-[rgba(255,255,255,0.08)] flex justify-between">
            <span className="text-[#999999]">Project Scan CLI:</span>
            <span className="text-[#FFFFFF]">sse scan --path ./test_vulnerable_app</span>
          </div>
          <div className="p-2.5 bg-[#000000] border border-[rgba(255,255,255,0.08)] flex justify-between">
            <span className="text-[#999999]">Website Scan CLI:</span>
            <span className="text-[#FFFFFF]">sse scan --url http://example.com</span>
          </div>
        </div>
      </div>
    </div>
  );
};
