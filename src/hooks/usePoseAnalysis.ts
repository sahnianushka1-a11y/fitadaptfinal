import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { getRule } from '@/lib/poseRules';

export type LiveData = {
  metric: number;
  pts: { x: number; y: number; visibility?: number }[] | null;
};

export function usePoseAnalysis(
  videoRef: RefObject<HTMLVideoElement | null>,
  exerciseKey: string,
  active: boolean
) {
  const [reps, setReps] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(100);
  const [tracking, setTracking] = useState(false);

  // Raw pose data shared with PersonalCoach and PoseOverlay (no re-renders)
  const liveRef = useRef<LiveData>({ metric: 0, pts: null });

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef(0);
  const lastPhase = useRef<string>('neutral');
  const goodFrames = useRef(0);
  const totalFrames = useRef(0);
  const lastIssueAt = useRef(0);
  const trackingRef = useRef(false);
  const frameCount = useRef(0);
  const lastVideoTime = useRef(-1);

  // Load the pose model once
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const fileset = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });

        if (!cancelled) landmarkerRef.current = landmarker;
      } catch (err) {
        console.error('Pose model failed to load:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Analysis loop
  useEffect(() => {
    const rule = getRule(exerciseKey);

    setReps(0);
    setScore(100);
    setFeedback('');
    goodFrames.current = 0;
    totalFrames.current = 0;
    lastPhase.current = 'neutral';
    liveRef.current = { metric: 0, pts: null };

    if (!active || !rule) {
      if (trackingRef.current) {
        trackingRef.current = false;
        setTracking(false);
      }
      return;
    }

    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        landmarker &&
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTime.current
      ) {
        lastVideoTime.current = video.currentTime;

        const res = landmarker.detectForVideo(video, performance.now());
        const pts = res.landmarks?.[0];
        const found = !!pts;

        if (found !== trackingRef.current) {
          trackingRef.current = found;
          setTracking(found);
        }

        if (pts) {
          const a = rule.analyze(pts as any);
          liveRef.current = { metric: a.metric, pts: pts as any };

          totalFrames.current++;
          if (!a.issue) goodFrames.current++;

          // update score display about twice a second, not every frame
          frameCount.current++;
          if (frameCount.current % 15 === 0) {
            setScore(
              Math.round((goodFrames.current / totalFrames.current) * 100)
            );
          }

          // rep counting: down -> up
          if (
            rule.repOn &&
            lastPhase.current === 'down' &&
            a.phase === 'up'
          ) {
            setReps((r) => r + 1);
            setFeedback('Good rep!');
          }
          if (a.phase !== 'neutral') lastPhase.current = a.phase;

          // throttle corrections to once every 4 seconds
          if (a.issue && Date.now() - lastIssueAt.current > 4000) {
            lastIssueAt.current = Date.now();
            setFeedback(a.issue);
          }
        } else {
          liveRef.current = { metric: 0, pts: null };
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      liveRef.current = { metric: 0, pts: null };
    };
  }, [exerciseKey, active, videoRef]);

  return { reps, feedback, score, tracking, liveRef };
}