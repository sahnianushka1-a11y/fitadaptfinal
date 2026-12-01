import type { CSSProperties } from 'react';

export type CharacterMode = 'dance' | 'yoga';

interface CharacterAngles {
  torso: number;
  head: number;
  leftArm: number;
  rightArm: number;
  leftForearm: number;
  rightForearm: number;
  leftLeg: number;
  rightLeg: number;
  leftShin: number;
  rightShin: number;
}

interface SharedCharacterProps {
  mode: CharacterMode;
  poseKey: string;
  poseName?: string;
  playing?: boolean;
  videoSrc?: string;
}

interface Vector {
  x: number;
  y: number;
}

const DEFAULT_POSE: CharacterAngles = {
  torso: 0,
  head: 0,
  leftArm: -0.38,
  rightArm: 0.38,
  leftForearm: -0.12,
  rightForearm: 0.12,
  leftLeg: -0.08,
  rightLeg: 0.08,
  leftShin: -0.04,
  rightShin: 0.04,
};

const DANCE_POSES: Record<string, CharacterAngles> = {
  'step-touch': {
    ...DEFAULT_POSE,
    leftArm: -0.95,
    rightArm: 0.55,
    leftForearm: -0.3,
    rightForearm: 0.8,
    leftLeg: -0.28,
    rightLeg: 0.18,
    leftShin: -0.12,
    rightShin: 0.1,
  },
  'side-step': {
    ...DEFAULT_POSE,
    torso: -0.08,
    leftArm: -1.2,
    rightArm: 0.85,
    leftForearm: -0.4,
    rightForearm: 0.5,
    leftLeg: -0.48,
    rightLeg: 0.35,
  },
  'arm-raise': {
    ...DEFAULT_POSE,
    leftArm: -2.65,
    rightArm: 2.65,
    leftForearm: -2.75,
    rightForearm: 2.75,
  },
  'knee-lift': {
    ...DEFAULT_POSE,
    leftArm: -1.1,
    rightArm: 0.8,
    leftForearm: -0.65,
    rightForearm: 0.4,
    leftLeg: -0.1,
    rightLeg: 0.62,
    leftShin: -0.5,
    rightShin: -0.45,
  },
  'low-groove': {
    ...DEFAULT_POSE,
    torso: 0.08,
    leftLeg: -0.42,
    rightLeg: 0.42,
    leftShin: 0.55,
    rightShin: -0.55,
  },
  'hip-twist': {
    ...DEFAULT_POSE,
    torso: 0.18,
    leftArm: -0.9,
    rightArm: 0.9,
    leftForearm: 0.3,
    rightForearm: -0.3,
  },
};

