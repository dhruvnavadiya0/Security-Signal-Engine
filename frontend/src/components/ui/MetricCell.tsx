import React from 'react';

interface MetricCellProps {
  label: string;
  value: number | string;
  sublabel?: string;
  highlight?: boolean;
}

export const MetricCell: React.FC<MetricCellProps> = ({
  label,
  value,
  sublabel,
  highlight = false,
}) => {
  return (
    <div
      className={`p-4 border border-[rgba(255,255,255,0.145)] bg-[#0a0a0a] flex flex-col justify-between ${
        highlight ? 'border-[#52a8ff]' : ''
      }`}
    >
      <div className="text-[11px] font-mono tracking-wider text-[#999999] uppercase mb-1">
        {label}
      </div>
      <div className="text-2xl lg:text-3xl font-mono font-medium text-[#FFFFFF] tracking-tight">
        {value}
      </div>
      {sublabel && (
        <div className="text-[10px] font-mono text-[#999999] mt-1">
          {sublabel}
        </div>
      )}
    </div>
  );
};
