import type {
  CompletedWorkout,
  LifeMode,
  OnboardingData,
} from '@/types';
import type { GenerateParams } from '@/lib/api';

export interface BmiScreening {
  bmi: number | null;
  note: string;
}

export function computeBmiScreening(
  heightCmStr: string,
  weightKgStr: string,
  ageStr: string
): BmiScreening {
  const hCm = parseFloat(heightCmStr);
  const wKg = parseFloat(weightKgStr);
  const age = parseInt(ageStr, 10);

  if (!Number.isFinite(hCm) || !Number.isFinite(wKg) || hCm < 80 || wKg < 20) {
    return { bmi: null, note: 'Height/weight screening unavailable.' };
  }

  const hM = hCm / 100;
  const bmi = Math.round((wKg / (hM * hM)) * 10) / 10;

  if (Number.isFinite(age) && age < 18) {
    return {
      bmi,
      note: `Age ${age} (<18): BMI (${bmi}) is a general screening number only; youth growth requires age- and sex-specific percentiles rather than adult categories.`,
    };
  }

  return {
    bmi,
    note: `BMI screening: ${bmi} (general reference only, not a medical diagnosis).`,
  };
}

export function buildPersonalizedParams(params: {
  onboarding: OnboardingData;
  energy: string;
  soreness: string;
  lifeMode: LifeMode;
  completedWorkouts: CompletedWorkout[];
}): GenerateParams & {
  lifeMode: LifeMode;
  recentWorkouts: string[];
  bmiNote: string;
} {
  const { onboarding, energy, soreness, lifeMode, completedWorkouts } = params;

  // Life Mode duration & intensity adaptations
  let minutes: number = onboarding.workoutDuration;
  if (lifeMode === 'exam' || lifeMode === 'interview') {
    minutes = Math.min(minutes, 20);
  } else if (lifeMode === 'travel' || lifeMode === 'busy') {
    minutes = Math.min(minutes, 15);
  } else if (lifeMode === 'recovery') {
    minutes = Math.min(minutes, 20);
  }

  // Strict equipment constraint
  let equipment = onboarding.equipment
    .filter((e) => e !== 'No equipment')
    .map((e) => e.toLowerCase().replace('yoga mat', 'mat'));

  if (lifeMode === 'travel') {
    equipment = []; // Travel mode = bodyweight / small-space only
  }

  const recentWorkouts = completedWorkouts
    .slice(-5)
    .map((w) => `${w.title} (${w.date}, ${w.intensity})`);

  const bmi = computeBmiScreening(onboarding.height, onboarding.weight, onboarding.age);

  return {
    goal: onboarding.goal.toLowerCase(),
    level: onboarding.level.toLowerCase(),
    minutes,
    equipment,
    soreness: soreness.toLowerCase(),
    energy: energy.toLowerCase(),
    limitations: onboarding.limitations || onboarding.avoidMovements || '',
    coachLanguage: onboarding.coachLanguage,
    coachPersonality: onboarding.coachPersonality,
    lifeMode,
    recentWorkouts,
    bmiNote: bmi.note,
  };
}
