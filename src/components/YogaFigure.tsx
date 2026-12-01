import { useMemo } from 'react';
import { ExerciseAnimator } from '@/components/ExerciseAnimator';
import { normalizeExercise } from '@/lib/exerciseNormalizer';
import type { YogaKind } from '@/lib/yogaLibrary';

interface YogaFigureProps {
  poseId?: string;
  kind: YogaKind;
  poseName: string;
  playing?: boolean;
}

const PROCEDURAL_MAP: Record<string, string> = {
  'cat-cow': 'Cat-Cow',
  'child-pose': "Child's Pose",
  'bird-dog': 'Bird Dog',
  cobra: 'Cobra Pose',
  'supported-forward-fold': 'Forward Fold',
  'neck-awareness': 'Neck Tilt',
  'standing-side-stretch': 'Side Bend',
  'seated-side-bend': 'Side Bend',
  'supported-bridge': 'Glute Bridge',
  'low-lunge': 'Lunge',
  'shoulder-rolls': 'Arm Circles',
  'wall-chest-opener': 'Shoulder Stretch',
  'wall-calf-stretch': 'Calf Raises',
};

function MeditationScene({ poseName }: { poseName: string }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#17132b] via-[#13162b] to-[#0b0e1c] p-4">
      <svg
        viewBox="0 0 320 260"
        className="h-full max-h-64 w-full"
        role="img"
        aria-label={`${poseName} animated meditation`}
      >
        <defs>
          <radialGradient id="medHalo" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="medAura" cx="50%" cy="60%" r="45%">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient aura */}
        <circle cx="160" cy="145" r="115" fill="url(#medAura)" />

        {/* Pulsating golden halo behind head */}
        <circle cx="160" cy="86" r="56" fill="url(#medHalo)">
          <animate attributeName="r" values="50;62;50" dur="4.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.75;1;0.75" dur="4.5s" repeatCount="indefinite" />
        </circle>
        <circle
          cx="160"
          cy="86"
          r="34"
          fill="none"
          stroke="#fcd34d"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        >
          <animate attributeName="r" values="32;38;32" dur="4.5s" repeatCount="indefinite" />
        </circle>

        {/* Floating light particles */}
        {[
          { cx: 92, cy: 170, dur: '5.5s', delay: '0s' },
          { cx: 228, cy: 165, dur: '6.2s', delay: '1.2s' },
          { cx: 118, cy: 115, dur: '4.8s', delay: '0.6s' },
          { cx: 204, cy: 110, dur: '5.8s', delay: '2.0s' },
        ].map((p, idx) => (
          <circle key={idx} cx={p.cx} cy={p.cy} r="2.3" fill="#fde68a" opacity="0.7">
            <animate
              attributeName="cy"
              values={`${p.cy};${p.cy - 28};${p.cy}`}
              dur={p.dur}
              begin={p.delay}
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0.2;0.85;0.2"
              dur={p.dur}
              begin={p.delay}
              repeatCount="indefinite"
            />
          </circle>
        ))}

        {/* Mat */}
        <ellipse cx="160" cy="212" rx="92" ry="14" fill="#312e81" fillOpacity="0.45" />

        {/* Cross-legged Sukhasana legs */}
        <path
          d="M 110 198 Q 160 222 210 198 Q 196 178 160 184 Q 124 178 110 198 Z"
          fill="#6d28d9"
          opacity="0.9"
        />
        <path
          d="M 122 195 Q 160 212 198 195"
          fill="none"
          stroke="#c4b5fd"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Breathing torso & shoulders */}
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -3; 0 0"
            dur="4.5s"
            repeatCount="indefinite"
          />

          {/* Torso */}
          <path
            d="M 136 122 Q 160 114 184 122 L 178 184 Q 160 190 142 184 Z"
            fill="#8b5cf6"
          />

          {/* Arms resting on knees, palms upward */}
          <path
            d="M 136 126 Q 114 155 112 188"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 184 126 Q 206 155 208 188"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Palms facing up */}
          <ellipse cx="112" cy="188" rx="7" ry="4" fill="#fde68a" opacity="0.9" />
          <ellipse cx="208" cy="188" rx="7" ry="4" fill="#fde68a" opacity="0.9" />

          {/* Neck & Head */}
          <rect x="154" y="104" width="12" height="14" rx="5" fill="#f1d5c4" />
          <circle cx="160" cy="86" r="20" fill="#f1d5c4" />
          {/* Hair */}
          <path
            d="M 140 84 Q 142 62 160 62 Q 178 62 180 84 Q 170 72 160 74 Q 150 72 140 84 Z"
            fill="#312e81"
          />
          {/* Peaceful closed eyes & gentle smile */}
          <path d="M 150 86 Q 153 89 156 86" fill="none" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 164 86 Q 167 89 170 86" fill="none" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M 155 95 Q 160 98 165 95" fill="none" stroke="#9f1239" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        </g>
      </svg>

      <div className="mt-1 flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1 text-[11px] font-medium text-amber-200">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />
        Guided Breathing · Inhale &amp; Exhale Slowly
      </div>
    </div>
  );
}

