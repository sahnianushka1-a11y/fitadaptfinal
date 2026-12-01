import type { Exercise, NormalizedExercise } from '@/types';
import { normalizeExercise, resolveExerciseTemplateKey } from '@/lib/exerciseNormalizer';
import { getAnimationSpec, type ExerciseAnimationSpec } from '@/lib/exerciseAnimations';
import { getPoseRule } from '@/lib/poseRules';

export type UniversalCategory =
  | 'Strength'
  | 'Yoga'
  | 'Mobility'
  | 'Stretching'
  | 'Cardio'
  | 'Balance'
  | 'Core'
  | 'Rehabilitation';

export type RepCountingStrategy = 'reps' | 'hold' | 'transitions' | 'limited';

export type AnimationSource = 'verified-template' | 'primitive-synthesized' | 'unsupported';

export interface UniversalExerciseDefinition {
  exerciseId: string;
  exerciseName: string;
  category: UniversalCategory;
  movementPattern: string;
  bodyParts: string[];
  difficulty: NormalizedExercise['difficulty'];
  startingPosition: string;
  movementPhases: NormalizedExercise['movementPhases'];
  expectedLandmarks: number[];
  trackingMetrics: string[];
  repCountingStrategy: RepCountingStrategy;
  safetyInstructions: string;
  animationSource: AnimationSource;
  animationDefinition: ExerciseAnimationSpec | null;
  coachingRules: string[];
  normalized: NormalizedExercise;
}

const CACHE_KEY = 'fitadapt:exercise-intel-cache';

function loadIntelCache(): Record<string, UniversalExerciseDefinition> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UniversalExerciseDefinition>) : {};
  } catch {
    return {};
  }
}

function saveIntelCache(cache: Record<string, UniversalExerciseDefinition>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function slugifyExerciseId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'exercise';
}

function mapUniversalCategory(norm: NormalizedExercise): UniversalCategory {
  const n = norm.name.toLowerCase();
  if (
    n.includes('cat') ||
    n.includes('cow') ||
    n.includes('downward dog') ||
    n.includes('child') ||
    n.includes('yoga') ||
    n.includes('pose') ||
    n.includes('marjaryasana') ||
    n.includes('bitilasana')
  ) {
    return 'Yoga';
  }
  if (n.includes('rehab') || n.includes('gentle') || n.includes('neck')) {
    return 'Rehabilitation';
  }
  if (n.includes('stretch')) return 'Stretching';
  switch (norm.movementCategory) {
    case 'cardio':
      return 'Cardio';
    case 'core':
      return 'Core';
    case 'balance':
      return 'Balance';
    case 'mobility':
      return 'Mobility';
    default:
      return 'Strength';
  }
}

/**
 * Converts any AI-generated or local exercise into a cached UniversalExerciseDefinition.
 * Works 100% offline without Gemini tokens.
 */
export function buildUniversalExerciseDefinition(
  raw: Partial<Exercise> & Record<string, unknown>,
  index = 0
): UniversalExerciseDefinition {
  const norm = normalizeExercise(raw, index);
  const exerciseId = slugifyExerciseId(norm.name);

  const cache = loadIntelCache();
  const cached = cache[exerciseId];
  if (cached && cached.normalized?.instructions === norm.instructions) {
    return cached;
  }

  const exactTemplate = resolveExerciseTemplateKey(norm.name, '');
  const animSpec = getAnimationSpec(norm.animationKey);
  const poseRule = getPoseRule(norm.poseRuleKey);

  const expectedLandmarks: number[] = poseRule
    ? poseRule.requiredAll ?? poseRule.requiredEitherSide?.[0] ?? [11, 12, 23, 24]
    : [];

  let repCountingStrategy: RepCountingStrategy = 'limited';
  if (poseRule) {
    if (norm.name.toLowerCase().includes('cat-cow') || norm.name.toLowerCase().includes('cat cow')) {
      repCountingStrategy = 'transitions';
    } else {
      repCountingStrategy = poseRule.mode === 'hold' ? 'hold' : 'reps';
    }
  }

  const animationSource: AnimationSource = !animSpec
    ? 'unsupported'
    : exactTemplate
    ? 'verified-template'
    : 'primitive-synthesized';

  const def: UniversalExerciseDefinition = {
    exerciseId,
    exerciseName: norm.name,
    category: mapUniversalCategory(norm),
    movementPattern: norm.movementCategory,
    bodyParts: norm.targetJoints,
    difficulty: norm.difficulty,
    startingPosition: norm.startingPosition,
    movementPhases: norm.movementPhases,
    expectedLandmarks,
    trackingMetrics: norm.supportedPoseChecks,
    repCountingStrategy,
    safetyInstructions: norm.safetyInstructions,
    animationSource,
    animationDefinition: animSpec,
    coachingRules: norm.alignmentRequirements,
    normalized: norm,
  };

  cache[exerciseId] = def;
  saveIntelCache(cache);
  return def;
}
