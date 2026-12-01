import { Dumbbell, HeartPulse, Sparkles, Activity, Flame } from 'lucide-react';

export function KineticLoader({
  label = 'Building your adaptive session...',
}: {
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Outer orbit ring */}
        <div className="absolute inset-0 rounded-full border border-lime-400/20 motion-safe:animate-[spin_7s_linear_infinite]">
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-ink-900 p-1.5 text-lime-300 ring-1 ring-lime-400/30">
            <Dumbbell className="h-3.5 w-3.5" />
          </span>
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded-full bg-ink-900 p-1.5 text-cyan-300 ring-1 ring-cyan-400/30">
            <HeartPulse className="h-3.5 w-3.5" />
          </span>
          <span className="absolute top-1/2 -left-2.5 -translate-y-1/2 rounded-full bg-ink-900 p-1.5 text-violet-300 ring-1 ring-violet-400/30">
            <Activity className="h-3.5 w-3.5" />
          </span>
          <span className="absolute top-1/2 -right-2.5 -translate-y-1/2 rounded-full bg-ink-900 p-1.5 text-amber-300 ring-1 ring-amber-400/30">
            <Flame className="h-3.5 w-3.5" />
          </span>
        </div>

        {/* Center FITADAPT core */}
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime-400/15 text-lime-300 ring-1 ring-lime-400/30">
          <Sparkles className="h-6 w-6" />
        </div>
      </div>

      <p className="mt-4 text-sm font-medium text-white/80">{label}</p>
    </div>
  );
}