function PoseSpecificSvg({ kind, poseName }: { kind: YogaKind; poseName: string }) {
  const isSupine = kind === 'supine' || kind === 'rest' || kind === 'butterfly';
  const isWarrior = kind === 'warrior';
  const isTree = kind === 'tree';
  const isChair = kind === 'chair';
  const isSphinx = kind === 'sphinx';
  const isTwist = kind === 'twist';

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-ink-900 to-ink-950 p-4">
      <svg
        viewBox="0 0 320 240"
        className="h-full max-h-60 w-full"
        role="img"
        aria-label={`${poseName} animated demonstration`}
      >
        {/* Floor / Mat */}
        <line x1="28" y1="206" x2="292" y2="206" stroke="rgba(255,255,255,0.16)" strokeWidth="3" strokeLinecap="round" />

        {isSupine && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2; 0 0" dur="4s" repeatCount="indefinite" />
            {/* Supine body on mat */}
            <circle cx="72" cy="186" r="14" fill="#bef264" />
            <line x1="86" y1="192" x2="175" y2="192" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            {kind === 'butterfly' ? (
              <>
                <line x1="175" y1="192" x2="215" y2="168" stroke="#a3e635" strokeWidth="10" strokeLinecap="round">
                  <animate attributeName="y2" values="168;176;168" dur="3.5s" repeatCount="indefinite" />
                </line>
                <line x1="215" y1="168" x2="250" y2="196" stroke="#a3e635" strokeWidth="9" strokeLinecap="round">
                  <animate attributeName="y1" values="168;176;168" dur="3.5s" repeatCount="indefinite" />
                </line>
              </>
            ) : (
              <line x1="175" y1="192" x2="262" y2="194" stroke="#a3e635" strokeWidth="11" strokeLinecap="round" />
            )}
          </g>
        )}

        {isSphinx && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2.5; 0 0" dur="3.8s" repeatCount="indefinite" />
            <circle cx="222" cy="128" r="14" fill="#bef264" />
            <line x1="212" y1="142" x2="145" y2="192" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            <line x1="145" y1="192" x2="62" y2="196" stroke="#a3e635" strokeWidth="11" strokeLinecap="round" />
            <polyline points="208,148 214,196 244,196" fill="none" stroke="#e2e8f0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {isWarrior && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="3.2s" repeatCount="indefinite" />
            <circle cx="160" cy="54" r="15" fill="#bef264" />
            <line x1="160" y1="70" x2="160" y2="132" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            {/* Extended arms */}
            <line x1="78" y1="84" x2="242" y2="84" stroke="#a3e635" strokeWidth="8" strokeLinecap="round" />
            {/* Warrior legs */}
            <polyline points="160,132 108,158 108,202" fill="none" stroke="#a3e635" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="160" y1="132" x2="220" y2="202" stroke="#65a30d" strokeWidth="11" strokeLinecap="round" />
          </g>
        )}

        {isTree && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2.5; 0 0" dur="3.6s" repeatCount="indefinite" />
            <circle cx="160" cy="48" r="15" fill="#bef264" />
            <line x1="160" y1="64" x2="160" y2="128" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            {/* Arms overhead */}
            <polyline points="160,76 142,40 160,22 178,40 160,76" fill="none" stroke="#a3e635" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            {/* Standing leg + bent tree leg */}
            <line x1="160" y1="128" x2="160" y2="202" stroke="#84cc16" strokeWidth="11" strokeLinecap="round" />
            <polyline points="160,128 192,152 163,164" fill="none" stroke="#a3e635" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {isChair && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 4; 0 0" dur="3s" repeatCount="indefinite" />
            <circle cx="152" cy="64" r="15" fill="#bef264" />
            <line x1="154" y1="80" x2="144" y2="138" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            <line x1="154" y1="84" x2="196" y2="48" stroke="#a3e635" strokeWidth="8" strokeLinecap="round" />
            <polyline points="144,138 176,154 166,202" fill="none" stroke="#a3e635" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {isTwist && (
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-3 160 160; 3 160 160; -3 160 160" dur="4s" repeatCount="indefinite" />
            <circle cx="160" cy="64" r="15" fill="#bef264" />
            <line x1="160" y1="80" x2="160" y2="150" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            <line x1="115" y1="98" x2="205" y2="108" stroke="#a3e635" strokeWidth="8" strokeLinecap="round" />
            <path d="M 122 194 Q 160 206 198 194" fill="none" stroke="#65a30d" strokeWidth="11" strokeLinecap="round" />
          </g>
        )}

        {!isSupine && !isSphinx && !isWarrior && !isTree && !isChair && !isTwist && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="3.8s" repeatCount="indefinite" />
            <circle cx="160" cy="48" r="15" fill="#bef264" />
            <line x1="160" y1="64" x2="160" y2="132" stroke="#84cc16" strokeWidth="14" strokeLinecap="round" />
            <line x1="138" y1="78" x2="130" y2="128" stroke="#a3e635" strokeWidth="8" strokeLinecap="round" />
            <line x1="182" y1="78" x2="190" y2="128" stroke="#a3e635" strokeWidth="8" strokeLinecap="round" />
            <line x1="152" y1="132" x2="150" y2="202" stroke="#84cc16" strokeWidth="11" strokeLinecap="round" />
            <line x1="168" y1="132" x2="170" y2="202" stroke="#a3e635" strokeWidth="11" strokeLinecap="round" />
          </g>
        )}
      </svg>

      <span className="mt-1 rounded-full bg-lime-400/10 px-3 py-0.5 text-[11px] font-medium text-lime-300">
        {poseName} · Live Flow
      </span>
    </div>
  );
}

export function YogaFigure({
  poseId,
  kind,
  poseName,
  playing = true,
}: YogaFigureProps) {
  const mappedName = poseId ? PROCEDURAL_MAP[poseId] : undefined;

  const exercise = useMemo(() => {
    if (!mappedName) return null;
    return normalizeExercise({ name: mappedName, sets: 1, reps: '30s' });
  }, [mappedName]);

  // Special Guided Meditation animation
  if (poseId === 'seated-breathing' || kind === 'seated') {
    return <MeditationScene poseName={poseName} />;
  }

  // Procedural articulated human trainer for poses in ANIMATION_REGISTRY
  if (exercise && exercise.animationKey) {
    return (
      <div className="h-full w-full">
        <ExerciseAnimator
          exercise={exercise}
          autoPlay={playing}
          externalPaused={!playing}
          compact
        />
      </div>
    );
  }

  // Pose-specific animated SVG for remaining yoga postures
  return <PoseSpecificSvg kind={kind} poseName={poseName} />;
}
