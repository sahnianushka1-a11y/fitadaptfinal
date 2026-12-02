import { useEffect, useRef, useState } from 'react';
import { Flame, HeartPulse, Bluetooth } from 'lucide-react';
import { CircularProgressRing } from './CircularProgressRing';
import { EcgWaveform } from './EcgWaveform';
import type { HeartRateStatus } from '@/hooks/useHeartRateMonitor';

interface LiveMetricsStripProps {
  reps: number;
  targetReps: number;
  isTimeBased?: boolean;
  elapsedSeconds?: number;
  targetSeconds?: number;
  caloriesKcal: number;
  workoutPct: number; // 0..100
  bpm: number | null;
  hrStatus: HeartRateStatus;
  hrError?: string;
  hrSupported: boolean;
  onConnectHr: () => void;
  onDisconnectHr: () => void;
  paused?: boolean;
}

export function LiveMetricsStrip({
  reps,
  targetReps,
  isTimeBased = false,
  elapsedSeconds = 0,
  targetSeconds = 40,
  caloriesKcal,
  workoutPct,
  bpm,
  hrStatus,
  hrError,
  hrSupported,
  onConnectHr,
  onDisconnectHr,
  paused = false,
}: LiveMetricsStripProps) {
  const [repFlash, setRepFlash] = useState(false);
  const prevRepsRef = useRef(reps);

  useEffect(() => {
    if (reps > prevRepsRef.current) {
      setRepFlash(true);
      const t = setTimeout(() => setRepFlash(false), 360);
      prevRepsRef.current = reps;
      return () => clearTimeout(t);
    }
    prevRepsRef.current = reps;
  }, [reps]);

  const repProgress = isTimeBased
    ? targetSeconds > 0
      ? elapsedSeconds / targetSeconds
      : 0
    : targetReps > 0
    ? reps / targetReps
    : 0;

  return (
    <div
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      aria-label="Live workout metrics"
    >
      {/* 1. Reps */}
      <div
        aria-label={`Repetitions: ${isTimeBased ? `${elapsedSeconds} of ${targetSeconds} seconds` : `${reps} of ${targetReps}`}`}
        className={`flex flex-col items-center justify-between rounded-2xl border bg-[#080817] p-2.5 text-center transition-colors duration-300 ${
          repFlash ? 'border-[#B2FF12]/70 bg-[#B2FF12]/10' : 'border-white/10'
        }`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
          {isTimeBased ? 'Time' : 'Reps'}
        </span>
        <div className="my-1.5">
          <CircularProgressRing
            value={repProgress}
            size={54}
            stroke={4}
            color="#B2FF12"
            animate={!paused}
            pulseOnce={repFlash}
          >
            <span
              className={`text-sm font-bold text-white transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                repFlash ? 'scale-125 text-[#B2FF12]' : 'scale-100'
              }`}
            >
              {isTimeBased ? `${elapsedSeconds}s` : reps}
            </span>
          </CircularProgressRing>
        </div>
        <span className="text-[10px] text-white/45">
          {isTimeBased ? `/ ${targetSeconds}s` : `/ ${targetReps}`}
        </span>
      </div>

      {/* 2. Calories */}
      <div
        aria-label={`Estimated calories burned: ${caloriesKcal.toFixed(1)} kilocalories`}
        className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-[#080817] p-2.5 text-center"
      >
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
          Calories
        </span>
        <div className="my-1.5 flex items-center gap-1.5">
          <Flame
            className={`h-4 w-4 text-[#F15A24] ${
              paused ? '' : 'animate-pulse motion-reduce:animate-none'
            }`}
          />
          <span className="text-base font-bold tabular-nums text-white">
            {caloriesKcal.toFixed(1)}
          </span>
        </div>
        <span className="text-[10px] text-white/45">kcal · est.</span>
      </div>

      {/* 3. Heart Rate + ECG */}
      <div
        aria-label={`Heart rate: ${bpm ? `${bpm} BPM` : 'Not connected'}`}
        className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-[#080817] p-2.5 text-center"
      >
        <div className="flex w-full items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
            Heart
          </span>
          <HeartPulse className="h-3.5 w-3.5 text-[#F15A24]" />
        </div>

        <div className="my-0.5 w-full">
          <EcgWaveform bpm={bpm} paused={paused} />
        </div>

        <div className="flex w-full items-center justify-between gap-1">
          <span className="text-xs font-bold text-white">
            {bpm ? `${bpm} BPM` : '-- BPM'}
          </span>
          <button
            type="button"
            onClick={hrStatus === 'connected' ? onDisconnectHr : onConnectHr}
            title={hrError || (hrSupported ? 'Connect Bluetooth HR monitor' : 'Unsupported browser')}
            className="inline-flex items-center gap-0.5 rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-semibold text-white/80 hover:border-[#B2FF12]/50 focus:outline-none focus:ring-2 focus:ring-[#B2FF12]"
          >
            <Bluetooth className="h-2.5 w-2.5 text-[#B2FF12]" />
            {hrStatus === 'connected'
              ? 'On'
              : hrStatus === 'connecting'
              ? '...'
              : 'Connect'}
          </button>
        </div>
      </div>

      {/* 4. Workout % */}
      <div
        aria-label={`Workout progress: ${workoutPct} percent`}
        className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-[#080817] p-2.5 text-center"
      >
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
          Workout
        </span>
        <div className="my-1.5">
          <CircularProgressRing
            value={workoutPct / 100}
            size={54}
            stroke={4}
            color="#B2FF12"
            animate={!paused}
          >
            <span className="text-xs font-bold text-white">{workoutPct}%</span>
          </CircularProgressRing>
        </div>
        <span className="text-[10px] text-white/45">complete</span>
      </div>
    </div>
  );
}
