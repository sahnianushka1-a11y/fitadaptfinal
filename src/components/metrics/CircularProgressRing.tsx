import type { ReactNode } from 'react';

interface CircularProgressRingProps {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  color?: string;
  animate?: boolean;
  pulseOnce?: boolean;
  children?: ReactNode;
}

export function CircularProgressRing({
  value,
  size = 64,
  stroke = 5,
  color = '#B2FF12',
  animate = true,
  pulseOnce = false,
  children,
}: CircularProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const orbitRadius = radius + stroke * 0.65;

  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform duration-300 ${
        pulseOnce ? 'scale-105' : 'scale-100'
      }`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 overflow-visible"
        aria-hidden="true"
      >
        {/* Subtle rotating dashed orbit ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={orbitRadius}
          fill="none"
          stroke={color}
          strokeOpacity={0.18}
          strokeWidth={1}
          strokeDasharray="3 6"
          className={animate ? 'origin-center animate-[spin_14s_linear_infinite] motion-reduce:animate-none' : ''}
        />

        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth={stroke}
        />

        {/* Active Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            filter: `drop-shadow(0 0 6px ${color}55)`,
          }}
        />
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
