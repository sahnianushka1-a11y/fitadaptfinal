import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Dumbbell,
  Calendar,
  UserCheck,
  Activity,
  MessageSquare,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { weeklyPlanFromOnboarding, todayISO } from '@/lib/storage';
import { generateWorkout } from '@/lib/api';
import { buildPersonalizedParams } from '@/lib/personalization';
import { WeeklyCalendarStrip } from '@/components/planner/WeeklyCalendarStrip';
import { WorkoutCategoryCard } from '@/components/planner/WorkoutCategoryCard';
import type { GeneratedWorkout, Tab } from '@/types';

function resolveCardVisual(title: string, type: 'workout' | 'rest', highlighted = false) {
  const t = title.toLowerCase();
  const baseGrad = highlighted
    ? 'linear-gradient(125deg, #F15A24 0%, #7C2307 55%, #0A0A0A 100%)'
    : 'linear-gradient(125deg, #241610 0%, #141110 65%, #0A0A0A 100%)';

  if (type === 'rest' || t.includes('stretch') || t.includes('mobility') || t.includes('yoga') || t.includes('recover')) {
    return {
      gradient: baseGrad,
      imageSrc: '/planner/stretch-recovery.jpg',
      imageAlt: 'Woman performing a yoga and recovery stretch',
    };
  }
  if (t.includes('leg') || t.includes('lower') || t.includes('glute') || t.includes('squat')) {
    return {
      gradient: baseGrad,
      imageSrc: '/planner/legs-glutes.jpg',
      imageAlt: 'Woman performing a lower-body squat exercise',
    };
  }
  if (t.includes('hiit') || t.includes('cardio') || t.includes('stamina') || t.includes('endurance')) {
    return {
      gradient: baseGrad,
      imageSrc: '/planner/cardio.jpg',
      imageAlt: 'Woman performing a dynamic cardio movement',
    };
  }
  if (t.includes('upper') || t.includes('push') || t.includes('abs') || t.includes('core')) {
    return {
      gradient: baseGrad,
      imageSrc: '/planner/upper-body.jpg',
      imageAlt: 'Woman performing an upper-body and core exercise',
    };
  }
  return {
    gradient: baseGrad,
    imageSrc: '/planner/full-body.jpg',
    imageAlt: 'Woman performing a full-body bodyweight exercise',
  };
}

export function WeeklyPlan({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { onboarding, progress, activeLifeMode } = useApp();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [aiWorkoutsByDate, setAiWorkoutsByDate] = useState<Record<string, GeneratedWorkout>>({});
  const [generatingDate, setGeneratingDate] = useState<string | null>(null);

  const plan = useMemo(() => {
    if (!onboarding) return [];
    const base = weeklyPlanFromOnboarding(onboarding.workoutDuration, onboarding.goal);
    const completedDates = new Set(progress.completedWorkouts.map((w) => w.date));
    return base.map((d) => ({
      ...d,
      completed: d.completed || completedDates.has(d.date),
    }));
  }, [onboarding, progress.completedWorkouts]);

  if (!onboarding) return null;

  const selectedDay = plan.find((p) => p.date === selectedDate) ?? plan[0];
  const selectedAiWorkout = selectedDay ? aiWorkoutsByDate[selectedDay.date] : undefined;

  const handleGenerateForDay = async (dateISO: string) => {
    setGeneratingDate(dateISO);
    const params = buildPersonalizedParams({
      onboarding,
      energy: 'moderate',
      soreness: 'none',
      lifeMode: activeLifeMode.mode,
      completedWorkouts: progress.completedWorkouts,
    });
    const res = await generateWorkout(params);
    if (res.data) {
      setAiWorkoutsByDate((prev) => ({ ...prev, [dateISO]: res.data! }));
    }
    setGeneratingDate(null);
  };

  return (
    <div className="-mx-4 -my-6 min-h-screen bg-[#0A0A0A] px-5 pb-28 pt-5 text-white lg:-mx-8 lg:-my-8 lg:rounded-3xl lg:px-8 lg:pb-12">
      <div className="mx-auto max-w-md space-y-5 lg:max-w-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Back to Home"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/20 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F15A24]">
            AT HOME WORKOUT
          </span>
        </div>

        {/* Heading + Divider */}
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">
              Week 1
            </h1>
          </div>
          {selectedDay && (
            <button
              type="button"
              disabled={generatingDate === selectedDay.date}
              onClick={() => handleGenerateForDay(selectedDay.date)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F15A24] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#ff451f] disabled:opacity-50"
            >
              {generatingDate === selectedDay.date ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {selectedAiWorkout ? 'Regenerate Day' : 'AI Personalize Day'}
            </button>
          )}
        </div>
        <div className="h-px w-full bg-white/10" />

        {/* 7-day horizontal calendar */}
        <WeeklyCalendarStrip
          days={plan}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        {/* Selected Day's Featured Workout */}
        {selectedDay && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#D7F36A]">
              {selectedDay.date === todayISO() ? "Today's Exercise" : `Selected · ${selectedDay.label}`} ({selectedDay.date})
            </p>
            {(() => {
              const title = selectedAiWorkout?.title ?? selectedDay.workoutTitle ?? 'Workout';
              const mins = selectedAiWorkout?.estimatedMinutes ?? onboarding.workoutDuration;
              const vis = resolveCardVisual(title, selectedDay.type, true);
              return (
                <WorkoutCategoryCard
                  title={title.toUpperCase()}
                  durationMinutes={mins}
                  gradient={vis.gradient}
                  imageSrc={vis.imageSrc}
                  imageAlt={vis.imageAlt}
                  isSelected
                  badgeText={selectedDay.date === todayISO() ? 'TODAY' : 'SELECTED'}
                  onClick={() =>
                    onNavigate(selectedDay.type === 'rest' ? 'yoga' : 'workouts')
                  }
                />
              );
            })()}
          </div>
        )}

        {/* Full Week Preview (different workout per day) */}
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
            This Week&apos;s Schedule
          </p>
          {plan
            .filter((d) => d.date !== selectedDate)
            .map((day) => {
              const aiW = aiWorkoutsByDate[day.date];
              const title = aiW?.title ?? day.workoutTitle ?? 'Workout';
              const mins = aiW?.estimatedMinutes ?? (day.type === 'rest' ? 10 : onboarding.workoutDuration);
              const vis = resolveCardVisual(title, day.type, false);
              return (
                <WorkoutCategoryCard
                  key={day.date}
                  title={`${day.label} · ${title.toUpperCase()}`}
                  durationMinutes={mins}
                  gradient={vis.gradient}
                  imageSrc={vis.imageSrc}
                  imageAlt={vis.imageAlt}
                  onClick={() => setSelectedDate(day.date)}
                />
              );
            })}
        </div>
      </div>

      {/* Minimal 5-item Bottom Navigation */}
      <nav
        aria-label="Weekly planner navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#0A0A0A]/95 px-4 py-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {[
            { id: 'workouts' as Tab, label: 'Workout', icon: Dumbbell },
            { id: 'calendar' as Tab, label: 'Calendar', icon: Calendar },
            { id: 'plan' as Tab, label: 'AI Coach', icon: UserCheck },
            { id: 'progress' as Tab, label: 'Progress', icon: Activity },
            { id: 'profile' as Tab, label: 'Chat', icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            const active = item.id === 'plan';
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-label={item.label}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 transition ${
                  active ? 'text-[#F15A24]' : 'text-white/45 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.75} />
                {active && <span className="h-1 w-1 rounded-full bg-[#D7F36A]" />}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
