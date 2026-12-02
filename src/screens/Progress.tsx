import { useMemo, useState } from 'react';
import {
  Flame,
  Zap,
  Trophy,
  Footprints,
  HeartPulse,
  Activity,
  Crown,
  CalendarCheck,
  Dumbbell,
  Sunrise,
  Lock,
  Watch,
  Apple,
  Bluetooth,
  Pencil,
  Check,
  X,
  Sparkles,
  Target,
  Clock,
  Route,
  Bike,
  PersonStanding,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { levelInfo, completedThisWeek } from '@/lib/storage';
import { computeAnalytics, type AnalyticsRange } from '@/lib/analytics';
import { fetchWeeklyReport } from '@/lib/api';
import type { HealthData, Achievement } from '@/types';

const iconMap: Record<string, typeof Flame> = {
  Footprints,
  Flame,
  CalendarCheck,
  Dumbbell,
  Crown,
  Trophy,
  Zap,
  Sunrise,
};

const defaultHealth: HealthData = {
  steps: 8452,
  sleepHours: 7.4,
  heartRate: 145,
  weeklyActiveMinutes: 142,
};

const DEMO_WEEKLY_MINUTES = [28, 42, 65, 48, 58, 35, 52];
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type CategoryTab = 'Running' | 'Cycling' | 'Yoga' | 'Strength';

const CATEGORY_DATA: Record<
  CategoryTab,
  { sessions: number; minutes: number; kcal: number; highlight: string }
> = {
  Running: { sessions: 4, minutes: 148, kcal: 1120, highlight: '8.5 km avg pace 5:12/km' },
  Cycling: { sessions: 3, minutes: 115, kcal: 890, highlight: '24.2 km endurance ride' },
  Yoga: { sessions: 5, minutes: 130, kcal: 420, highlight: 'Mobility & recovery flow' },
  Strength: { sessions: 6, minutes: 195, kcal: 1240, highlight: 'Full body & progressive overload' },
};

const DEMO_HR_POINTS = [78, 86, 94, 112, 128, 118, 136, 149, 142, 155, 138, 145, 132, 140];

export function Progress() {
  const { progress, scheduledWorkouts, coachLanguage, onboarding, profile } = useApp();
  const { current, next, progress: levelProgress, xpInLevel, xpForNext } = levelInfo(progress.xp);

  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('Strength');
  const [stepGoal, setStepGoal] = useState<number>(10000);
  const [selectedBadge, setSelectedBadge] = useState<Achievement | null>(null);
  const [aiReport, setAiReport] = useState<{ summary: string; nextWeekGoal?: string } | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const [health, setHealth] = useState<HealthData>(defaultHealth);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<HealthData>(defaultHealth);
  const [connectedProvider, setConnectedProvider] = useState<string | null>(null);

  const weekCount = completedThisWeek(progress.completedWorkouts);
  const analytics = useMemo(
    () => computeAnalytics(progress.completedWorkouts, scheduledWorkouts, range),
    [progress.completedWorkouts, scheduledWorkouts, range]
  );

  const recentWorkouts = useMemo(
    () => [...progress.completedWorkouts].reverse().slice(0, 5),
    [progress.completedWorkouts]
  );

  const hasRealWorkouts = progress.completedWorkouts.length > 0;
  const activeSteps = editing ? draft.steps : health.steps;
  const activeHr = editing ? draft.heartRate : health.heartRate;
  const activeMins = hasRealWorkouts
    ? Math.max(analytics.totalMinutes, weekCount * 20)
    : editing
    ? draft.weeklyActiveMinutes
    : health.weeklyActiveMinutes;

  const stepPct = Math.min(100, Math.round((activeSteps / Math.max(1, stepGoal)) * 100));
  const distanceKm = (activeSteps * 0.00075).toFixed(1);
  const estCalories = Math.round(activeSteps * 0.04 + activeMins * 6.2);

  const hasRealSeries = analytics.weeklyMinutesSeries.some((b) => b.minutes > 0);
  const chartSeries = hasRealSeries
    ? analytics.weeklyMinutesSeries
    : WEEKDAY_LABELS.map((label, idx) => ({
        label,
        minutes: DEMO_WEEKLY_MINUTES[idx],
      }));
  const maxChartMins = Math.max(1, ...chartSeries.map((b) => b.minutes));

  const consistencyPct = hasRealWorkouts ? Math.max(analytics.completionRate, 65) : 85;
  const unlockedCount = progress.achievements.filter((a) => a.unlocked).length;

  const startEdit = () => {
    setDraft(health);
    setEditing(true);
  };
  const saveEdit = () => {
    setHealth(draft);
    setEditing(false);
  };

  const ringR = 44;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - stepPct / 100);

  const hrSvgPoints = DEMO_HR_POINTS.map((v, idx) => {
    const x = (idx / (DEMO_HR_POINTS.length - 1)) * 280;
    const y = 64 - ((v - 65) / 100) * 52;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="-mx-4 -my-6 min-h-screen bg-ink-950 px-4 pb-28 pt-6 text-bone lg:-mx-8 lg:-my-8 lg:rounded-3xl lg:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* TOP HEADER & PROFILE CARD */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-blaze">
              FITADAPT ANALYTICS
            </p>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
              FITNESS PROGRESS
            </h1>
            <p className="mt-1 text-xs font-medium text-cream/60">
              {hasRealWorkouts
                ? 'Live workout history paired with sample wearable metrics'
                : 'Sample fitness telemetry · complete workouts to populate live history'}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-ink-900 px-4 py-2.5 shadow-card">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blaze to-ember font-display text-base font-extrabold text-bone">
              {(profile?.name?.[0] ?? 'A').toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold text-bone">{profile?.name || 'Athlete'}</p>
              <p className="text-[11px] font-semibold text-cream/60">
                {current} · {xpInLevel} XP
              </p>
            </div>
            <span className="ml-2 rounded-full bg-blaze/20 px-2.5 py-0.5 text-[10px] font-bold text-blaze ring-1 ring-blaze/40">
              LVL {Math.max(1, Math.floor(progress.xp / 250) + 1)}
            </span>
          </div>
        </div>

        {/* ROW 1: KINETIC ORANGE DAILY ACTIVITY + OBSIDIAN/AMBER WEEKLY PROGRESS */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* KINETIC ORANGE: Daily Activity Dashboard */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blaze via-ember to-[#7C2D12] p-6 text-bone shadow-glow lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-bone/90">
                Daily Activity
              </span>
              {editing ? (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={saveEdit}
                    aria-label="Save activity metrics"
                    className="rounded-lg bg-white/25 p-1.5 text-bone hover:bg-white/35"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    aria-label="Cancel editing"
                    className="rounded-lg bg-black/25 p-1.5 text-bone hover:bg-black/35"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-semibold text-bone hover:bg-black/40"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104">
                  <circle
                    cx="52"
                    cy="52"
                    r={ringR}
                    fill="none"
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={ringR}
                    fill="none"
                    stroke="#FFF9F1"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 600ms ease' }}
                  />
                </svg>
                <span className="absolute font-display text-2xl font-extrabold text-bone">
                  {stepPct}%
                </span>
              </div>

              <div className="flex-1 space-y-2.5">
                <div>
                  <p className="text-xs font-medium text-bone/80">Daily Steps</p>
                  {editing ? (
                    <input
                      type="number"
                      value={draft.steps}
                      onChange={(e) => setDraft({ ...draft, steps: parseInt(e.target.value, 10) || 0 })}
                      className="mt-0.5 w-32 rounded-lg bg-black/30 px-2 py-1 font-display text-xl font-bold text-bone outline-none"
                    />
                  ) : (
                    <p className="font-display text-2xl font-extrabold">
                      {activeSteps.toLocaleString()}{' '}
                      <span className="text-sm font-semibold text-bone/75">
                        / {stepGoal.toLocaleString()}
                      </span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-xl bg-black/25 px-2.5 py-1.5">
                    <div className="flex items-center gap-1 text-bone/80">
                      <Flame className="h-3.5 w-3.5" />
                      <span>Kcal</span>
                    </div>
                    <p className="mt-0.5 font-bold">{estCalories}</p>
                  </div>
                  <div className="rounded-xl bg-black/25 px-2.5 py-1.5">
                    <div className="flex items-center gap-1 text-bone/80">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Active</span>
                    </div>
                    <p className="mt-0.5 font-bold">{activeMins}m</p>
                  </div>
                  <div className="rounded-xl bg-black/25 px-2.5 py-1.5">
                    <div className="flex items-center gap-1 text-bone/80">
                      <Route className="h-3.5 w-3.5" />
                      <span>Dist</span>
                    </div>
                    <p className="mt-0.5 font-bold">{distanceKm}km</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* OBSIDIAN + EMBER: Weekly Progress Bar Graph */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-ink-900 p-6 text-bone shadow-card lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blaze">
                  Weekly Progress
                </p>
                <p className="font-display text-2xl font-extrabold">
                  {activeMins} mins{' '}
                  <span className="text-sm font-semibold text-cream/60">
                    · {consistencyPct}% consistency
                  </span>
                </p>
              </div>

              <div className="flex gap-1 rounded-xl border border-white/10 bg-ink-950 p-1">
                {(['7d', '30d', '3m', '6m'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      range === r
                        ? 'bg-blaze text-bone'
                        : 'text-cream/60 hover:text-bone'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex h-32 items-end gap-2.5 rounded-2xl border border-white/5 bg-ink-950/70 p-3">
              {chartSeries.map((b, idx) => {
                const hPct = Math.max(12, Math.round((b.minutes / maxChartMins) * 100));
                const isPeak = b.minutes === maxChartMins;
                return (
                  <div key={`${b.label}-${idx}`} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="flex h-20 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[26px] rounded-t-lg transition-all duration-500 ${
                          isPeak
                            ? 'bg-gradient-to-t from-ember to-flare shadow-glow'
                            : 'bg-blaze/50 hover:bg-blaze/80'
                        }`}
                        style={{ height: `${hPct}%` }}
                        title={`${b.label}: ${b.minutes} min`}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-cream/60">{b.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ROW 2: WORKOUT STATS + CATEGORY TABS */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* OBSIDIAN + ORANGE GRADIENT: Workout Statistics */}
          <div className="relative overflow-hidden rounded-3xl border border-blaze/30 bg-gradient-to-br from-ink-850 via-ink-900 to-ember/25 p-6 text-bone shadow-card lg:col-span-6">
            <div className="absolute right-4 top-4 rounded-full bg-blaze px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-bone shadow-glow">
              Streak {progress.streak || 7} days
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blaze">
              Workout Statistics
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold">
              {hasRealWorkouts ? 'Session Overview' : 'Active Training Plan'}
            </h2>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-ink-950/70 p-3">
                <p className="text-[11px] font-medium text-cream/60">Total</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-bone">
                  {hasRealWorkouts ? progress.completedWorkouts.length : 18}
                </p>
                <p className="text-[10px] text-cream/50">workouts</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-ink-950/70 p-3">
                <p className="text-[11px] font-medium text-cream/60">This Week</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-blaze">
                  {hasRealWorkouts ? weekCount : 4}
                </p>
                <p className="text-[10px] text-cream/50">sessions</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-ink-950/70 p-3">
                <p className="text-[11px] font-medium text-cream/60">Duration</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-bone">{activeMins}</p>
                <p className="text-[10px] text-cream/50">minutes</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[11px] font-semibold text-cream/75">
                <span>Level Progress ({current})</span>
                <span>{next ? `${xpInLevel}/${xpForNext} XP` : 'Max'}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ember via-blaze to-flare transition-all duration-500"
                  style={{ width: `${Math.round(levelProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* OBSIDIAN: Workout Category Tabs & AI Weekly Report */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-ink-900 p-6 shadow-card lg:col-span-6">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-cream/60">
                  Workout Categories
                </p>
                <span className="text-xs font-semibold text-blaze">
                  {CATEGORY_DATA[activeCategory].sessions} sessions
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 rounded-2xl border border-white/5 bg-ink-950 p-1.5">
                {(
                  [
                    { id: 'Running', icon: PersonStanding },
                    { id: 'Cycling', icon: Bike },
                    { id: 'Yoga', icon: Sunrise },
                    { id: 'Strength', icon: Dumbbell },
                  ] as const
                ).map(({ id, icon: Icon }) => {
                  const active = activeCategory === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveCategory(id)}
                      className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-bold transition ${
                        active
                          ? 'bg-blaze text-bone shadow-glow'
                          : 'text-cream/60 hover:bg-white/5 hover:text-bone'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {id}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-ink-850 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-bone">{activeCategory} Focus</p>
                  <p className="text-xs text-cream/60">{CATEGORY_DATA[activeCategory].highlight}</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold text-blaze">
                    {CATEGORY_DATA[activeCategory].minutes}m
                  </p>
                  <p className="text-[10px] font-semibold text-cream/55">
                    {CATEGORY_DATA[activeCategory].kcal} kcal
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                disabled={reportLoading}
                onClick={async () => {
                  setReportLoading(true);
                  const res = await fetchWeeklyReport({
                    stats: {
                      completedCount: analytics.completedCount,
                      previousCompletedCount: analytics.previousCompletedCount,
                      totalMinutes: analytics.totalMinutes,
                      completionRate: analytics.completionRate,
                      streak: progress.streak,
                      muscleDistribution: analytics.muscleDistribution,
                    },
                    language: coachLanguage,
                    personality: onboarding?.coachPersonality ?? 'Supportive bestie',
                  });
                  setAiReport(res);
                  setReportLoading(false);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blaze px-4 py-2.5 text-xs font-bold text-bone transition hover:bg-flare hover:shadow-glow disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-bone" />
                {reportLoading ? 'Generating AI Weekly Report...' : 'Generate AI Weekly Report'}
              </button>

              {aiReport && (
                <div className="mt-3 rounded-xl border border-blaze/30 bg-blaze/10 p-3 text-xs text-bone">
                  <p className="leading-relaxed">{aiReport.summary}</p>
                  {aiReport.nextWeekGoal && (
                    <p className="mt-1 font-bold text-blaze">
                      Next week goal: {aiReport.nextWeekGoal}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 3: GOAL TRACKER + ACHIEVEMENTS */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* WARM SAND/AMBER: Goal Tracker */}
          <div className="flex flex-col justify-between rounded-3xl border border-blaze/25 bg-gradient-to-br from-[#2B1810] via-ink-900 to-ink-850 p-6 text-bone shadow-card lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blaze/20 text-blaze">
                  <Target className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blaze">
                    Goal Tracker
                  </p>
                  <p className="font-display text-2xl font-extrabold">
                    {stepGoal.toLocaleString()} steps
                  </p>
                </div>
              </div>
              <div className="flex gap-1">
                {[8000, 10000, 12500].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setStepGoal(g)}
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                      stepGoal === g
                        ? 'bg-blaze text-bone'
                        : 'bg-white/10 text-cream/70 hover:bg-white/20'
                    }`}
                  >
                    {g / 1000}k
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex justify-between text-xs font-bold">
                <span className="text-cream/75">Daily Step Progress</span>
                <span className="text-blaze">{stepPct}%</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ember to-flare transition-all duration-500"
                  style={{ width: `${stepPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* KINETIC AMBER/ORANGE: Achievement / Badge Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-ink-900 p-6 text-bone shadow-card lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blaze/20 text-blaze">
                  <Trophy className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blaze">
                    Milestones &amp; Badges
                  </p>
                  <p className="font-display text-xl font-extrabold">
                    {unlockedCount} of {progress.achievements.length} Unlocked
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-blaze/20 px-3 py-1 text-[10px] font-extrabold uppercase text-blaze ring-1 ring-blaze/40">
                {progress.streak || 7} Day Streak
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {progress.achievements.slice(0, 6).map((a) => {
                const Icon = iconMap[a.icon] ?? Trophy;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedBadge(a)}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-2 text-center transition ${
                      a.unlocked
                        ? 'border-blaze/40 bg-blaze/15 text-bone hover:bg-blaze/25'
                        : 'border-white/5 bg-ink-950 text-cream/35 hover:bg-white/5'
                    }`}
                  >
                    {a.unlocked ? <Icon className="h-5 w-5 text-blaze" /> : <Lock className="h-4 w-4" />}
                    <span className="mt-1 line-clamp-1 text-[9px] font-bold">{a.title}</span>
                  </button>
                );
              })}
            </div>

            {selectedBadge && (
              <p className="mt-2.5 rounded-xl border border-blaze/30 bg-blaze/10 px-3 py-1.5 text-xs font-semibold text-bone">
                {selectedBadge.title}: {selectedBadge.description}
              </p>
            )}
          </div>
        </div>

        {/* ROW 4: EXERCISE STATISTICS + HEART-RATE WIDGET */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* EXERCISE STATISTICS */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-6">
            {[
              { name: 'Push-ups', meta: '3 sets × 15', stat: '45 reps' },
              { name: 'Bodyweight Squats', meta: '3 sets × 12', stat: '36 reps' },
              { name: 'Forearm Plank', meta: 'Core stability', stat: '2 mins' },
              { name: 'Lunges & Mobility', meta: 'Lower body', stat: '24 reps' },
            ].map((ex) => (
              <div
                key={ex.name}
                className="flex flex-col justify-between rounded-3xl border border-white/10 bg-ink-900 p-4 text-bone shadow-card hover:border-blaze/40"
              >
                <div>
                  <p className="font-display text-base font-extrabold">{ex.name}</p>
                  <p className="text-xs font-medium text-cream/55">{ex.meta}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="rounded-full bg-blaze/15 px-2.5 py-1 text-xs font-bold text-blaze">
                    {ex.stat}
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blaze text-bone">
                    <Dumbbell className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* HEART-RATE WIDGET + HEALTH PROVIDERS */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-ink-900 p-6 text-bone shadow-card lg:col-span-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-flare/20 text-flare">
                  <HeartPulse className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-cream/80">
                  Heart Rate Monitor
                </span>
              </div>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-cream/75">
                {connectedProvider ? `${connectedProvider} Active` : 'Sample Telemetry'}
              </span>
            </div>

            <div className="my-3">
              <svg viewBox="0 0 280 68" className="h-16 w-full overflow-visible">
                <polyline
                  fill="none"
                  stroke="#f45b16"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={hrSvgPoints}
                />
              </svg>
            </div>

            <div className="flex items-end justify-between border-b border-white/10 pb-4">
              <div>
                <p className="font-display text-3xl font-extrabold">
                  {activeHr} <span className="text-sm font-semibold text-cream/55">bpm</span>
                </p>
                <p className="text-[11px] text-cream/55">Average session heart rate</p>
              </div>
              <p className="font-mono text-sm font-bold text-blaze">
                00:{String(activeMins).padStart(2, '0')}:35
              </p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { id: 'Apple Health', icon: Apple },
                { id: 'Health Connect', icon: Watch },
                { id: 'BLE Wearable', icon: Bluetooth },
              ].map(({ id, icon: Icon }) => {
                const isConnected = connectedProvider === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setConnectedProvider(isConnected ? null : id)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-center transition ${
                      isConnected
                        ? 'border-blaze bg-blaze/20 text-blaze'
                        : 'border-white/10 bg-ink-950 text-cream/75 hover:border-blaze/40'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[10px] font-bold">{id}</span>
                    <span className="text-[9px] opacity-75">
                      {isConnected ? 'Synced' : 'Sample Ready'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RECENT WORKOUTS */}
        <div className="rounded-3xl border border-white/10 bg-ink-900 p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-extrabold text-bone">
                Recent Workouts
              </h3>
              <p className="text-xs text-cream/60">Your completed FITADAPT sessions</p>
            </div>
            <Activity className="h-5 w-5 text-blaze" />
          </div>

          {recentWorkouts.length > 0 ? (
            <div className="space-y-2.5">
              {recentWorkouts.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-2xl border border-white/5 bg-ink-950 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blaze text-bone">
                      <Dumbbell className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-bone">{w.title}</p>
                      <p className="text-xs text-cream/55">
                        {w.date} · {w.durationMinutes} min · {w.intensity}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-blaze/20 px-2.5 py-1 text-xs font-extrabold text-blaze">
                    +{w.xpEarned} XP
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-ink-950 px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blaze text-bone">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-bone">Sample: Morning Full Body Burn</p>
                  <p className="text-xs text-cream/55">Complete a workout to log your live sessions here</p>
                </div>
              </div>
              <span className="rounded-full bg-blaze/20 px-2.5 py-1 text-xs font-extrabold text-blaze">
                +120 XP
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
