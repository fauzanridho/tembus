'use client';

interface ProgressRingProps {
  value: number | null;
  label: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
}

export function ProgressRing({
  value,
  label,
  size = 28,
  strokeWidth = 3.2,
  color = '#10B981',
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const hasValue = value !== null && Number.isFinite(value);
  const clamped = hasValue ? Math.max(0, Math.min(100, value)) : 0;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-2 min-w-0">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="shrink-0 -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E4E7EC"
          strokeWidth={strokeWidth}
        />
        {hasValue ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        ) : null}
      </svg>
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-medium text-[#667085] truncate">{label}</div>
        <div className="text-[13px] font-semibold text-[#101828] tabular-nums">
          {hasValue ? `${Math.round(clamped)}%` : '—'}
        </div>
      </div>
    </div>
  );
}
