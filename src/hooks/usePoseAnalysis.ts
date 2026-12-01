import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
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
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

export function usePoseAnalysis(
  videoRef: RefObject<HTMLVideoElement | null>,
  exerciseKey: string | null,
  active: boolean
): PoseAnalysisHookResult {
  const rule = getPoseRule(exerciseKey);

  const [reps, setReps] = useState(0);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [issueSeverity, setIssueSeverity] = useState<IssueSeverity | null>(null);
  const [score, setScore] = useState(100);
  const [tracking, setTracking] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>('idle');
  const [phaseLabel, setPhaseLabel] = useState('Ready');
  const [tempoStatus, setTempoStatus] = useState<TempoStatus>('steady');
  const [modelReady, setModelReady] = useState(false);
  const [modelError, setModelError] = useState(false);

  const liveRef = useRef<LivePoseData>({
    metric: 0,
    pts: null,
    goodForm: true,
  });

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef(0);

  // Load MediaPipe PoseLandmarker once and clean up on unmount
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: POSE_MODEL_URL,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });

        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setModelReady(true);
      } catch (err) {
        console.error('Pose model failed to load:', err);
        if (!cancelled) setModelError(true);
      }
    })();

    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  // Reset per-exercise counters & run detection loop when active
  useEffect(() => {
    setReps(0);
    setHoldSeconds(0);
    setScore(100);
    setFeedback('');
    setIssueSeverity(null);
    setPhaseLabel('Ready');
    setTempoStatus('steady');
    liveRef.current = { metric: 0, pts: null, goodForm: true };

    if (!rule) {
      setTracking(false);
      setTrackingStatus(active ? 'unsupported' : 'idle');
      return;
    }

    if (!active) {
      setTracking(false);
      setTrackingStatus('idle');
      return;
    }

    if (modelError) {
      setTracking(false);
      setTrackingStatus('error');
      return;
    }

    if (!modelReady) {
      setTracking(false);
      setTrackingStatus('loading');
      return;
    }

    let lastPhase: MovementPhaseState = 'neutral';
    let reachedPeak = false;
    let peakFrames = 0;
    let lastRepAt = 0;
    let repStartAt = 0;
    let holdMs = 0;
    let lastHoldTick: number | null = null;
    let goodFrames = 0;
    let totalFrames = 0;
    let frameCount = 0;
    let lastIssueAt = 0;
    let lastVideoTime = -1;
    let currentStatus: TrackingStatus = 'no-pose';
    let lastPhaseLabel = '';

    setTrackingStatus('no-pose');

    const updateStatus = (next: TrackingStatus) => {
      if (next !== currentStatus) {
        currentStatus = next;
        setTrackingStatus(next);
        setTracking(next === 'tracking');
      }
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
          const res = landmarker.detectForVideo(video, now);
          const pts = res.landmarks?.[0] as PoseLandmark[] | undefined;

          if (!pts) {
            liveRef.current = { metric: 0, pts: null, goodForm: true };
            updateStatus('no-pose');
            lastHoldTick = null;
          } else if (!checkLandmarksVisible(pts, rule)) {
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
          } else {
            updateStatus('tracking');
            const a = rule.analyze(pts);
            liveRef.current = {
              metric: a.metric,
              pts,
              goodForm: a.isGoodForm,
              severity: a.issueSeverity,
            };

            if (a.phaseLabel !== lastPhaseLabel) {
              lastPhaseLabel = a.phaseLabel;
              setPhaseLabel(a.phaseLabel);
            }

            totalFrames++;
            if (a.isGoodForm) goodFrames++;

            frameCount++;
            if (frameCount % 15 === 0 && totalFrames > 0) {
              setScore(Math.round((goodFrames / totalFrames) * 100));
            }

            // Rep counting with hysteresis & dwell frames
            if (rule.mode === 'rep') {
              if (a.phase === 'start' && lastPhase !== 'start') {
                if (!reachedPeak) {
                  repStartAt = Date.now();
                }
              }

              if (a.phase === 'peak') {
                peakFrames++;
                if (peakFrames >= 2) {
                  reachedPeak = true;
                }
              } else {
                peakFrames = 0;
              }

              if (
                reachedPeak &&
                a.phase === 'start' &&
                Date.now() - lastRepAt > 550
              ) {
                const nowMs = Date.now();
                const repDuration = repStartAt > 0 ? nowMs - repStartAt : 2000;
                lastRepAt = nowMs;
                repStartAt = nowMs;
                reachedPeak = false;

                setReps((r) => r + 1);
                if (repDuration < 900) {
                  setTempoStatus('too-fast');
                  setFeedback('Good rep, slow down slightly on the next one.');
                  setIssueSeverity('form');
                } else {
                  setTempoStatus('steady');
                  setFeedback('Good rep!');
                  setIssueSeverity(null);
                }
              }

              if (a.phase !== 'neutral') {
                lastPhase = a.phase;
              }
            } else {
              // Hold mode (plank, sideplank, wallsit, necktilt)
              if (a.phase === 'hold' && a.isGoodForm) {
                if (lastHoldTick !== null) {
                  holdMs += now - lastHoldTick;
                  const secs = Math.floor(holdMs / 1000);
                  setHoldSeconds(secs);
                }
                lastHoldTick = now;
              } else {
                lastHoldTick = null;
              }
            }

            // Throttled form/safety feedback
            if (a.issue && Date.now() - lastIssueAt > 4000) {
              lastIssueAt = Date.now();
              setFeedback(a.issue);
              setIssueSeverity(a.issueSeverity ?? 'form');
            }
          }
        } catch (err) {
          console.error('Pose detection frame error:', err);
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      liveRef.current = { metric: 0, pts: null, goodForm: true };
    };
  }, [exerciseKey, active, videoRef, rule, modelReady, modelError]);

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
    framingHint: rule?.framingHint ?? '',
    supported: !!rule,
    liveRef,
  };
}
