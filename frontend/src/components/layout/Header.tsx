import React, { useState } from 'react';
import type { HealthResponse } from '../../types/schemas';
import { StatusChip } from '../ui/StatusChip';

export type NavTab = 'SCANNER' | 'FINDINGS' | 'HISTORY' | 'SETTINGS';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  health: HealthResponse | null;
  healthLoading: boolean;
  healthError: string | null;
  onRefreshHealth: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  health,
  healthLoading,
  healthError,
  onRefreshHealth,
}) => {
  const [showHealthModal, setShowHealthModal] = useState(false);

  const isEngineOnline = !!health && !healthError;
  const isOllamaOnline = health?.llm_available ?? false;
  const isSemgrepAvailable = health?.scanners_available.includes('semgrep') ?? false;

  return (
    <header className="border-b border-[rgba(255,255,255,0.145)] bg-[#000000] sticky top-0 z-40">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between">
        {/* Left: Product Name */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onSelectTab('SCANNER')}>
            <span className="text-sm font-semibold tracking-tight text-[#FFFFFF] font-sans">
              SECURITY SIGNAL ENGINE
            </span>
          </div>

          {/* Navigation items */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            {(['SCANNER', 'FINDINGS', 'HISTORY'] as NavTab[]).map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onSelectTab(tab)}
                  className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors rounded-none border ${
                    active
                      ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.06)]'
                      : 'border-transparent text-[#999999] hover:text-[#FFFFFF]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Health Status & Settings */}
        <div className="flex items-center gap-3">
          <div className={`runtime-pill ${healthLoading ? 'is-checking' : isOllamaOnline ? 'is-online' : 'is-offline'}`} title={health?.llm_available ? 'Ollama and configured model are available' : 'Ollama or configured model is unavailable'}>
            <span className="runtime-dot" />
            <span>LLAMA</span>
            <strong>{healthLoading ? 'CHECKING' : isOllamaOnline ? 'READY' : 'OFFLINE'}</strong>
          </div>
          {/* Health Pill Button */}
          <button
            type="button"
            onClick={() => setShowHealthModal(!showHealthModal)}
            className="flex items-center gap-2 px-2.5 py-1 text-xs font-mono border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] hover:border-[rgba(255,255,255,0.3)] transition-colors rounded-none"
            title="Click to view detailed engine health"
          >
            <span
              className={`w-2 h-2 rounded-full inline-block ${
                healthLoading
                  ? 'bg-[#999999] animate-pulse'
                  : isEngineOnline
                  ? 'bg-[#62c073]'
                  : 'bg-[#ededed]'
              }`}
            />
            <span className="hidden md:inline text-[11px] text-[#E7E7E7] uppercase">
              {healthLoading ? 'CHECKING...' : isEngineOnline ? 'ENGINE ONLINE' : 'ENGINE OFFLINE'}
            </span>
            <span className="text-[10px] text-[#999999] font-mono">
              v{health?.version || '1.0.0'}
            </span>
          </button>

          {/* Settings Tab Button */}
          <button
            type="button"
            onClick={() => onSelectTab('SETTINGS')}
            className={`px-3 py-1 text-xs font-mono uppercase tracking-wider transition-colors rounded-none border ${
              activeTab === 'SETTINGS'
                ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.06)]'
                : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF] bg-[#0a0a0a]'
            }`}
          >
            SETTINGS
          </button>
        </div>
      </div>

      {/* Health Details Overlay / Dropdown */}
      {showHealthModal && (
        <div className="border-b border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] px-4 py-3">
          <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[#999999]">ENGINE:</span>
                <StatusChip value={isEngineOnline ? 'ONLINE' : 'OFFLINE'} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#999999]">OLLAMA:</span>
                <StatusChip value={isOllamaOnline ? 'AVAILABLE' : 'UNAVAILABLE'} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#999999]">SEMGREP:</span>
                <StatusChip value={isSemgrepAvailable ? 'AVAILABLE' : 'UNAVAILABLE'} />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[#999999]">API VERSION:</span>
                <span className="text-[#FFFFFF]">v{health?.version || '1.0.0'}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {!isOllamaOnline && isEngineOnline && (
                <span className="text-[#999999] text-[11px]">
                  Ollama offline: Engine will operate using deterministic rule-based fallback templates.
                </span>
              )}
              {healthError && (
                <span className="text-[#ededed] text-[11px]">
                  Backend connection failed: {healthError}
                </span>
              )}
              <button
                type="button"
                onClick={onRefreshHealth}
                className="text-[11px] underline text-[#52a8ff] hover:text-[#FFFFFF]"
              >
                REFRESH
              </button>
              <button
                type="button"
                onClick={() => setShowHealthModal(false)}
                className="text-[11px] text-[#999999] hover:text-[#FFFFFF] ml-2"
              >
                CLOSE [x]
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