const YOGA_POSES: Record<string, CharacterAngles> = {
  standing: DEFAULT_POSE,
  seated: {
    ...DEFAULT_POSE,
    leftArm: -0.8,
    rightArm: 0.8,
    leftLeg: -1.15,
    rightLeg: 1.15,
    leftShin: 1.45,
    rightShin: -1.45,
  },
  sideStretch: {
    ...DEFAULT_POSE,
    torso: -0.18,
    head: -0.12,
    leftArm: -2.75,
    rightArm: 0.45,
    leftForearm: -2.8,
  },
  forwardFold: {
    ...DEFAULT_POSE,
    torso: 0.8,
    head: 0.55,
    leftArm: 0.75,
    rightArm: -0.75,
    leftForearm: 0.8,
    rightForearm: -0.8,
  },
  twist: {
    ...DEFAULT_POSE,
    torso: 0.22,
    leftArm: -0.9,
    rightArm: 0.9,
    leftForearm: 0.55,
    rightForearm: -0.55,
  },
  butterfly: {
    ...DEFAULT_POSE,
    leftLeg: -1.05,
    rightLeg: 1.05,
    leftShin: 1.3,
    rightShin: -1.3,
    leftArm: -0.9,
    rightArm: 0.9,
    leftForearm: 0.65,
    rightForearm: -0.65,
  },
  lunge: {
    ...DEFAULT_POSE,
    leftLeg: -0.55,
    rightLeg: 0.65,
    leftShin: 0.85,
    rightShin: -0.35,
    leftArm: -2.7,
    rightArm: 2.7,
    leftForearm: -2.7,
    rightForearm: 2.7,
  },
  warrior: {
    ...DEFAULT_POSE,
    leftLeg: -0.65,
    rightLeg: 0.65,
    leftShin: 0.25,
    rightShin: -0.25,
    leftArm: -1.55,
    rightArm: 1.55,
    leftForearm: -1.55,
    rightForearm: 1.55,
  },
  tree: {
    ...DEFAULT_POSE,
    leftArm: -2.65,
    rightArm: 2.65,
    leftForearm: -2.7,
    rightForearm: 2.7,
    rightLeg: 0.05,
    rightShin: -1.25,
  },
  chair: {
    ...DEFAULT_POSE,
    leftArm: -2.65,
    rightArm: 2.65,
    leftForearm: -2.7,
    rightForearm: 2.7,
    leftLeg: -0.48,
    rightLeg: 0.48,
    leftShin: 0.65,
    rightShin: -0.65,
  },
  tabletop: {
    ...DEFAULT_POSE,
    torso: 0.65,
    leftArm: -1.45,
    rightArm: 1.45,
    leftLeg: -1.5,
    rightLeg: 1.5,
    leftShin: 0.1,
    rightShin: -0.1,
  },
  birdDog: {
    ...DEFAULT_POSE,
    torso: 0.65,
    leftArm: -2.1,
    rightArm: 1.45,
    leftLeg: -1.5,
    rightLeg: 2.1,
  },
  child: {
    ...DEFAULT_POSE,
    torso: 1.05,
    head: 0.75,
    leftArm: -1.45,
    rightArm: 1.45,
    leftLeg: -1.0,
    rightLeg: 1.0,
    leftShin: 1.3,
    rightShin: -1.3,
  },
  bridge: {
    ...DEFAULT_POSE,
    torso: -0.45,
    leftLeg: -0.8,
    rightLeg: 0.8,
    leftShin: -0.7,
    rightShin: 0.7,
    leftArm: -1.5,
    rightArm: 1.5,
  },
  cobra: {
    ...DEFAULT_POSE,
    torso: -0.7,
    head: -0.5,
    leftArm: -0.2,
    rightArm: 0.2,
    leftLeg: -0.05,
    rightLeg: 0.05,
  },
  sphinx: {
    ...DEFAULT_POSE,
    torso: -0.45,
    head: -0.35,
    leftArm: -0.2,
    rightArm: 0.2,
    leftLeg: -0.05,
    rightLeg: 0.05,
  },
  supine: {
    ...DEFAULT_POSE,
    torso: 0.9,
    head: 0.1,
    leftArm: -1.4,
    rightArm: 1.4,
    leftLeg: -0.7,
    rightLeg: 0.7,
    leftShin: 0.9,
    rightShin: -0.9,
  },
  rest: {
    ...DEFAULT_POSE,
    leftArm: -1.0,
    rightArm: 1.0,
    leftLeg: -0.65,
    rightLeg: 0.65,
    leftShin: 0.8,
    rightShin: -0.8,
  },
};

function getPose(mode: CharacterMode, poseKey: string): CharacterAngles {
  const poses = mode === 'dance' ? DANCE_POSES : YOGA_POSES;
  return poses[poseKey] ?? DEFAULT_POSE;
}

/**
 * Angles are measured from the downward vertical axis.
 * Each segment has a fixed length, so limbs cannot stretch.
 */
function endpoint(
  start: Vector,
  angle: number,
  length: number
): Vector {
  return {
    x: start.x + Math.sin(angle) * length,
    y: start.y + Math.cos(angle) * length,
  };
}

function limb(
  start: Vector,
  angle: number,
  length: number
): Vector {
  return endpoint(start, angle, length);
}

