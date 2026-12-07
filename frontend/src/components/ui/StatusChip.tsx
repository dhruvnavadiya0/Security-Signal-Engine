import React from 'react';
import type { Severity, RiskCategory } from '../../types/schemas';

interface StatusChipProps {
  type?: 'severity' | 'status' | 'category' | 'source';
  value: Severity | RiskCategory | string;
  size?: 'sm' | 'md';
}

export const StatusChip: React.FC<StatusChipProps> = ({
  value,
  size = 'sm',
}) => {
  const normalized = String(value || '').toUpperCase();

  // Brutalist restrained color styling
  let colorClass = 'border-[rgba(255,255,255,0.2)] text-[#E7E7E7] bg-transparent';

  if (normalized === 'CRITICAL') {
    // White/high-contrast border and text
    colorClass = 'border-[#FFFFFF] text-[#FFFFFF] bg-[rgba(255,255,255,0.08)]';
  } else if (normalized === 'HIGH') {
    colorClass = 'border-[rgba(255,255,255,0.4)] text-[#FFFFFF] bg-[rgba(255,255,255,0.04)]';
  } else if (normalized === 'MEDIUM') {
    colorClass = 'border-[rgba(255,255,255,0.25)] text-[#E7E7E7] bg-transparent';
  } else if (normalized === 'LOW' || normalized === 'INFO') {
    colorClass = 'border-[rgba(255,255,255,0.15)] text-[#999999] bg-transparent';
  } else if (normalized === 'ONLINE' || normalized === 'AVAILABLE' || normalized === 'COMPLETED' || normalized === 'READY') {
    colorClass = 'border-[#62c073] text-[#62c073] bg-transparent';
  } else if (normalized === 'UNAVAILABLE' || normalized === 'OFFLINE' || normalized === 'FAILED') {
    colorClass = 'border-[#ededed] text-[#ededed] bg-transparent';
  } else if (normalized === 'RUNNING' || normalized === 'SCANNING') {
    colorClass = 'border-[#52a8ff] text-[#52a8ff] bg-transparent';
  }

  const paddingClass = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center justify-center font-mono font-medium uppercase tracking-wider rounded-full border transition-colors ${paddingClass} ${colorClass}`}
    >
      {normalized}
    </span>
  );
};
