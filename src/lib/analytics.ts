import type { CompletedWorkout, ScheduledWorkout } from '@/types';
import { daysAgoISO, todayISO } from '@/lib/storage';

export type AnalyticsRange = '7d' | '30d' | '3m' | '6m';

export interface PeriodMetrics {
  completedCount: number;
  scheduledCount: number;
  missedCount: number;
  skippedCount: number;
  completionRate: number;
  totalMinutes: number;
  previousCompletedCount: number;
  previousTotalMinutes: number;
  weeklyMinutesSeries: { label: string; minutes: number }[];
  muscleDistribution: { group: string; count: number }[];
  insights: string[];
}

function rangeDays(range: AnalyticsRange): number {
  switch (range) {
    case '7d':
      return 7;
    case '30d':
      return 30;
    case '3m':
      return 90;
    case '6m':
      return 180;
  }
}

export function computeAnalytics(
  completed: CompletedWorkout[],
  scheduled: ScheduledWorkout[],
  range: AnalyticsRange
): PeriodMetrics {
  const days = rangeDays(range);
  const today = todayISO();
  const startDate = daysAgoISO(days - 1);
  const prevStartDate = daysAgoISO(days * 2 - 1);

  const currentCompleted = completed.filter((w) => w.date >= startDate && w.date <= today);
  const prevCompleted = completed.filter((w) => w.date >= prevStartDate && w.date < startDate);

  const currentScheduled = scheduled.filter((s) => s.date >= startDate && s.date <= today);
  const missedCount = currentScheduled.filter((s) => s.status === 'missed').length;
  const skippedCount = currentScheduled.filter((s) => s.status === 'skipped').length;
  const scheduledTotal = currentScheduled.length;

  const totalMinutes = currentCompleted.reduce((sum, w) => sum + (w.durationMinutes || 0), 0);
  const previousTotalMinutes = prevCompleted.reduce((sum, w) => sum + (w.durationMinutes || 0), 0);

  const completionRate =
    scheduledTotal > 0
      ? Math.round((currentCompleted.length / scheduledTotal) * 100)
      : currentCompleted.length > 0
      ? 100
      : 0;

  // Weekly / daily active minutes bar chart (last 7 buckets)
  const bucketCount = 7;
  const bucketSize = Math.max(1, Math.ceil(days / bucketCount));
  const weeklyMinutesSeries: { label: string; minutes: number }[] = [];

  for (let i = bucketCount - 1; i >= 0; i--) {
    const bEnd = daysAgoISO(i * bucketSize);
    const bStart = daysAgoISO((i + 1) * bucketSize - 1);
    const mins = completed
      .filter((w) => w.date >= bStart && w.date <= bEnd)
      .reduce((s, w) => s + (w.durationMinutes || 0), 0);
    weeklyMinutesSeries.push({
      label: bEnd.slice(5), // MM-DD
      minutes: mins,
    });
  }

  // Muscle-group distribution from actual recorded workouts
  const groupCounts = new Map<string, number>();
  for (const w of currentCompleted) {
    const groups = w.muscleGroups?.length ? w.muscleGroups : ['Full Body'];
    for (const g of groups) {
      groupCounts.set(g, (groupCounts.get(g) ?? 0) + 1);
    }
  }
  const muscleDistribution = Array.from(groupCounts.entries())
    .map(([group, count]) => ({ group, count }))
    .sort((a, b) => b.count - a.count);

  // Honest, data-only insights
  const insights: string[] = [];
  if (currentCompleted.length === 0) {
    insights.push('Complete your first workout in this period to unlock real performance insights.');
  } else {
    insights.push(
      `You completed ${currentCompleted.length} workout${currentCompleted.length === 1 ? '' : 's'} in this period compared with ${prevCompleted.length} in the previous period.`
    );
    insights.push(`You accumulated ${totalMinutes} active workout minutes.`);
    if (skippedCount > 0 || missedCount > 0) {
      insights.push(
        `${skippedCount} skipped and ${missedCount} missed session${missedCount === 1 ? '' : 's'} recorded.`
      );
    }
  }

  return {
    completedCount: currentCompleted.length,
    scheduledCount: scheduledTotal,
    missedCount,
    skippedCount,
    completionRate: Math.min(100, completionRate),
    totalMinutes,
    previousCompletedCount: prevCompleted.length,
    previousTotalMinutes,
    weeklyMinutesSeries,
    muscleDistribution,
    insights,
  };
}
