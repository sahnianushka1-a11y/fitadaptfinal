import { useEffect, useState } from 'react';

type OpeningPhase = 'intro' | 'orbit' | 'settle' | 'reveal' | 'final';

const TIMELINE: { phase: OpeningPhase; at: number }[] = [
  { phase: 'intro', at: 0 },
  { phase: 'orbit', at: 1800 },
  { phase: 'settle', at: 3800 },
  { phase: 'reveal', at: 5000 },
  { phase: 'final', at: 6800 },
];

const COMPLETE_AT = 9600;

export function FitadaptOpening({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<OpeningPhase>('intro');

  useEffect(() => {
    const timers = TIMELINE.map(({ phase: p, at }) =>
      window.setTimeout(() => setPhase(p), at)
    );
    const doneTimer = window.setTimeout(onComplete, COMPLETE_AT);
    return () => {
      timers.forEach(window.clearTimeout);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const isOrbit = phase === 'orbit';
  const isSettle = phase === 'settle';
  const isReveal = phase === 'reveal';
  const isFinal = phase === 'final';
  const showWordmark = isReveal || isFinal;
  const fused = isSettle || isReveal || isFinal;

  return (
    <section
      className="relative h-screen w-full overflow-hidden bg-[#050505]"
      aria-label="FITADAPT opening"
    >
      {/* Cinematic Ember Background + Reveal Flash */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-700"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(244,91,22,0.28) 0%, rgba(216,91,36,0.10) 45%, transparent 72%)',
          opacity: isReveal ? 1 : 0.65,
        }}
      />

      {/* Orbiting & Center-Fusing 3 Objects */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-all duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
        style={{
          transform: isFinal ? 'translateX(-20vw) scale(0.88)' : 'translateX(0) scale(1)',
        }}
      >
        <div
          className="relative flex h-64 w-64 items-center justify-center transition-transform duration-[1800ms] ease-in-out"
          style={{
            transform: isOrbit ? 'rotate(180deg)' : fused ? 'rotate(360deg) scale(0.75)' : 'rotate(0deg)',
          }}
        >
          {/* Dumbbell */}
          <img
            src="/opening/dumbbell.png"
            alt="Strength"
            className="absolute h-20 w-20 object-contain drop-shadow-[0_12px_28px_rgba(244,91,22,0.4)] transition-all duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] sm:h-24 sm:w-24"
            style={{
              transform: fused
                ? 'translate(0px, 0px) scale(0.9)'
                : 'translate(-110px, -40px) scale(1)',
              opacity: isReveal || isFinal ? 0.35 : 1,
            }}
          />

          {/* Yoga */}
          <img
            src="/opening/yoga.png"
            alt="Yoga"
            className="absolute h-24 w-24 object-contain drop-shadow-[0_12px_28px_rgba(244,91,22,0.45)] transition-all duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] sm:h-28 sm:w-28"
            style={{
              transform: fused
                ? 'translate(0px, 0px) scale(1.05)'
                : 'translate(0px, -110px) scale(1)',
            }}
          />

          {/* Zumba */}
          <img
            src="/opening/zumba.png"
            alt="Zumba"
            className="absolute h-20 w-20 object-contain drop-shadow-[0_12px_28px_rgba(244,91,22,0.4)] transition-all duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)] sm:h-24 sm:w-24"
            style={{
              transform: fused
                ? 'translate(0px, 0px) scale(0.9)'
                : 'translate(110px, 40px) scale(1)',
              opacity: isReveal || isFinal ? 0.35 : 1,
            }}
          />
        </div>
      </div>

      {/* Big FITADAPT Wordmark Reveal */}
      <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
        <div
          className="text-center transition-all duration-[1400ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
          style={{
            opacity: showWordmark ? 1 : 0,
            transform: isFinal
              ? 'translateX(18vw) scale(1)'
              : showWordmark
              ? 'translateX(0) scale(1.08)'
              : 'translateX(0) scale(0.82)',
          }}
        >
          <h1 className="font-display text-6xl font-extrabold tracking-tight text-[#fff9f1] sm:text-8xl">
            FIT<span className="text-[#f45b16]">ADAPT</span>
          </h1>
          <div
            className="mt-4 flex flex-col items-center gap-2 transition-all duration-700"
            style={{ opacity: isFinal ? 1 : 0 }}
          >
            <span className="h-1 w-14 rounded-full bg-gradient-to-r from-[#f45b16] to-[#ff451f]" />
            <p className="text-lg font-semibold tracking-wide text-[#f5ebdd] sm:text-2xl">
              Ur fitness era, ur rules.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
