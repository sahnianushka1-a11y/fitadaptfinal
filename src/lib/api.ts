
import type { GeneratedWorkout, OnboardingData } from '@/types';
import { normalizeWorkout } from '@/lib/exerciseNormalizer';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8787';

export interface GenerateParams {
  goal: string;
  level: string;
  minutes: number;
  equipment: string[];
  soreness: string;
  energy: string;
  limitations: string;
  coachLanguage: string;
  coachPersonality: string;
}

function mapLevel(level: string): string {
  const l = level.toLowerCase();
  if (l.includes('begin')) return 'beginner';
  if (l.includes('adv')) return 'advanced';
  return 'intermediate';
}

function mapGoal(goal: string): string {
  const g = goal.toLowerCase();
  if (g.includes('strength')) return 'build strength';
  if (g.includes('stamina')) return 'improve stamina';
  if (g.includes('mobility')) return 'improve mobility';
  if (g.includes('weight')) return 'weight management';
  return 'general fitness';
}

function normalizeEquipment(equipment: string[]): string[] {
  return equipment
    .filter((e) => e !== 'No equipment')
    .map((e) => e.toLowerCase().replace('yoga mat', 'mat'));
}

export function paramsFromOnboarding(
  onboarding: OnboardingData,
  energy: string,
  soreness: string
): GenerateParams {
  return {
    goal: mapGoal(onboarding.goal),
    level: mapLevel(onboarding.level),
    minutes: onboarding.workoutDuration,
    equipment: normalizeEquipment(onboarding.equipment),
    soreness: soreness.toLowerCase(),
    energy: energy.toLowerCase(),
    limitations: onboarding.limitations || onboarding.avoidMovements || '',
    coachLanguage: onboarding.coachLanguage,
    coachPersonality: onboarding.coachPersonality,
  };
}

export interface WorkoutResponse {
  data?: GeneratedWorkout;
  error?: string;
  offline?: boolean;
}

function extractWorkout(payload: unknown): GeneratedWorkout | null {
  if (!payload || typeof payload !== 'object') return null;

  const o = payload as Record<string, unknown>;
  const source = typeof o.source === 'string' ? o.source : undefined;

  const candidate =
    o.workout && typeof o.workout === 'object'
      ? o.workout
      : o.data && typeof o.data === 'object'
      ? o.data
      : o;

  const normalized = normalizeWorkout(candidate);
  if (!normalized) return null;
  return source ? { ...normalized, source } : normalized;
}

export async function generateWorkout(
  params: GenerateParams
): Promise<WorkoutResponse> {
  try {
    const res = await fetch(`${API_URL}/api/workout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile: params }),
      signal: AbortSignal.timeout(60000),
    });

    if (!res.ok) {
      const result = await res.json().catch(() => ({}));
      return {
        error: result.error ||
          `The coach backend returned an error (${res.status}). Try again.`,
      };
    }

    const json = await res.json();
    const workout = extractWorkout(json);

    if (!workout) {
      return {
        error: 'The backend returned an unexpected workout format.',
      };
    }

    return { data: workout };

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';

    if (message.toLowerCase().includes('timeout') ||
        message.toLowerCase().includes('abort')) {
      return {
        offline: true,
        error: 'The coach is taking too long. Please try again.',
      };
    }

    return {
      offline: true,
      error: 'Could not reach your workout backend. Make sure it is running.',
    };
  }
}

export interface CoachChatResponse {
  reply: string;
  action?: 'none' | 'generate_workout' | 'substitute_exercise';
  suggestedWorkoutParams?: {
    minutes?: number;
    energy?: string;
    soreness?: string;
  };
  substituteExercise?: {
    name: string;
    sets: number;
    reps: string;
    instructions: string;
    restSeconds: number;
  };
  source?: string;
}

export async function sendCoachChat(payload: {
  message: string;
  history: { role: 'user' | 'coach'; text: string }[];
  context: Record<string, unknown>;
}): Promise<CoachChatResponse> {
  try {
    const res = await fetch(`${API_URL}/api/coach/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error('Coach chat HTTP error');
    return await res.json();
  } catch {
    return {
      reply: 'I am having trouble reaching the AI backend right now, but you can still adjust your workout or use live form tracking.',
      action: 'none',
      source: 'offline-fallback',
    };
  }
}

export async function fetchFormFeedback(payload: {
  exerciseName: string;
  movementPhase: string;
  detectedIssue: string;
  issueSeverity: string;
  reps: number;
  language: string;
  personality: string;
}): Promise<{ cue: string; source?: string }> {
  try {
    const res = await fetch(`${API_URL}/api/coach/form-feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error('Form feedback HTTP error');
    return await res.json();
  } catch {
    return { cue: payload.detectedIssue, source: 'local-fallback' };
  }
}

export async function fetchWeeklyReport(payload: {
  stats: Record<string, unknown>;
  language: string;
  personality: string;
}): Promise<{ summary: string; nextWeekGoal?: string; source?: string }> {
  try {
    const res = await fetch(`${API_URL}/api/coach/weekly-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error('Weekly report HTTP error');
    return await res.json();
  } catch {
    return {
      summary: 'Weekly AI summary is temporarily unavailable; check your recorded analytics above.',
      source: 'offline-fallback',
    };
  }
}


