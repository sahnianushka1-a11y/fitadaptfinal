import type { Exercise } from '@/types';
import {
  buildUniversalExerciseDefinition,
  type UniversalExerciseDefinition,
} from '@/lib/exerciseIntelligence';
import type { ExerciseAnimationSpec } from '@/lib/exerciseAnimations';

export type ResolvedMediaSourceType =
  | 'verified-video'
  | 'procedural-avatar'
  | 'unavailable';

export interface ResolvedExerciseMedia {
  exerciseId: string;
  exerciseName: string;
  sourceType: ResolvedMediaSourceType;
  videoUrl?: string;
  animationSpec: ExerciseAnimationSpec | null;
  equipmentFree: boolean;
  rejectedEquipmentMatch: boolean;
  category: UniversalExerciseDefinition['category'];
  bodyParts: string[];
  reason: string;
}

const DISALLOWED_EQUIPMENT_TERMS = [
  'dumbbell',
  'barbell',
  'kettlebell',
  'resistance band',
  'cable',
  'machine',
  'smith',
  'bench press',
  'weight bench',
  'exercise ball',
  'swiss ball',
  'trx',
  'medicine ball',
  'plate',
];

/**
 * Verified equipment-free local MP4 assets already present in /public/exercises/.
 * Only used as an optional high-res supplement; procedural avatar is always available offline.
 */
const VERIFIED_LOCAL_VIDEOS: Record<string, string> = {
  squat: '/exercises/squat.gif.mp4',
  pushup: '/exercises/push-up.mp4',
  necktilt: '/exercises/necktilt.mp4',
};

const MEDIA_CACHE_KEY = 'fitadapt:media-resolver-cache';

function loadMediaCache(): Record<string, ResolvedExerciseMedia> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(MEDIA_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ResolvedExerciseMedia>) : {};
  } catch {
    return {};
  }
}

function saveMediaCache(cache: Record<string, ResolvedExerciseMedia>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(MEDIA_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function isEquipmentFreeText(text: string): boolean {
  const lower = text.toLowerCase();
  return !DISALLOWED_EQUIPMENT_TERMS.some((term) => lower.includes(term));
}

export function resolveExerciseMedia(
  raw: Partial<Exercise> & Record<string, unknown>,
  index = 0
): ResolvedExerciseMedia {
  const def = buildUniversalExerciseDefinition(raw, index);
  const equipmentField = String(raw.equipment ?? def.normalized.equipment ?? '').toLowerCase();
  const combinedText = `${def.exerciseName} ${equipmentField} ${def.normalized.instructions}`;

  const equipmentFree = isEquipmentFreeText(combinedText);

  const cache = loadMediaCache();
  const cached = cache[def.exerciseId];
  if (cached && cached.equipmentFree === equipmentFree) {
    return cached;
  }

  // Reject equipment-based variations from showing misleading equipment demos
  if (!equipmentFree) {
    const rejected: ResolvedExerciseMedia = {
      exerciseId: def.exerciseId,
      exerciseName: def.exerciseName,
      sourceType: 'unavailable',
      animationSpec: null,
      equipmentFree: false,
      rejectedEquipmentMatch: true,
      category: def.category,
      bodyParts: def.bodyParts,
      reason: 'Equipment-based demonstration rejected under equipment-free media policy.',
    };
    cache[def.exerciseId] = rejected;
    saveMediaCache(cache);
    return rejected;
  }

  const verifiedVideo = def.normalized.animationKey
    ? VERIFIED_LOCAL_VIDEOS[def.normalized.animationKey]
    : undefined;

  let resolved: ResolvedExerciseMedia;
  if (def.animationDefinition) {
    resolved = {
      exerciseId: def.exerciseId,
      exerciseName: def.exerciseName,
      sourceType: 'procedural-avatar',
      videoUrl: verifiedVideo,
      animationSpec: def.animationDefinition,
      equipmentFree: true,
      rejectedEquipmentMatch: false,
      category: def.category,
      bodyParts: def.bodyParts,
      reason:
        def.animationSource === 'verified-template'
          ? 'Resolved equipment-free procedural trainer + verified asset.'
          : 'Synthesized from equipment-free movement primitives.',
    };
  } else if (verifiedVideo) {
    resolved = {
      exerciseId: def.exerciseId,
      exerciseName: def.exerciseName,
      sourceType: 'verified-video',
      videoUrl: verifiedVideo,
      animationSpec: null,
      equipmentFree: true,
      rejectedEquipmentMatch: false,
      category: def.category,
      bodyParts: def.bodyParts,
      reason: 'Resolved verified local equipment-free video.',
    };
  } else {
    resolved = {
      exerciseId: def.exerciseId,
      exerciseName: def.exerciseName,
      sourceType: 'unavailable',
      animationSpec: null,
      equipmentFree: true,
      rejectedEquipmentMatch: false,
      category: def.category,
      bodyParts: def.bodyParts,
      reason: 'No verified equipment-free demonstration available for this movement.',
    };
  }

  cache[def.exerciseId] = resolved;
  saveMediaCache(cache);
  return resolved;
}
