import React, { useState } from 'react';
import type { ScanConfigOverrides } from '../../types/schemas';

interface ScanConfigPanelProps {
  config: ScanConfigOverrides;
  onChangeConfig: (newConfig: ScanConfigOverrides) => void;
  targetMode: 'PROJECT' | 'WEBSITE';
  disabled?: boolean;
}

export const ScanConfigPanel: React.FC<ScanConfigPanelProps> = ({
  config,
  onChangeConfig,
  targetMode,
  disabled = false,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const setScanMode = (mode: 'quick' | 'standard' | 'deep') => {
    onChangeConfig({ ...config, scan_mode: mode });
  };

  const setScopeMode = (scope: 'auto' | 'diff' | 'full') => {
    onChangeConfig({ ...config, scope_mode: scope });
  };

  const setLlmEnabled = (enabled: boolean) => {
    onChangeConfig({
      ...config,
      llm: {
        ...(config.llm || {}),
        enabled,
      },
    });
  };

  const setFailOn = (level: 'critical' | 'high' | 'medium' | 'low' | null) => {
    onChangeConfig({ ...config, fail_on: level });
  };

  const isLlmEnabled = config.llm?.enabled !== false;

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SCAN MODE */}
        <div>
          <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
            SCAN MODE
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(['quick', 'standard', 'deep'] as const).map((m) => {
              const active = (config.scan_mode || 'standard') === m;
              return (
                <button
                  key={m}
                  type="button"
                  disabled={disabled}
                  onClick={() => setScanMode(m)}
                  className={`py-2 text-xs font-mono uppercase tracking-wider rounded-none border transition-colors ${
                    active
                      ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                      : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF] bg-[#000000]'
                  }`}
                >
                  [ {m.toUpperCase()} ]
                </button>
              );
            })}
          </div>
        </div>

        {/* SCOPE MODE */}
        <div>
          <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
            SCOPE
          </label>
          <div className="grid grid-cols-3 gap-1">
            {(['auto', 'diff', 'full'] as const).map((s) => {
              const active = (config.scope_mode || 'auto') === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => setScopeMode(s)}
                  className={`py-2 text-xs font-mono uppercase tracking-wider rounded-none border transition-colors ${
                    active
                      ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                      : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF] bg-[#000000]'
                  }`}
                >
                  [ {s.toUpperCase()} ]
                </button>
              );
            })}
          </div>
        </div>

        {/* LLM INTELLIGENCE LAYER */}
        <div>
          <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
            LLM ENRICHMENT
          </label>
          <div className="flex items-center gap-4 py-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setLlmEnabled(true)}
              className={`flex items-center gap-2 text-xs font-mono uppercase tracking-wider transition-colors ${
                isLlmEnabled ? 'text-[#52a8ff]' : 'text-[#999999] hover:text-[#FFFFFF]'
              }`}
            >
              <span>{isLlmEnabled ? '●' : '○'}</span>
              <span>ENABLED</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setLlmEnabled(false)}
              className={`flex items-center gap-2 text-xs font-mono uppercase tracking-wider transition-colors ${
                !isLlmEnabled ? 'text-[#52a8ff]' : 'text-[#999999] hover:text-[#FFFFFF]'
              }`}
            >
              <span>{!isLlmEnabled ? '●' : '○'}</span>
              <span>DISABLED</span>
            </button>
          </div>
          <p className="text-[10px] font-mono text-[#999999] mt-1">
            {isLlmEnabled
              ? 'Uses local Ollama models with fallback to deterministic templates'
              : 'Deterministic rule-based templates only (fastest execution)'}
          </p>
        </div>

        {/* FAIL ON THRESHOLD */}
        <div>
          <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
            FAIL ON (CI THRESHOLD)
          </label>
          <div className="grid grid-cols-5 gap-1">
            {([null, 'critical', 'high', 'medium', 'low'] as const).map((lvl) => {
              const active = config.fail_on === lvl;
              const label = lvl ? lvl.toUpperCase() : 'NONE';
              return (
                <button
                  key={label}
                  type="button"
                  disabled={disabled}
                  onClick={() => setFailOn(lvl)}
                  className={`py-2 text-[10px] sm:text-xs font-mono uppercase tracking-wider rounded-none border transition-colors ${
                    active
                      ? 'border-[#FFFFFF] text-[#FFFFFF] bg-[rgba(255,255,255,0.1)]'
                      : 'border-[rgba(255,255,255,0.145)] text-[#999999] hover:text-[#FFFFFF] bg-[#000000]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ANALYST INSTRUCTION */}
      <div className="mt-6 pt-4 border-t border-[rgba(255,255,255,0.1)]">
        <label className="block text-xs font-mono text-[#999999] uppercase tracking-wider mb-2">
          OPTIONAL ANALYST INSTRUCTION
        </label>
        <input
          type="text"
          placeholder="e.g. Focus on authentication bypass and authorization boundary checks"
          value={config.instruction || ''}
          onChange={(e) => onChangeConfig({ ...config, instruction: e.target.value })}
          disabled={disabled}
          className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-2 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
        />
      </div>

      {/* ADVANCED CONFIGURATION TOGGLE */}
      <div className="mt-4 pt-4 border-t border-[rgba(255,255,255,0.1)]">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-xs font-mono text-[#52a8ff] hover:text-[#FFFFFF] flex items-center gap-2 uppercase tracking-wider cursor-pointer"
        >
          <span>{showAdvanced ? '[-] HIDE' : '[+] SHOW'} ADVANCED CONFIGURATION</span>
        </button>

        {showAdvanced && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-[11px] font-mono text-[#999999] uppercase tracking-wider mb-1">
                MAX BUDGET (USD)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                placeholder="Uncapped"
                value={config.max_budget ?? ''}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    max_budget: e.target.value ? parseFloat(e.target.value) : null,
                  })
                }
                disabled={disabled}
                className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-1.5 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[#999999] uppercase tracking-wider mb-1">
                MAX TURNS
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={config.max_turns ?? 20}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    max_turns: parseInt(e.target.value, 10) || 20,
                  })
                }
                disabled={disabled}
                className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-1.5 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
              />
            </div>

            {targetMode === 'WEBSITE' && (
              <div>
                <label className="block text-[11px] font-mono text-[#999999] uppercase tracking-wider mb-1">
                  PENTEST MODEL
                </label>
                <input
                  type="text"
                  placeholder="xploiter/pentester:latest"
                  value={config.pentest_model || 'xploiter/pentester:latest'}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      pentest_model: e.target.value,
                    })
                  }
                  disabled={disabled}
                  className="w-full bg-[#000000] border border-[rgba(255,255,255,0.145)] px-3 py-1.5 text-xs font-mono text-[#FFFFFF] focus:outline-none focus:border-[#52a8ff]"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
