import type { GearPropType } from '@/lib/onboardingQuestions';

export function GearProp({ prop }: { prop: GearPropType }) {
  return (
    <div
      key={prop}
      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F15A24]/30 bg-[#F15A24]/10 text-[#F15A24] animate-scale-in"
      aria-hidden="true"
    >
      {prop === 'dumbbell' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <rect x="6" y="14" width="6" height="20" rx="2" fill="currentColor" />
          <rect x="13" y="18" width="4" height="12" rx="1" fill="#D7F36A" />
          <rect x="17" y="22" width="14" height="4" rx="1" fill="#FFF9F1" />
          <rect x="31" y="18" width="4" height="12" rx="1" fill="#D7F36A" />
          <rect x="36" y="14" width="6" height="20" rx="2" fill="currentColor" />
        </svg>
      )}
      {prop === 'kettlebell' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <path d="M17 18 V14 A7 7 0 0 1 31 14 V18" fill="none" stroke="#FFF9F1" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="29" r="11" fill="currentColor" />
          <circle cx="24" cy="29" r="3" fill="#D7F36A" />
        </svg>
      )}
      {prop === 'barbell' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <rect x="4" y="22" width="40" height="4" rx="2" fill="#FFF9F1" />
          <rect x="8" y="12" width="5" height="24" rx="2" fill="currentColor" />
          <rect x="35" y="12" width="5" height="24" rx="2" fill="currentColor" />
        </svg>
      )}
      {prop === 'plate' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <circle cx="24" cy="24" r="16" fill="currentColor" />
          <circle cx="24" cy="24" r="5" fill="#0A0A0A" stroke="#D7F36A" strokeWidth="2" />
        </svg>
      )}
      {prop === 'band' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <ellipse cx="24" cy="24" rx="15" ry="9" fill="none" stroke="currentColor" strokeWidth="4" />
          <circle cx="24" cy="15" r="2.5" fill="#D7F36A" />
        </svg>
      )}
      {prop === 'mat' && (
        <svg viewBox="0 0 48 48" className="h-8 w-8">
          <rect x="8" y="16" width="32" height="16" rx="8" fill="currentColor" />
          <circle cx="16" cy="24" r="5" fill="#0A0A0A" stroke="#D7F36A" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}
