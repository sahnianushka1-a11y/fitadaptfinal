
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  FilesetResolver,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';

import {
  checkLandmarksVisible,
  getPoseRule,
  type IssueSeverity,
  type MovementPhaseState,
  type PoseLandmark,
} from '@/lib/poseRules';

export type LivePoseData = {
  metric: number;
  pts: PoseLandmark[] | null;
  goodForm: boolean;
  severity?: IssueSeverity;
};

export type TrackingStatus =
  | 'idle'
  | 'loading'
  | 'unsupported'
  | 'no-pose'
  | 'framing'
  | 'tracking'
  | 'error';

export type TempoStatus = 'steady' | 'too-fast';

export interface PoseAnalysisHookResult {
  reps: number;
  holdSeconds: number;
  feedback: string;
  issueSeverity: IssueSeverity | null;
  score: number;
  tracking: boolean;
  trackingStatus: TrackingStatus;
  phaseLabel: string;
  tempoStatus: TempoStatus;
  framingHint: string;
  supported: boolean;
  liveRef: RefObject<LivePoseData>;
}

const WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';

const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task';

const GENERIC_LANDMARKS = [
  11, 12,
  13, 14,
  15, 16,
  23, 24,
  25, 26,
  27, 28,
];

const CORE_LANDMARKS = [11, 12, 23, 24];

function checkGenericLandmarksVisible(
  landmarks: PoseLandmark[]
): boolean {
  const visibleCount = GENERIC_LANDMARKS.filter((index) => {
    const point = landmarks[index];

    return (
      point &&
      (point.visibility ?? 0) >= 0.5 &&
      point.x >= -0.05 &&
      point.x <= 1.05 &&
      point.y >= -0.05 &&
      point.y <= 1.05
    );
  }).length;

  const visibleCoreCount = CORE_LANDMARKS.filter((index) => {
    const point = landmarks[index];

    return point && (point.visibility ?? 0) >= 0.5;
  }).length;

  return visibleCount >= 5 && visibleCoreCount >= 2;
}

