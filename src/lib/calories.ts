export function getExerciseMet(exerciseName?: string): number {
  if (!exerciseName) return 4.5;
  const n = exerciseName.toLowerCase();
  if (n.includes('burpee') || n.includes('jump') || n.includes('hiit') || n.includes('sprint')) {
    return 8.0;
  }
  if (n.includes('squat') || n.includes('lunge') || n.includes('push')) {
    return 5.5;
  }
  if (n.includes('plank') || n.includes('bridge') || n.includes('crunch')) {
    return 3.8;
  }
  if (n.includes('stretch') || n.includes('neck') || n.includes('mobility') || n.includes('yoga')) {
    return 2.5;
  }
  return 4.5;
}

export function estimateCaloriesKcal(params: {
  exerciseName?: string;
  activeSeconds: number;
  weightKg?: number | null;
}): number {
  const weight = params.weightKg && params.weightKg > 0 ? params.weightKg : 70;
  const met = getExerciseMet(params.exerciseName);
  const hours = Math.max(0, params.activeSeconds) / 3600;
  return Math.round(met * weight * hours * 10) / 10;
}
