import { Clock } from 'lucide-react';

export interface WorkoutCategoryCardProps {
  title: string;
  durationMinutes: number;
  gradient: string;
  imageSrc: string;
  imageAlt: string;
  isSelected?: boolean;
  badgeText?: string;
  onClick: () => void;
}

export function WorkoutCategoryCard({
  title,
  durationMinutes,
  gradient,
  imageSrc,
  imageAlt,
  isSelected = false,
  badgeText,
  onClick,
}: WorkoutCategoryCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex h-36 w-full overflow-hidden rounded-3xl text-left transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7F36A] ${
        isSelected
          ? 'ring-2 ring-[#D7F36A] shadow-[0_0_28px_rgba(241,90,36,0.4)]'
          : 'border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
      }`}
      style={{ background: gradient }}
    >
      {/* Left content */}
      <div className="relative z-10 flex w-[58%] flex-col justify-center px-5 py-4">
        <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-white/80">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#D7F36A]" />
            {durationMinutes} min
          </span>
          {badgeText && (
            <span className="rounded-full bg-[#D7F36A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0A0A0A]">
              {badgeText}
            </span>
          )}
        </div>
        <h3 className="font-display text-xl font-extrabold uppercase leading-[1.08] tracking-tight text-white sm:text-2xl">
          {title}
        </h3>
      </div>

      {/* Right photograph */}
      <div className="relative h-full w-[45%]">
        <img
          src={imageSrc}
          alt={imageAlt}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-10"
          style={{
            background: 'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, transparent 100%)',
          }}
        />
      </div>
    </button>
  );
}