function CharacterSvg({
  angles,
  mode,
  playing,
}: {
  angles: CharacterAngles;
  mode: CharacterMode;
  playing: boolean;
}) {
  const centerX = 180;
  const shoulderY = 150;
  const hipY = 278;

  const torsoAngle = angles.torso;
  const shoulderCenter = {
    x: centerX + Math.sin(torsoAngle) * 4,
    y: shoulderY,
  };

  const hipCenter = {
    x: centerX,
    y: hipY,
  };

  const shoulderL = { x: shoulderCenter.x - 27, y: shoulderCenter.y };
  const shoulderR = { x: shoulderCenter.x + 27, y: shoulderCenter.y };
  const hipL = { x: hipCenter.x - 19, y: hipCenter.y };
  const hipR = { x: hipCenter.x + 19, y: hipCenter.y };

  const elbowL = limb(shoulderL, angles.leftArm, 48);
  const elbowR = limb(shoulderR, angles.rightArm, 48);

  const wristL = limb(elbowL, angles.leftForearm, 43);
  const wristR = limb(elbowR, angles.rightForearm, 43);

  const kneeL = limb(hipL, angles.leftLeg, 78);
  const kneeR = limb(hipR, angles.rightLeg, 78);

  const ankleL = limb(kneeL, angles.leftShin, 76);
  const ankleR = limb(kneeR, angles.rightShin, 76);

  const headX = centerX + Math.sin(angles.head) * 5;
  const headY = 91;

  const shirtPath = [
    `M ${shoulderL.x - 5} ${shoulderL.y - 8}`,
    `Q ${centerX} ${shoulderY - 26} ${shoulderR.x + 5} ${shoulderR.y - 8}`,
    `L ${hipR.x + 10} ${hipR.y}`,
    `Q ${centerX} ${hipY + 12} ${hipL.x - 10} ${hipL.y}`,
    'Z',
  ].join(' ');

  const lineStyle: CSSProperties = {
    transition: 'all 700ms cubic-bezier(.22,.8,.25,1)',
    transformBox: 'view-box',
  };

  const drawLimb = (
    start: Vector,
    end: Vector,
    width: number,
    className: string,
    color = '#e5ad89'
  ) => (
    <g key={className} className={className} style={lineStyle}>
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke="#9b674f"
        strokeWidth={width + 3}
        strokeLinecap="round"
      />
      <line
        x1={start.x}
        y1={start.y}
        x2={end.x}
        y2={end.y}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    </g>
  );

  return (
    <svg
      viewBox="0 0 360 490"
      role="img"
      aria-label={`${mode} movement demonstration`}
      className={`relative z-10 h-full w-full ${playing ? 'shared-character-playing' : ''}`}
    >
      <defs>
        <linearGradient id="character-shirt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c4f36b" />
          <stop offset="100%" stopColor="#65a30d" />
        </linearGradient>
        <linearGradient id="character-pants" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id="character-skin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f5c5a5" />
          <stop offset="100%" stopColor="#d99572" />
        </linearGradient>
        <radialGradient id="character-glow">
          <stop offset="0%" stopColor="#a3e635" stopOpacity=".18" />
          <stop offset="100%" stopColor="#a3e635" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="180" cy="456" rx="76" ry="10" fill="#000" opacity=".3" />
      <ellipse cx="180" cy="250" rx="145" ry="190" fill="url(#character-glow)" />

      {/* Legs: fixed upper and lower segment lengths */}
      {drawLimb(hipL, kneeL, 25, 'character-left-thigh', '#8065d8')}
      {drawLimb(kneeL, ankleL, 21, 'character-left-shin', '#9274ed')}
      {drawLimb(hipR, kneeR, 25, 'character-right-thigh', '#8065d8')}
      {drawLimb(kneeR, ankleR, 21, 'character-right-shin', '#9274ed')}

      {/* Athletic shoes */}
      <g fill="#e8eaf0" stroke="#aeb4c4" strokeWidth="1.5">
        <path
          d={`M ${ankleL.x - 5} ${ankleL.y - 1} q -12 4 -18 16 q 1 7 23 5 q 14 -1 13 -8 q -4 -8 -18 -13`}
        />
        <path
          d={`M ${ankleR.x + 5} ${ankleR.y - 1} q 12 4 18 16 q -1 7 -23 5 q -14 -1 -13 -8 q 4 -8 18 -13`}
        />
      </g>

      {/* Arms */}
      {drawLimb(shoulderL, elbowL, 16, 'character-left-upper-arm')}
      {drawLimb(elbowL, wristL, 13, 'character-left-forearm')}
      {drawLimb(shoulderR, elbowR, 16, 'character-right-upper-arm')}
      {drawLimb(elbowR, wristR, 13, 'character-right-forearm')}

      {/* Hands */}
      <g fill="url(#character-skin)" stroke="#c98e6c" strokeWidth="1">
        <circle cx={wristL.x} cy={wristL.y} r="9" />
        <circle cx={wristR.x} cy={wristR.y} r="9" />
      </g>

      {/* Neck */}
      <rect
        x={centerX - 11}
        y="119"
        width="22"
        height="34"
        rx="9"
        fill="url(#character-skin)"
      />

      {/* Torso / athletic top */}
      <path
        d={shirtPath}
        fill="url(#character-shirt)"
        stroke="#d9f99d"
        strokeWidth="2"
        style={lineStyle}
      />
      <path
        d={`M ${centerX - 17} 133 Q ${centerX} 148 ${centerX + 17} 133`}
        fill="none"
        stroke="#efffc9"
        strokeWidth="3"
        opacity=".7"
      />
      <path
        d={`M ${centerX} 164 L ${centerX} 260`}
        stroke="#4d7c0f"
        strokeWidth="2"
        opacity=".3"
      />

      {/* Athletic shorts */}
      <path
        d={`M ${hipL.x - 12} ${hipY - 2} Q ${centerX} ${hipY + 17} ${hipR.x + 12} ${hipY - 2} L ${hipR.x + 15} ${hipY + 40} Q ${centerX} ${hipY + 48} ${hipL.x - 15} ${hipY + 40} Z`}
        fill="#373078"
      />

      {/* Head and hair */}
      <circle
        cx={headX}
        cy={headY}
        r="21"
        fill="url(#character-skin)"
      />
      <path
        d={`M ${headX - 21} ${headY - 5} Q ${headX - 23} ${headY - 33} ${headX + 1} ${headY - 30} Q ${headX + 24} ${headY - 30} ${headX + 21} ${headY - 4} Q ${headX + 6} ${headY - 18} ${headX - 21} ${headY - 5}`}
        fill="#30232b"
      />

      {/* Subtle face */}
      <g fill="#49352f">
        <circle cx={headX - 7} cy={headY + 2} r="1.7" />
        <circle cx={headX + 7} cy={headY + 2} r="1.7" />
      </g>
      <path
        d={`M ${headX - 5} ${headY + 11} Q ${headX} ${headY + 15} ${headX + 5} ${headY + 11}`}
        fill="none"
        stroke="#965c4b"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Small clothing details */}
      <g fill="#d9f99d" stroke="#365314" strokeWidth="1.5">
        <circle cx={shoulderL.x} cy={shoulderL.y + 2} r="5" />
        <circle cx={shoulderR.x} cy={shoulderR.y + 2} r="5" />
      </g>

      <style>{`
        .shared-character-playing {
          animation: character-bounce 520ms ease-in-out infinite alternate;
          transform-origin: 50% 60%;
        }

        .shared-character-playing .character-left-upper-arm,
        .shared-character-playing .character-right-upper-arm {
          animation: character-arm-follow 850ms ease-in-out infinite alternate;
        }

        @keyframes character-bounce {
          from { transform: translateY(0) rotate(-0.5deg); }
          to { transform: translateY(-4px) rotate(0.5deg); }
        }

        @keyframes character-arm-follow {
          from { opacity: .96; }
          to { opacity: 1; }
        }

        @media (prefers-reduced-motion: reduce) {
          .shared-character-playing,
          .shared-character-playing * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </svg>
  );
}

export function SharedCharacter({
  mode,
  poseKey,
  poseName,
  playing = false,
  videoSrc,
}: SharedCharacterProps) {
  const angles = getPose(mode, poseKey);

  return (
    <div
      className="relative flex h-[390px] w-full items-center justify-center overflow-hidden rounded-3xl"
      aria-label={poseName ?? `${mode} demonstration`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(132,204,22,0.13),transparent_55%),linear-gradient(145deg,#17152a,#090b16_72%)]" />
      <div className="pointer-events-none absolute bottom-5 left-[10%] right-[10%] h-px bg-gradient-to-r from-transparent via-lime-300/40 to-transparent" />

      {videoSrc ? (
        <video
          className="relative z-10 h-full w-full object-contain"
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
          aria-label={poseName ?? 'Movement demonstration video'}
        />
      ) : (
        <CharacterSvg
          angles={angles}
          mode={mode}
          playing={playing}
        />
      )}

      {poseName && (
        <span className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-lime-300/20 bg-[#090b16]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-lime-300 backdrop-blur">
          {playing ? 'In motion' : poseName}
        </span>
      )}
    </div>
  );
}