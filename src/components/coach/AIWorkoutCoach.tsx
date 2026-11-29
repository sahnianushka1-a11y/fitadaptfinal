
import { useEffect, useRef, useState } from 'react';
import {
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';

interface AIWorkoutCoachProps {
  video: HTMLVideoElement | null;
  active: boolean;
  language?: string;
}

type TiltDirection = 'left' | 'right' | 'center';

const WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';

const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const POSE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const TILT_THRESHOLD = 12;

export function AIWorkoutCoach({
  video,
  active,
  language = 'en-IN',
}: AIWorkoutCoachProps) {
  const [status, setStatus] = useState('Waiting for camera');
  const [feedback, setFeedback] = useState(
    'Start your camera and begin gently.'
  );
  const [direction, setDirection] = useState<TiltDirection>('center');
  const [reps, setReps] = useState(0);
  const [error, setError] = useState('');

  const landmarkerRef = useRef<{
    face: FaceLandmarker;
    pose: PoseLandmarker;
  } | null>(null);

  const frameRef = useRef<number | null>(null);
  const previousTiltRef = useRef<TiltDirection>('center');
  const spokenMessageRef = useRef('');
  const lastSpokenRef = useRef(0);
  const repCountRef = useRef(0);

  const speak = (message: string) => {
    if (!('speechSynthesis' in window)) return;

    const now = Date.now();

    // Avoid repeating the same voice instruction too frequently.
    if (
      spokenMessageRef.current === message &&
      now - lastSpokenRef.current < 3500
    ) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = language;
    utterance.rate = 0.95;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);

    spokenMessageRef.current = message;
    lastSpokenRef.current = now;
  };

  useEffect(() => {
    if (!active || !video) {
      setStatus('Waiting for camera');
      return;
    }

    let cancelled = false;

    const initialize = async () => {
      try {
        setStatus('Loading AI vision models...');
        setError('');

        const vision = await FilesetResolver.forVisionTasks(WASM_URL);

        const face = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: FACE_MODEL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numFaces: 1,
        });

        const pose = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: POSE_MODEL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });

        if (cancelled) {
          face.close();
          pose.close();
          return;
        }

        landmarkerRef.current = { face, pose };
        setStatus('AI Coach active');
        speak('AI coach is ready. Begin with a comfortable center position.');

        const detect = () => {
          if (cancelled || !landmarkerRef.current) return;

          if (video.readyState >= 2) {
            try {
              const timestamp = performance.now();

              const faceResult =
                landmarkerRef.current.face.detectForVideo(
                  video,
                  timestamp
                );

              const poseResult =
                landmarkerRef.current.pose.detectForVideo(
                  video,
                  timestamp
                );

              const landmarks = faceResult.faceLandmarks[0];
              const body = poseResult.landmarks[0];

              if (!landmarks || !body) {
                setFeedback('Move into the camera frame.');
                setDirection('center');
              } else {
                // Face landmarks around the outer corners of both eyes.
                const eyeA = landmarks[33];
                const eyeB = landmarks[263];

                // Estimate head roll using the eye line.
                const angle =
                  Math.atan2(
                    eyeB.y - eyeA.y,
                    eyeB.x - eyeA.x
                  ) *
                  (180 / Math.PI);

                let currentDirection: TiltDirection = 'center';

                if (angle > TILT_THRESHOLD) {
                  currentDirection = 'right';
                } else if (angle < -TILT_THRESHOLD) {
                  currentDirection = 'left';
                }

                setDirection(currentDirection);

                // Pose landmarks 11 and 12 represent shoulders.
                const leftShoulder = body[11];
                const rightShoulder = body[12];

                const shouldersVisible =
                  (leftShoulder.visibility ?? 0) > 0.5 &&
                  (rightShoulder.visibility ?? 0) > 0.5;

                const shouldersUneven =
                  shouldersVisible &&
                  Math.abs(
                    leftShoulder.y - rightShoulder.y
                  ) > 0.045;

                let nextFeedback = '';

                if (shouldersUneven) {
                  nextFeedback = 'Keep both shoulders relaxed and level.';
                } else if (currentDirection !== 'center') {
                  nextFeedback = `Good. Gently tilt towards your ${currentDirection}.`;
                } else if (
                  previousTiltRef.current !== 'center'
                ) {
                  nextFeedback = 'Nice! Return gently to the center.';
                  repCountRef.current += 1;
                  setReps(repCountRef.current);
                } else {
                  nextFeedback = 'Keep your shoulders relaxed. Slowly tilt to one side.';
                }

                setFeedback(nextFeedback);

                if (nextFeedback !== spokenMessageRef.current) {
                  speak(nextFeedback);
                }

                previousTiltRef.current = currentDirection;
              }
            } catch (err) {
              console.error('AI Coach detection error:', err);
            }
          }

          frameRef.current = requestAnimationFrame(detect);
        };

        frameRef.current = requestAnimationFrame(detect);
      } catch (err) {
        console.error('Could not initialize MediaPipe:', err);
        setError(
          'Could not load AI vision models. Check your internet connection and try again.'
        );
        setStatus('AI Coach unavailable');
      }
    };

    initialize();

    return () => {
      cancelled = true;

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }

      window.speechSynthesis?.cancel();

      landmarkerRef.current?.face.close();
      landmarkerRef.current?.pose.close();
      landmarkerRef.current = null;
    };
  }, [active, video, language]);

  return (
    <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
          <span className="text-sm font-semibold text-violet-300">
            FITADAPT AI Coach
          </span>
        </div>

        <span className="text-xs text-white/50">{status}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-black/20 p-3">
          <p className="text-xs text-white/40">Head position</p>
          <p className="mt-1 text-lg font-semibold text-white capitalize">
            {direction}
          </p>
        </div>

        <div className="rounded-lg bg-black/20 p-3">
          <p className="text-xs text-white/40">Completed tilts</p>
          <p className="mt-1 text-lg font-semibold text-lime-300">
            {reps}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-violet-400/10 bg-black/20 p-3">
        <p className="text-xs text-violet-300">LIVE COACHING</p>
        <p className="mt-1 text-sm text-white">{feedback}</p>
      </div>

      {error && (
        <p className="text-xs text-rose-300">{error}</p>
      )}

      <p className="text-[10px] text-white/40">
        Camera analysis runs in your browser. This is an exercise
        demonstration, not a medical assessment.
      </p>
    </div>
  );
}
