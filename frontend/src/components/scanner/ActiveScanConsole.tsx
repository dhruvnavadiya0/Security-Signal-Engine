import React, { useEffect, useState } from 'react';

export type LifecycleStage = 'INITIALIZING' | 'SCANNING' | 'PROCESSING' | 'ENRICHING' | 'FINALIZING';

interface ConsoleEvent {
  time: string;
  subsystem: string;
  message: string;
}

interface ActiveScanConsoleProps {
  target: string;
  targetMode: 'PROJECT' | 'WEBSITE';
  scanMode: string;
  llmModel?: string;
  isLlmEnabled: boolean;
  onCancel?: () => void;
}

export const ActiveScanConsole: React.FC<ActiveScanConsoleProps> = ({
  target,
  targetMode,
  scanMode,
  llmModel,
  isLlmEnabled,
}) => {
  const [stage, setStage] = useState<LifecycleStage>('INITIALIZING');
  const [events, setEvents] = useState<ConsoleEvent[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Time tracker
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimestamp = () => {
    const now = new Date();
    return now.toTimeString().split(' ')[0];
  };

  // Progress through frontend presentation lifecycle
  useEffect(() => {
    const t0 = formatTimestamp();
    setEvents([
      {
        time: t0,
        subsystem: 'client',
        message: `HTTP POST /api/v1/scan initiated for ${targetMode}: ${target}`,
      },
    ]);

    const s1 = setTimeout(() => {
      setStage('SCANNING');
      setEvents((prev) => [
        ...prev,
        {
          time: formatTimestamp(),
          subsystem: 'pipeline',
          message:
            targetMode === 'WEBSITE'
              ? 'Invoking built-in web security analyzer (crawling, active probes, header audit)'
              : 'Invoking SAST engine (Semgrep rulesets + AST security audit)',
        },
      ]);
    }, 2000);

    const s2 = setTimeout(() => {
      setStage('PROCESSING');
      setEvents((prev) => [
        ...prev,
        {
          time: formatTimestamp(),
          subsystem: 'engine',
          message: 'Normalizing scanner findings to unified schema and executing deduplication engine',
        },
      ]);
    }, 6000);

    const s3 = setTimeout(() => {
      setStage('ENRICHING');
      setEvents((prev) => [
        ...prev,
        {
          time: formatTimestamp(),
          subsystem: 'risk/llm',
          message: isLlmEnabled
            ? `Calculating dynamic risk scores and initiating LLM enrichment (${llmModel || 'Ollama'})`
            : 'Calculating dynamic risk scores and applying deterministic remediation templates',
        },
      ]);
    }, 11000);

    const s4 = setTimeout(() => {
      setStage('FINALIZING');
      setEvents((prev) => [
        ...prev,
        {
          time: formatTimestamp(),
          subsystem: 'report',
          message: 'Assembling executive summary, OWASP Top 10 matrix, and finalizing scan report',
        },
      ]);
    }, 17000);

    return () => {
      clearTimeout(s1);
      clearTimeout(s2);
      clearTimeout(s3);
      clearTimeout(s4);
    };
  }, [target, targetMode, isLlmEnabled, llmModel]);

  return (
    <div className="border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] p-4 sm:p-6 mb-6">
      {/* Console Header */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-[rgba(255,255,255,0.145)] font-mono text-xs">
        <div>
          <div className="text-[#999999] uppercase tracking-wider text-[10px]">TARGET TYPE</div>
          <div className="text-[#FFFFFF] font-semibold mt-0.5">{targetMode}</div>
        </div>
        <div>
          <div className="text-[#999999] uppercase tracking-wider text-[10px]">SCAN MODE</div>
          <div className="text-[#52a8ff] font-semibold mt-0.5 uppercase">{scanMode}</div>
        </div>
        <div>
          <div className="text-[#999999] uppercase tracking-wider text-[10px]">LLM MODEL</div>
          <div className="text-[#FFFFFF] mt-0.5">
            {isLlmEnabled ? (targetMode === 'WEBSITE' ? (llmModel || 'xploiter/pentester:latest') : 'llama3.1') : 'DISABLED (FALLBACK)'}
          </div>
        </div>
        <div>
          <div className="text-[#999999] uppercase tracking-wider text-[10px]">STATUS</div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-[#52a8ff] animate-ping" />
            <span className="text-[#52a8ff] font-semibold tracking-wider">RUNNING ({elapsedSeconds}s)</span>
          </div>
        </div>
      </div>

      {/* Target Path Banner */}
      <div className="my-4 py-2 px-3 bg-[#000000] border border-[rgba(255,255,255,0.08)] font-mono text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[#999999] uppercase">TARGET:</span>
          <span className="text-[#FFFFFF] break-all">{target}</span>
        </div>
        <div className="text-[#52a8ff] uppercase tracking-wider text-[11px] font-semibold">
          [ STAGE: {stage} ]
        </div>
      </div>

      {/* Lifecycle Stage Steps */}
      <div className="grid grid-cols-5 gap-1 my-4">
        {(['INITIALIZING', 'SCANNING', 'PROCESSING', 'ENRICHING', 'FINALIZING'] as LifecycleStage[]).map(
          (s, idx) => {
            const stages: LifecycleStage[] = [
              'INITIALIZING',
              'SCANNING',
              'PROCESSING',
              'ENRICHING',
              'FINALIZING',
            ];
            const currentIdx = stages.indexOf(stage);
            const isCurrent = stage === s;
            const isPast = currentIdx > idx;

            return (
              <div
                key={s}
                className={`py-2 px-1 text-center font-mono text-[9px] sm:text-[10px] uppercase tracking-wider border transition-colors ${
                  isCurrent
                    ? 'border-[#52a8ff] text-[#52a8ff] bg-[rgba(82,168,255,0.08)]'
                    : isPast
                    ? 'border-[rgba(255,255,255,0.3)] text-[#FFFFFF] bg-[rgba(255,255,255,0.03)]'
                    : 'border-[rgba(255,255,255,0.08)] text-[#999999] bg-[#000000]'
                }`}
              >
                {s}
              </div>
            );
          }
        )}
      </div>

      <div className="text-[10px] font-mono text-[#999999] mb-2">
        * Stage indicators reflect frontend request lifecycle. Backend execution is actively underway synchronously in the background.
      </div>

      {/* Event Stream Terminal */}
      <div className="bg-[#000000] border border-[rgba(255,255,255,0.145)] p-4 min-h-[180px] max-h-[300px] overflow-y-auto font-mono text-xs space-y-2">
        {events.map((evt, idx) => (
          <div key={idx} className="flex items-start gap-3 leading-relaxed">
            <span className="text-[#999999] shrink-0">[{evt.time}]</span>
            <span className="text-[#52a8ff] w-20 shrink-0 uppercase tracking-wider text-[11px]">
              {evt.subsystem}
            </span>
            <span className="text-[#E7E7E7] break-words">{evt.message}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 text-[#999999] animate-pulse pt-2">
          <span className="inline-block w-1.5 h-3 bg-[#52a8ff]" />
          <span>Awaiting engine pipeline response...</span>
        </div>
      </div>
    </div>
  );
};