export function usePoseAnalysis(
  videoRef: RefObject<HTMLVideoElement | null>,
  exerciseKey: string | null,
  active: boolean,
  resetKey?: string
): PoseAnalysisHookResult {
  const rule = getPoseRule(exerciseKey);
  const isGenericDetection = exerciseKey === null;

  const [reps, setReps] = useState(0);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [issueSeverity, setIssueSeverity] =
    useState<IssueSeverity | null>(null);
  const [score, setScore] = useState(100);
  const [tracking, setTracking] = useState(false);

  const [trackingStatus, setTrackingStatus] =
    useState<TrackingStatus>('idle');

  const [phaseLabel, setPhaseLabel] = useState('Ready');

  const [tempoStatus, setTempoStatus] =
    useState<TempoStatus>('steady');

  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState(false);

  const liveRef = useRef<LivePoseData>({
    metric: 0,
    pts: null,
    goodForm: true,
  });

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef(0);

  const holdMsRef = useRef(0);
  const goodFramesRef = useRef(0);
  const totalFramesRef = useRef(0);

  // Load MediaPipe only while pose tracking is active.
  useEffect(() => {
    if (!active) {
      setModelReady(false);
      setModelError(false);
      setTracking(false);
      return;
    }

    let cancelled = false;

    async function loadModel() {
      try {
        setModelReady(false);
        setModelError(false);

        const fileset =
          await FilesetResolver.forVisionTasks(WASM_URL);

        const landmarker =
          await PoseLandmarker.createFromOptions(fileset, {
            baseOptions: {
              modelAssetPath: POSE_MODEL_URL,
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.4,
            minPosePresenceConfidence: 0.4,
            minTrackingConfidence: 0.4,
          });

        if (cancelled) {
          landmarker.close();
          return;
        }

        landmarkerRef.current = landmarker;
        setModelReady(true);
      } catch (error) {
        console.error('Pose model failed to load:', error);

        if (!cancelled) {
          setModelError(true);
          setModelReady(false);
        }
      }
    }

    void loadModel();

    return () => {
      cancelled = true;

      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, [active]);

  // Reset counters and run the pose detection loop.
  useEffect(() => {
    setReps(0);
    setHoldSeconds(0);
    setScore(100);
    setFeedback('');
    setIssueSeverity(null);
    setPhaseLabel('Ready');
    setTempoStatus('steady');
    setTracking(false);

    holdMsRef.current = 0;
    goodFramesRef.current = 0;
    totalFramesRef.current = 0;

    liveRef.current = {
      metric: 0,
      pts: null,
      goodForm: true,
    };

    if (!rule && !isGenericDetection) {
      setTrackingStatus(active ? 'unsupported' : 'idle');
      return;
    }

    if (!active) {
      setTrackingStatus('idle');
      return;
    }

    if (modelError) {
      setTrackingStatus('error');
      return;
    }

    if (!modelReady) {
      setTrackingStatus('loading');
      return;
    }

    let lastPhase: MovementPhaseState = 'neutral';
    let reachedPeak = false;
    let peakFrames = 0;
    let lastRepAt = 0;
    let repStartAt = 0;
    let lastHoldTick: number | null = null;
    let frameCount = 0;
    let lastIssueAt = 0;
    let lastVideoTime = -1;
    let currentStatus: TrackingStatus = 'no-pose';
    let lastPhaseLabel = '';

    setTrackingStatus('no-pose');

    const updateStatus = (next: TrackingStatus) => {
      if (next === currentStatus) return;

      currentStatus = next;
      setTrackingStatus(next);
      setTracking(next === 'tracking');
    };

    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        landmarker &&
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTime
      ) {
        lastVideoTime = video.currentTime;
        const now = performance.now();

        try {
          const result = landmarker.detectForVideo(video, now);

          const pts = result.landmarks?.[0] as
            | PoseLandmark[]
            | undefined;

          if (!pts) {
            liveRef.current = {
              metric: 0,
              pts: null,
              goodForm: true,
            };

            updateStatus('no-pose');
            lastHoldTick = null;
          } else if (isGenericDetection) {
            liveRef.current = {
              metric: 0,
              pts,
              goodForm: true,
            };

            if (checkGenericLandmarksVisible(pts)) {
              updateStatus('tracking');

              if (lastPhaseLabel !== 'Person detected') {
                lastPhaseLabel = 'Person detected';
                setPhaseLabel('Person detected');
              }
            } else {
              updateStatus('framing');

              if (Date.now() - lastIssueAt > 4500) {
                lastIssueAt = Date.now();

                setFeedback(
                  'Move into the camera frame so your shoulders and hips are visible.'
                );

                setIssueSeverity('setup');
              }
            }
          } else if (rule && !checkLandmarksVisible(pts, rule)) {
            liveRef.current = {
              metric: 0,
              pts,
              goodForm: false,
              severity: 'setup',
            };

            updateStatus('framing');
            lastHoldTick = null;

            if (Date.now() - lastIssueAt > 4500) {
              lastIssueAt = Date.now();
              setFeedback(rule.framingHint);
              setIssueSeverity('setup');
            }
          } else if (rule) {
            updateStatus('tracking');

            const analysis = rule.analyze(pts);

            liveRef.current = {
              metric: analysis.metric,
              pts,
              goodForm: analysis.isGoodForm,
              severity: analysis.issueSeverity,
            };

            if (analysis.phaseLabel !== lastPhaseLabel) {
              lastPhaseLabel = analysis.phaseLabel;
              setPhaseLabel(analysis.phaseLabel);
            }

            // Calculate pose form score.
            totalFramesRef.current++;

            if (analysis.isGoodForm) {
              goodFramesRef.current++;
            }

            frameCount++;

            if (
              frameCount % 15 === 0 &&
              totalFramesRef.current > 0
            ) {
              setScore(
                Math.round(
                  (goodFramesRef.current /
                    totalFramesRef.current) *
                    100
                )
              );
            }

            // Repetition counting.
            if (rule.mode === 'rep') {
              if (
                analysis.phase === 'start' &&
                lastPhase !== 'start' &&
                !reachedPeak
              ) {
                repStartAt = Date.now();
              }

              if (analysis.phase === 'peak') {
                peakFrames++;

                if (peakFrames >= 2) {
                  reachedPeak = true;
                }
              } else {
                peakFrames = 0;
              }

              if (
                reachedPeak &&
                analysis.phase === 'start' &&
                Date.now() - lastRepAt > 550
              ) {
                const nowMs = Date.now();

                const repDuration =
                  repStartAt > 0
                    ? nowMs - repStartAt
                    : 2000;

                lastRepAt = nowMs;
                repStartAt = nowMs;
                reachedPeak = false;

                setReps((current) => current + 1);

                if (repDuration < 900) {
                  setTempoStatus('too-fast');
                  setFeedback(
                    'Good rep, slow down slightly on the next one.'
                  );
                  setIssueSeverity('form');
                } else {
                  setTempoStatus('steady');
                  setFeedback('Good rep!');
                  setIssueSeverity(null);
                }
              }

              if (analysis.phase !== 'neutral') {
                lastPhase = analysis.phase;
              }
            } else {
              // Hold duration tracking.
              if (
                analysis.phase === 'hold' &&
                analysis.isGoodForm
              ) {
                if (lastHoldTick !== null) {
                  holdMsRef.current += now - lastHoldTick;

                  const secs = Math.floor(
                    holdMsRef.current / 1000
                  );

                  setHoldSeconds(secs);
                }

                lastHoldTick = now;
              } else {
                lastHoldTick = null;
              }
            }

            if (
              analysis.issue &&
              Date.now() - lastIssueAt > 4000
            ) {
              lastIssueAt = Date.now();
              setFeedback(analysis.issue);

              setIssueSeverity(
                analysis.issueSeverity ?? 'form'
              );
            }
          }
        } catch (error) {
          console.error('Pose detection frame error:', error);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);

      liveRef.current = {
        metric: 0,
        pts: null,
        goodForm: true,
      };
    };
  }, [
    exerciseKey,
    active,
    videoRef,
    rule,
    isGenericDetection,
    modelReady,
    modelError,
    resetKey,
  ]);

  return {
    reps,
    holdSeconds,
    feedback,
    issueSeverity,
    score,
    tracking,
    trackingStatus,
    phaseLabel,
    tempoStatus,
    framingHint:
      rule?.framingHint ??
      'Keep your shoulders and hips visible in the camera frame.',
    supported: !!rule || isGenericDetection,
    liveRef,
  };
}
