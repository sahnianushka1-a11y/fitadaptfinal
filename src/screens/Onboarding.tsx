import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import type { OnboardingData } from '@/types';
import { useApp } from '@/context/AppContext';
import {
  DURATIONS,
  EMOTION_MAP,
  EMPTY_ONBOARDING,
  EQUIPMENT_LIST,
  GOALS,
  GYM_REASONS,
  LANGUAGES,
  LEVELS,
  PERSONALITIES,
  STEP_META,
  TOTAL_STEPS,
  WORKOUT_TIMES,
  type MascotEmotion,
} from '@/lib/onboardingQuestions';
import { Mascot } from '@/components/onboarding/Mascot';
import { GearProp } from '@/components/onboarding/GearProp';
import { BarbellProgress } from '@/components/onboarding/BarbellProgress';

export function Onboarding({
  onComplete,
}: {
  onComplete?: (answers: OnboardingData) => void;
}) {
  const { setOnboarding, profile } = useApp();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>(EMPTY_ONBOARDING);
  const [emotion, setEmotion] = useState<MascotEmotion>('happy');
  const [celebrating, setCelebrating] = useState(false);

  const update = <K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    if (typeof value === 'string' && EMOTION_MAP[value]) {
      setEmotion(EMOTION_MAP[value]);
    } else if (key === 'limitations' || key === 'avoidMovements') {
      setEmotion(String(value).trim() ? 'concerned' : 'happy');
    } else {
      setEmotion('happy');
    }
  };

  const canProceed = (() => {
    switch (step) {
      case 0:
        return data.gymReasons.length > 0;
      case 1:
        return !!data.goal;
      case 2:
        return !!data.level;
      case 3:
        return data.age.trim() !== '' && data.height.trim() !== '';
      case 4:
        return !!data.workoutTime && !!data.workoutDuration;
      case 5:
        return data.equipment.length > 0;
      case 6:
        return true;
      case 7:
        return !!data.coachLanguage && !!data.coachPersonality;
      default:
        return true;
    }
  })();

  const finish = () => {
    setCelebrating(true);
    setEmotion('cheering');
    window.setTimeout(() => {
      if (onComplete) onComplete(data);
      else setOnboarding(data);
    }, 1100);
  };

  const next = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
      setEmotion('curious');
    } else {
      finish();
    }
  };

  const back = () => {
    if (step > 0) {
      setStep(step - 1);
      setEmotion('happy');
    }
  };

  const meta = STEP_META[step];

  if (celebrating) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0A] px-6 text-center text-white">
        <Mascot emotion="cheering" size={132} />
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#D7F36A]/15 px-3 py-1 text-xs font-semibold text-[#D7F36A]">
          <Sparkles className="h-3.5 w-3.5" />
          Personalised &amp; Ready
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
          Your plan is ready, {profile?.name ?? 'champ'}!
        </h1>
        <p className="mt-2 text-sm text-white/60">
          Setting up your FitAdapt dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A0A0A] text-white">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 0%, rgba(241,90,36,0.22) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-2xl px-5 py-8">
        {/* Top Barbell Progress + Hi Name */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <BarbellProgress currentStep={step} totalSteps={TOTAL_STEPS} />
          <span className="text-xs font-medium text-white/50">
            Hi {profile?.name}
          </span>
        </div>

        {/* Mascot + GearProp Header */}
        <div className="mb-6 flex items-center justify-between rounded-3xl border border-white/10 bg-[#111111] p-4">
          <div className="flex items-center gap-4">
            <GearProp prop={meta.prop} />
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F15A24]">
                Step {step + 1} of {TOTAL_STEPS}
              </span>
              <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                {meta.title}
              </h1>
              <p className="mt-0.5 text-xs text-white/55 sm:text-sm">
                {meta.subtitle}
              </p>
            </div>
          </div>
          <div className="hidden shrink-0 sm:block">
            <Mascot emotion={emotion} size={84} />
          </div>
        </div>

        {/* Question Card */}
        <div
          key={step}
          className="rounded-3xl border border-white/10 bg-[#111111] p-5 shadow-2xl animate-scale-in"
        >
          {step === 0 && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {GYM_REASONS.map((r) => {
                const selected = data.gymReasons.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      const nextReasons = selected
                        ? data.gymReasons.filter((x) => x !== r.id)
                        : [...data.gymReasons, r.id];
                      update('gymReasons', nextReasons);
                      if (!selected && EMOTION_MAP[r.id]) {
                        setEmotion(EMOTION_MAP[r.id]);
                      }
                    }}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7F36A] ${
                      selected
                        ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-[#D7F36A]/50'
                    }`}
                  >
                    <span className="text-xl">{r.emoji}</span>
                    <span className="flex-1 text-sm font-medium">{r.label}</span>
                    {selected && <Check className="h-4 w-4 text-[#D7F36A]" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2.5">
              {GOALS.map((g) => {
                const selected = data.goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => update('goal', g.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7F36A] ${
                      selected
                        ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-[#D7F36A]/50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{g.label}</p>
                      <p className="text-xs text-white/50">{g.desc}</p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#D7F36A]" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-2.5">
              {LEVELS.map((l) => {
                const selected = data.level === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => update('level', l.id)}
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7F36A] ${
                      selected
                        ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-[#D7F36A]/50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{l.label}</p>
                      <p className="text-xs text-white/50">{l.desc}</p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#D7F36A]" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Age *
                </label>
                <input
                  type="number"
                  value={data.age}
                  onChange={(e) => update('age', e.target.value)}
                  placeholder="22"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7F36A]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Height (cm) *
                </label>
                <input
                  type="number"
                  value={data.height}
                  onChange={(e) => update('height', e.target.value)}
                  placeholder="168"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7F36A]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Weight (kg, optional)
                </label>
                <input
                  type="number"
                  value={data.weight}
                  onChange={(e) => update('weight', e.target.value)}
                  placeholder="62"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7F36A]"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['wakeTime', 'Wake up'],
                  ['workStart', 'Work / college start'],
                  ['workEnd', 'Work / college end'],
                  ['sleepTime', 'Sleep time'],
                ].map(([key, label]) => (
                  <label key={key} className="text-xs text-white/60">
                    {label}
                    <input
                      type="time"
                      value={data[key as keyof OnboardingData] as string}
                      onChange={(e) =>
                        update(key as keyof OnboardingData, e.target.value as never)
                      }
                      className="mt-1 block w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2 text-xs text-white outline-none focus:border-[#D7F36A]"
                    />
                  </label>
                ))}
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-white/60">
                  Preferred workout window
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {WORKOUT_TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => update('workoutTime', t)}
                      className={`rounded-xl border py-2.5 text-xs font-medium capitalize transition ${
                        data.workoutTime === t
                          ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/65'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-white/60">
                  Workout duration
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => update('workoutDuration', d)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                        data.workoutDuration === d
                          ? 'border-[#D7F36A] bg-[#D7F36A]/15 text-[#D7F36A]'
                          : 'border-white/10 bg-white/[0.03] text-white/65'
                      }`}
                    >
                      {d}m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {EQUIPMENT_LIST.map((eq) => {
                const selected = data.equipment.includes(eq.id);
                return (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => {
                      const nextEq = selected
                        ? data.equipment.filter((x) => x !== eq.id)
                        : [...data.equipment, eq.id];
                      update('equipment', nextEq);
                      if (!selected && EMOTION_MAP[eq.id]) {
                        setEmotion(EMOTION_MAP[eq.id]);
                      }
                    }}
                    className={`flex items-center justify-between rounded-2xl border p-3.5 text-sm font-medium transition ${
                      selected
                        ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-[#D7F36A]/50'
                    }`}
                  >
                    <span>{eq.label}</span>
                    {selected && <Check className="h-4 w-4 text-[#D7F36A]" />}
                  </button>
                );
              })}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Movements to avoid (optional)
                </label>
                <input
                  type="text"
                  value={data.avoidMovements}
                  onChange={(e) => update('avoidMovements', e.target.value)}
                  placeholder="e.g. jumping, deep squats"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7F36A]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-white/60">
                  Pain, injuries, or physical limitations (optional)
                </label>
                <input
                  type="text"
                  value={data.limitations}
                  onChange={(e) => update('limitations', e.target.value)}
                  placeholder="e.g. mild knee pain, lower back stiffness"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0A0A] px-3 py-2.5 text-sm text-white outline-none focus:border-[#D7F36A]"
                />
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-medium text-white/60">
                  Coach language
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => update('coachLanguage', lang)}
                      className={`rounded-xl border py-2.5 text-xs font-medium transition ${
                        data.coachLanguage === lang
                          ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/65'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-medium text-white/60">
                  Coach personality
                </p>
                <div className="space-y-2">
                  {PERSONALITIES.map((p) => {
                    const selected = data.coachPersonality === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => update('coachPersonality', p.id)}
                        className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-[#F15A24] bg-[#F15A24]/15 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-[#D7F36A]/50'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold">{p.label}</p>
                          <p className="text-xs text-white/50">{p.desc}</p>
                        </div>
                        {selected && <Check className="h-4 w-4 text-[#D7F36A]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="btn-ghost disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="button"
            onClick={next}
            disabled={!canProceed}
            className="btn-primary"
          >
            {step === TOTAL_STEPS - 1 ? 'Finish & Build Plan' : 'Continue'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
