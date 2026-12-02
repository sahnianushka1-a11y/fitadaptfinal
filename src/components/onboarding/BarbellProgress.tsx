export function BarbellProgress({
  currentStep,
  totalSteps,
}: {
  currentStep: number;
  totalSteps: number;
}) {
  const loadedPlates = currentStep + 1;

  return (
    <div className="flex items-center gap-2" aria-label={`Progress: step ${loadedPlates} of ${totalSteps}`}>
      <div className="flex items-center gap-1">
        {Array.from({ length: totalSteps }).map((_, i) => {
          const active = i < loadedPlates;
          return (
            <div
              key={i}
              className={`h-5 w-2.5 rounded-sm transition-all duration-300 ${
                active
                  ? i === loadedPlates - 1
                    ? 'scale-110 bg-[#D7F36A] shadow-[0_0_10px_rgba(215,243,106,0.6)]'
                    : 'bg-[#F15A24]'
                  : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>
      <span className="text-xs font-semibold text-white/60">
        {loadedPlates}/{totalSteps}
      </span>
    </div>
  );
}
