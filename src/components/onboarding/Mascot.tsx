import type { MascotEmotion } from '@/lib/onboardingQuestions';

export function Mascot({
  emotion = 'happy',
  size = 96,
}: {
  emotion?: MascotEmotion;
  size?: number;
}) {
  const isExcited = emotion === 'excited' || emotion === 'cheering';
  const isSleepy = emotion === 'sleepy';
  const isConcerned = emotion === 'concerned';
  const isSurprised = emotion === 'surprised';

  return (
    <div
      className="inline-flex items-center justify-center transition-transform duration-300"
      style={{
        width: size,
        height: size,
        transform: isExcited ? 'scale(1.06) translateY(-3px)' : 'scale(1)',
      }}
      role="img"
      aria-label={`FitAdapt mascot feeling ${emotion}`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="mascotGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F15A24" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#F15A24" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="60" cy="62" r="52" fill="url(#mascotGlow)" />

        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0 0; 0 -3; 0 0"
            dur={isExcited ? '1.2s' : '3s'}
            repeatCount="indefinite"
          />

          {/* Rounded athletic body */}
          <rect
            x="24"
            y="26"
            width="72"
            height="68"
            rx="32"
            fill="#F15A24"
            stroke="#FFF9F1"
            strokeWidth="2.5"
          />

          {/* Headband */}
          <rect x="26" y="38" width="68" height="9" rx="4" fill="#0A0A0A" />
          <circle cx="60" cy="42.5" r="3" fill="#D7F36A" />

          {/* Cheeks */}
          <circle cx="38" cy="68" r="5" fill="#FF8A65" opacity="0.65" />
          <circle cx="82" cy="68" r="5" fill="#FF8A65" opacity="0.65" />

          {/* Eyes */}
          {isSleepy ? (
            <>
              <path d="M 40 59 Q 45 63 50 59" fill="none" stroke="#0A0A0A" strokeWidth="3" strokeLinecap="round" />
              <path d="M 70 59 Q 75 63 80 59" fill="none" stroke="#0A0A0A" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : isSurprised ? (
            <>
              <circle cx="45" cy="58" r="6" fill="#0A0A0A" />
              <circle cx="75" cy="58" r="6" fill="#0A0A0A" />
              <circle cx="47" cy="56" r="2" fill="#FFF9F1" />
              <circle cx="77" cy="56" r="2" fill="#FFF9F1" />
            </>
          ) : (
            <>
              <circle cx="45" cy="58" r="4.5" fill="#0A0A0A" />
              <circle cx="75" cy="58" r="4.5" fill="#0A0A0A" />
              <circle cx="46.5" cy="56.5" r="1.5" fill="#FFF9F1" />
              <circle cx="76.5" cy="56.5" r="1.5" fill="#FFF9F1" />
            </>
          )}

          {/* Mouth */}
          {isConcerned ? (
            <path d="M 52 75 Q 60 70 68 75" fill="none" stroke="#0A0A0A" strokeWidth="3" strokeLinecap="round" />
          ) : isSurprised ? (
            <circle cx="60" cy="75" r="4.5" fill="#0A0A0A" />
          ) : isExcited ? (
            <path d="M 49 71 Q 60 83 71 71 Z" fill="#0A0A0A" />
          ) : (
            <path d="M 51 72 Q 60 79 69 72" fill="none" stroke="#0A0A0A" strokeWidth="3" strokeLinecap="round" />
          )}

          {/* Cheering arms */}
          {isExcited && (
            <>
              <path d="M 24 62 Q 10 46 16 34" fill="none" stroke="#FFF9F1" strokeWidth="5" strokeLinecap="round" />
              <path d="M 96 62 Q 110 46 104 34" fill="none" stroke="#FFF9F1" strokeWidth="5" strokeLinecap="round" />
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
