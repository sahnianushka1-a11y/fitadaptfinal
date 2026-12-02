import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Camera,
  CameraOff,
  SwitchCamera,
  Check,
  Timer,
  Dumbbell,
  PartyPopper,
  RotateCcw,
  X,
  Video,
  Sparkles,
  AlertCircle,
  Volume2,
  VolumeX,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Languages,
  Send,
} from 'lucide-react';

import { useApp } from '@/context/AppContext';
import { Card, ProgressBar, EmptyState } from '@/components/ui';
import type { CoachLanguage, Exercise, GeneratedWorkout, NormalizedExercise } from '@/types';
import { buildUniversalExerciseDefinition, type UniversalExerciseDefinition } from '@/lib/exerciseIntelligence';
import { usePoseAnalysis } from '@/hooks/usePoseAnalysis';
import { getPoseRule } from '@/lib/poseRules';
import { PoseOverlay } from '@/components/PoseOverlay';
import { ExerciseAnimator } from '@/components/ExerciseAnimator';
import { CoachCompanionDrawer } from '@/components/CoachCompanionDrawer';
import { LiveMetricsStrip } from '@/components/metrics/LiveMetricsStrip';
import { useHeartRateMonitor } from '@/hooks/useHeartRateMonitor';
import { estimateCaloriesKcal } from '@/lib/calories';
import { getExerciseVideoUrl } from '@/lib/exerciseVideos';
import { fetchFormFeedback, sendCoachChat } from '@/lib/api';
import { voiceCoach } from '@/lib/voiceCoach';
import {
  buildPreExerciseBriefing,
  buildRestCue,
  evaluateLiveCoachingCue,
  type CoachCue,
} from '@/lib/coachingEngine';

const COACH_LANGUAGES: CoachLanguage[] = [
  'English',
  'Hindi',
  'Kannada',
  'Hinglish',
  'Punjabi',
  'Tamil',
  'Telugu',
  'Malayalam',
  'Marathi',
  'Bengali',
];

export function WorkoutPlayer({
  workout,
  onClear,
}: {
  workout: GeneratedWorkout | null;
  onClear: () => void;
}) {
  const { recordWorkout, profile, onboarding, coachLanguage, setCoachLanguage } = useApp();

  const [overrideExercises, setOverrideExercises] = useState<Exercise[] | null>(null);
  useEffect(() => {
    setOverrideExercises(null);
  }, [workout]);

  const universalDefs: UniversalExerciseDefinition[] = useMemo(
    () =>
      (overrideExercises ?? workout?.exercises ?? []).map((ex, idx) =>
        buildUniversalExerciseDefinition(ex as unknown as Record<string, unknown>, idx)
      ),
    [overrideExercises, workout]
  );

  const exercises: NormalizedExercise[] = useMemo(
    () => universalDefs.map((d) => d.normalized),
    [universalDefs]
  );

  const [phase, setPhase] = useState<
    'ready' | 'active' | 'paused' | 'rest' | 'done'
  >('ready');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restContext, setRestContext] = useState<{
    nextExerciseIdx: number;
    nextSet: number;
  } | null>(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [demoMode, setDemoMode] = useState<'video' | 'coach'>('coach');
  const [activeSeconds, setActiveSeconds] = useState(0);
  const hr = useHeartRateMonitor();
  const [coachBanner, setCoachBanner] = useState<CoachCue>({
    text: 'Tap Start workout when you are ready.',
    priority: 'movement',
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startingCameraRef = useRef(false);
  const mountedRef = useRef(true);

  const current = exercises[currentIdx];
  const currentDef = universalDefs[currentIdx];
  const poseRule = getPoseRule(current?.poseRuleKey);
  const coachPersonality = onboarding?.coachPersonality ?? 'Supportive bestie';
  const videoUrl = getExerciseVideoUrl(current);

  useEffect(() => {
    if (phase !== 'active') return;
    const id = setInterval(() => {
      setActiveSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Sync voice coach settings
  useEffect(() => {
    voiceCoach.setLanguage(coachLanguage);
  }, [coachLanguage]);

  const handleLanguageChange = (nextLang: CoachLanguage) => {
    // Stop any in-flight old-language audio without interrupting reps, sets, timer, or camera
    voiceCoach.stop();
    voiceCoach.setLanguage(nextLang);
    setCoachLanguage(nextLang);
  };

  const handleSubstituteCurrent = (replacement: Exercise) => {
    const base = [...(overrideExercises ?? workout?.exercises ?? [])];
    if (currentIdx >= 0 && currentIdx < base.length) {
      base[currentIdx] = replacement;
      setOverrideExercises(base);
      setCoachBanner({
        text: `Swapped to ${replacement.name}. Animation and pose rules updated!`,
        priority: 'movement',
      });
      voiceCoach.speak(`Switched to ${replacement.name}.`, 'movement', 500);
    }
  };

  useEffect(() => {
    voiceCoach.setEnabled(voiceEnabled);
  }, [voiceEnabled]);

  // Check if multiple cameras exist
  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        setHasMultipleCameras(videoInputs.length > 1);
      })
      .catch(() => {
        setHasMultipleCameras(false);
      });
  }, [cameraOn]);

  // Live MediaPipe pose analysis
  const {
    reps,
    holdSeconds,
    feedback,
    issueSeverity,
    score,
    trackingStatus,
    phaseLabel,
    tempoStatus,
    liveRef,
  } = usePoseAnalysis(
    videoRef,
    current?.poseRuleKey ?? null,
    phase === 'active' && cameraOn,
    `${currentIdx}-${currentSet}`
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      voiceCoach.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  // Pre-exercise briefing when entering a new exercise/set in active phase
  const briefedKeyRef = useRef('');
  useEffect(() => {
    if (phase !== 'active' || !current) return;
    const key = `${currentIdx}-${currentSet}`;
    if (briefedKeyRef.current === key) return;
    briefedKeyRef.current = key;

    const briefing =
      currentSet === 1
        ? buildPreExerciseBriefing(current, cameraOn, !!poseRule)
        : `Set ${currentSet} of ${current.sets} for ${current.name}. Begin when ready.`;

    setCoachBanner({ text: briefing, priority: 'movement' });
    voiceCoach.speak(briefing, 'movement', 1500);
  }, [phase, currentIdx, currentSet, current, cameraOn, poseRule]);

  // Evaluate live CV coaching cues during active exercise
  const lastRepCueRef = useRef(0);
  const lastHoldCueRef = useRef(0);
  const lastLlmFormAtRef = useRef(0);

  useEffect(() => {
    if (phase !== 'active' || !current) return;

    const cue = evaluateLiveCoachingCue({
      exercise: current,
      poseRule,
      trackingStatus,
      liveFeedback: feedback,
      issueSeverity,
      reps,
      holdSeconds,
      tempoStatus,
      personality: coachPersonality,
      cameraOn,
    });

    if (!cue) return;

    // Avoid re-triggering the same rep/hold milestone repeatedly
    if (cue.priority === 'progress') {
      if (poseRule?.mode === 'hold') {
        if (holdSeconds === lastHoldCueRef.current) return;
        lastHoldCueRef.current = holdSeconds;
      } else {
        if (reps === lastRepCueRef.current) return;
        lastRepCueRef.current = reps;
      }
    }

    setCoachBanner(cue);
    voiceCoach.speak(cue.text, cue.priority, cue.priority === 'setup' ? 6000 : 3800);

    // Enrich validated safety/form events via LLM (throttled, never per-frame, never blocking local tracking)
    if (
      (cue.priority === 'safety' || cue.priority === 'form') &&
      Date.now() - lastLlmFormAtRef.current > 8000
    ) {
      lastLlmFormAtRef.current = Date.now();
      const targetLang = coachLanguage;
      fetchFormFeedback({
        exerciseName: current.name,
        movementPhase: phaseLabel,
        detectedIssue: cue.text,
        issueSeverity: cue.priority,
        reps,
        language: targetLang,
        personality: coachPersonality,
      }).then((res) => {
        if (res.cue && res.cue !== cue.text) {
          setCoachBanner({ text: res.cue, priority: cue.priority });
          voiceCoach.speak(res.cue, cue.priority, 3500);
        }
      });
    }
  }, [
    phase,
    current,
    poseRule,
    trackingStatus,
    feedback,
    issueSeverity,
    reps,
    holdSeconds,
    tempoStatus,
    coachPersonality,
    coachLanguage,
    phaseLabel,
    cameraOn,
  ]);

  // Reset rep/hold cue trackers when exercise or set changes
  useEffect(() => {
    lastRepCueRef.current = 0;
    lastHoldCueRef.current = 0;
  }, [currentIdx, currentSet]);

  // Workout & rest timer
  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (phase === 'active') {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }

    if (phase === 'rest') {
      timerRef.current = setInterval(() => {
        setRestRemaining((prev) => {
          if (prev <= 1) {
            if (restContext) {
              setCurrentIdx(restContext.nextExerciseIdx);
              setCurrentSet(restContext.nextSet);
            }
            setElapsed(0);
            setPhase('active');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [phase, restContext]);

  // Camera start / stop / switch
  const startCamera = useCallback(
    async (mode: 'user' | 'environment' = facingMode) => {
      if (startingCameraRef.current) return;
      startingCameraRef.current = true;
      setCameraError('');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            'Camera is unavailable in this browser. Open the app using localhost or HTTPS.'
          );
        }

        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setFacingMode(mode);
        setCameraOn(true);
      } catch (err) {
        let message = 'Could not access camera.';
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            message = 'Camera permission was denied. Allow camera access in your browser settings and try again.';
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            message = 'No camera device was found on this device.';
          } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
            message = 'Your camera is currently in use by another app or tab.';
          } else if (err.name === 'OverconstrainedError') {
            message = 'Requested camera mode is unavailable. Try switching cameras.';
          } else if (err.message) {
            message = err.message;
          }
        } else if (err instanceof Error && err.message) {
          message = err.message;
        }
        if (mountedRef.current) {
          setCameraError(message);
          setCameraOn(false);
        }
      } finally {
        startingCameraRef.current = false;
      }
    },
    [facingMode]
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    setCameraError('');
  }, []);

  const switchCamera = useCallback(() => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    startCamera(nextMode);
  }, [facingMode, startCamera]);

  useEffect(() => {
    if (!cameraOn || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;

    video.play().catch((err) => {
      console.error('Camera playback error:', err);
      setCameraError('Camera opened, but preview could not start.');
    });

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraOn, facingMode]);

  // Workout navigation & completion
  const completeWorkout = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    voiceCoach.stop();
    stopCamera();

    const xp = recordWorkout({
      date: new Date().toISOString().slice(0, 10),
      title: workout?.title ?? 'Workout',
      durationMinutes: workout?.estimatedMinutes ?? 20,
      intensity: workout?.intensity ?? 'Moderate',
    });

    setEarnedXp(xp);
    setPhase('done');
  }, [recordWorkout, stopCamera, workout]);

  const handleStart = () => {
    briefedKeyRef.current = '';
    setCurrentIdx(0);
    setCurrentSet(1);
    setElapsed(0);
    setPhase('active');
  };

  const advanceAfterSetOrExercise = (skipSets = false) => {
    if (!current) return;

    const hasMoreSets = !skipSets && currentSet < current.sets;
    const hasMoreExercises = currentIdx < exercises.length - 1;

    if (!hasMoreSets && !hasMoreExercises) {
      completeWorkout();
      return;
    }

    const nextIdx = hasMoreSets ? currentIdx : currentIdx + 1;
    const nextSet = hasMoreSets ? currentSet + 1 : 1;
    const restSec = current.restSeconds || 20;

    if (restSec <= 0) {
      setCurrentIdx(nextIdx);
      setCurrentSet(nextSet);
      setElapsed(0);
      setPhase('active');
      return;
    }

    const restMsg = buildRestCue(restSec, exercises[nextIdx], nextSet, hasMoreSets);
    setCoachBanner({ text: restMsg, priority: 'progress' });
    voiceCoach.speak(restMsg, 'progress', 500);

    setRestContext({ nextExerciseIdx: nextIdx, nextSet });
    setRestRemaining(restSec);
    setElapsed(0);
    setPhase('rest');
  };

  const skipRest = () => {
    if (restContext) {
      setCurrentIdx(restContext.nextExerciseIdx);
      setCurrentSet(restContext.nextSet);
    }
    setRestRemaining(0);
    setElapsed(0);
    setPhase('active');
  };

  const handlePrev = () => {
    if (currentIdx > 0) {
      briefedKeyRef.current = '';
      setCurrentIdx((prev) => prev - 1);
      setCurrentSet(1);
      setElapsed(0);
      setPhase('active');
    }
  };

  const togglePause = () => {
    if (phase === 'active') {
      setPhase('paused');
      voiceCoach.pause();
    } else if (phase === 'paused') {
      setPhase('active');
      voiceCoach.resume();
    }
  };

  const reset = () => {
    briefedKeyRef.current = '';
    setPhase('ready');
    setCurrentIdx(0);
    setCurrentSet(1);
    setElapsed(0);
    setRestRemaining(0);
    setEarnedXp(0);
  };

  if (!workout) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold text-white">
          Workout Player
        </h1>
        <EmptyState
          icon={<Dumbbell className="h-8 w-8" />}
          title="No workout loaded"
          description="Generate a workout first and tap Start workout player."
        />
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <CompletionScreen
        workout={workout}
        xp={earnedXp}
        onReset={reset}
        onExit={() => {
          voiceCoach.stop();
          onClear();
        }}
        name={profile?.name ?? ''}
      />
    );
  }

  const exerciseDuration = current?.duration ?? 40;
  const exerciseProgressPct =
    phase === 'active'
      ? Math.min((elapsed / exerciseDuration) * 100, 100)
      : 0;
  const workoutProgressPct =
    exercises.length > 0
      ? Math.round(((currentIdx + (phase === 'ready' ? 0 : 0.5)) / exercises.length) * 100)
      : 0;

  const bannerColor =
    coachBanner.priority === 'safety'
      ? 'border-rose-500/30 bg-rose-500/10 text-rose-200'
      : coachBanner.priority === 'form'
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
      : coachBanner.priority === 'setup'
      ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
      : 'border-lime-400/25 bg-lime-400/10 text-lime-200';

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            {workout.title}
          </h1>
          <p className="text-sm text-white/50">
            {phase === 'ready'
              ? `${exercises.length} exercises · ${workout.estimatedMinutes} min`
              : `Exercise ${currentIdx + 1} of ${exercises.length} · Set ${currentSet} of ${current?.sets ?? 1}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white/80">
            <Languages className="h-3.5 w-3.5 text-cyan-300" />
            <select
              aria-label="Coach language"
              value={coachLanguage}
              onChange={(e) => handleLanguageChange(e.target.value as CoachLanguage)}
              className="bg-transparent text-xs font-medium text-white outline-none"
            >
              {COACH_LANGUAGES.map((lang) => (
                <option key={lang} value={lang} className="bg-ink-900 text-white">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10"
            title={voiceEnabled ? 'Mute voice coach' : 'Enable voice coach'}
          >
            {voiceEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-lime-300" />
                Voice On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-white/40" />
                Muted
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              voiceCoach.stop();
              stopCamera();
              onClear();
            }}
            aria-label="Close workout player"
            className="rounded-xl p-2 text-white/40 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* OVERALL WORKOUT PROGRESS */}
      {phase !== 'ready' && (
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-white/40">
            <span>Workout Progress</span>
            <span>{workoutProgressPct}%</span>
          </div>
          <ProgressBar value={workoutProgressPct} />
        </div>
      )}

      {/* MAIN DUAL-PANE WORKSPACE */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT / PRIMARY: ANIMATED TRAINER & EXERCISE GUIDE */}
        <div className="space-y-4 lg:col-span-7">
          <Card className="relative overflow-hidden">
            <div className="relative min-h-[300px] lg:min-h-[380px]">
              {current && (
                videoUrl && demoMode === 'video' ? (
                  <video
                    key={videoUrl}
                    src={videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full min-h-[300px] w-full object-cover lg:min-h-[380px]"
                  />
                ) : (
                  <ExerciseAnimator
                    exercise={current}
                    autoPlay={phase !== 'paused'}
                    externalPaused={phase === 'paused' || phase === 'rest'}
                    trainerName={profile?.name}
                  />
                )
              )}

              {videoUrl && (
                <button
                  type="button"
                  onClick={() => setDemoMode((m) => (m === 'video' ? 'coach' : 'video'))}
                  className="absolute right-3 top-3 z-10 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-sm hover:border-[#B2FF12]/60"
                >
                  {demoMode === 'video' ? 'Video · Switch to Coach' : 'Coach · Switch to Video'}
                </button>
              )}

              {phase === 'rest' && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-ink-950/90 p-6 text-center backdrop-blur-md">
                  <Timer className="h-10 w-10 text-violet-400" />
                  <p className="mt-3 font-display text-5xl font-bold text-violet-300">
                    {restRemaining}s
                  </p>
                  <p className="mt-1 text-sm text-white/60">
                    Rest &amp; recover
                  </p>
                  {restContext && exercises[restContext.nextExerciseIdx] && (
                    <p className="mt-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white/80">
                      Up next:{' '}
                      <span className="font-semibold text-lime-300">
                        {exercises[restContext.nextExerciseIdx].name}
                      </span>{' '}
                      (Set {restContext.nextSet})
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={skipRest}
                    className="btn-ghost mt-4 py-2 text-xs"
                  >
                    Skip rest
                  </button>
                </div>
              )}
            </div>

            {/* EXERCISE DETAILS */}
            <div className="p-5">
              {phase === 'ready' ? (
                <div className="py-3 text-center">
                  <h2 className="font-display text-xl font-semibold text-white">
                    {workout.title}
                  </h2>
                  <p className="mt-1 text-sm text-white/50">
                    {workout.estimatedMinutes} min · {workout.intensity} intensity · {exercises.length} exercises
                  </p>
                  <p className="mt-2 text-xs text-white/45">
                    Enable your camera on the right for live AI form coaching, or follow the animated trainer directly.
                  </p>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="btn-primary mx-auto mt-5"
                  >
                    <Play className="h-5 w-5" />
                    Start workout
                  </button>
                </div>
              ) : current ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">
                        {current.name}
                      </h2>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {currentDef && (
                          <span className="chip bg-cyan-500/15 text-cyan-300">
                            {currentDef.category}
                          </span>
                        )}
                        <span className="chip bg-lime-400/10 text-lime-300">
                          Set {currentSet}/{current.sets} · {current.reps}
                        </span>
                        <span className="chip bg-white/5 text-white/60">
                          {current.difficulty}
                        </span>
                        <span className="chip bg-violet-500/10 text-violet-300">
                          {current.restSeconds}s rest
                        </span>
                      </div>
                    </div>

                    <span className="font-display text-2xl font-bold text-lime-300">
                      {elapsed}s
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    {current.instructions}
                  </p>

                  {phase === 'active' && (
                    <ProgressBar value={exerciseProgressPct} className="mt-4" />
                  )}

                  {/* Collapsible Form & Safety Details */}
                  <button
                    type="button"
                    onClick={() => setShowDetails((s) => !s)}
                    className="mt-3 flex items-center gap-1.5 text-xs font-medium text-white/50 hover:text-white/80"
                  >
                    {showDetails ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    {showDetails ? 'Hide form & safety guide' : 'View form, tempo & safety guide'}
                  </button>

                  {showDetails && (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-white/65">
                      <p>
                        <span className="font-semibold text-white/85">Tempo:</span>{' '}
                        {current.movementTempo}
                      </p>
                      <p>
                        <span className="font-semibold text-white/85">Setup:</span>{' '}
                        {current.setupInstructions}
                      </p>
                      <p>
                        <span className="font-semibold text-white/85">Camera angle:</span>{' '}
                        {current.cameraPositionInstructions}
                      </p>
                      {current.commonMistakes.length > 0 && (
                        <p>
                          <span className="font-semibold text-amber-300">Avoid:</span>{' '}
                          {current.commonMistakes.join(' · ')}
                        </p>
                      )}
                      <p className="flex items-start gap-1.5 text-amber-200/80">
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        {current.safetyInstructions}
                      </p>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </Card>

          {/* WORKOUT QUEUE */}
          <Card className="p-4">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-white/40">
              Workout queue
            </p>
            <div className="space-y-1.5">
              {exercises.map((ex, index) => (
                <div
                  key={`${ex.name}-${index}`}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    index === currentIdx
                      ? 'bg-lime-400/10 text-lime-300'
                      : index < currentIdx
                      ? 'text-white/30'
                      : 'text-white/60'
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold">
                    {index < currentIdx ? <Check className="h-3 w-3" /> : index + 1}
                  </span>
                  <span className="flex-1 truncate">{ex.name}</span>
                  <span className="text-xs text-white/35">
                    {ex.sets}×{ex.reps}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT / SECONDARY: LIVE CAMERA + AI COACH + CONTROLS */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="overflow-hidden">
            {/* CAMERA STAGE */}
            <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden bg-black lg:min-h-[340px]">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`absolute inset-0 h-full w-full object-cover ${
                  facingMode === 'user' ? '-scale-x-100' : ''
                } ${cameraOn ? 'block' : 'hidden'}`}
              />

              {cameraOn && (
                <PoseOverlay
                  videoRef={videoRef}
                  liveRef={liveRef}
                  mirrored={facingMode === 'user'}
                />
              )}

              {!cameraOn && (
                <div className="flex flex-col items-center gap-2.5 p-6 text-center text-white/40">
                  <Video className="h-11 w-11 text-white/25" />
                  <p className="text-sm font-medium text-white/75">
                    Live Camera Preview
                  </p>
                  <p className="max-w-xs text-xs text-white/45">
                    {current?.cameraPositionInstructions ??
                      'Enable your camera to get real-time form feedback and rep counting.'}
                  </p>
                </div>
              )}

              {cameraOn && (
                <div className="absolute left-3 top-3 z-10 flex items-center gap-2">
                  <span className="flex items-center gap-1.5 rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-medium text-rose-200 backdrop-blur-md">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                    LIVE
                  </span>

                  <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white/80 backdrop-blur-md">
                    {!poseRule
                      ? 'Demo Only'
                      : trackingStatus === 'tracking'
                      ? `Tracking · ${phaseLabel}`
                      : trackingStatus === 'framing'
                      ? 'Adjust framing'
                      : trackingStatus === 'loading'
                      ? 'Loading AI...'
                      : trackingStatus === 'error'
                      ? 'AI model unavailable'
                      : 'No pose detected'}
                  </span>
                </div>
              )}

              {cameraOn && hasMultipleCameras && (
                <button
                  type="button"
                  onClick={switchCamera}
                  aria-label="Switch camera"
                  className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1.5 text-[11px] text-white/85 backdrop-blur-md hover:bg-black/80"
                >
                  <SwitchCamera className="h-3.5 w-3.5" />
                  Flip
                </button>
              )}
            </div>

            <div className="space-y-3 p-4">
              {/* CAMERA ACTIONS */}
              <div className="flex gap-2">
                {!cameraOn ? (
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className="btn-ghost flex-1 py-2.5 text-sm"
                  >
                    <Camera className="h-4 w-4" />
                    Start camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="btn-ghost flex-1 py-2.5 text-sm"
                  >
                    <CameraOff className="h-4 w-4" />
                    Stop camera
                  </button>
                )}
              </div>

              {cameraError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{cameraError}</p>
                </div>
              )}

              {/* 5 SEPARATE HONEST SYSTEM STATUSES */}
              <div className="flex flex-wrap gap-1.5 text-[10px] font-medium">
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    currentDef?.animationSource !== 'unsupported'
                      ? 'bg-lime-400/15 text-lime-300'
                      : 'bg-white/10 text-white/50'
                  }`}
                >
                  {currentDef?.animationSource !== 'unsupported' ? 'Demo Ready' : 'Text Guide'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    cameraOn ? 'bg-lime-400/15 text-lime-300' : 'bg-white/10 text-white/50'
                  }`}
                >
                  {cameraOn ? 'Camera Ready' : 'Camera Off'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    trackingStatus === 'tracking'
                      ? 'bg-cyan-400/15 text-cyan-300'
                      : trackingStatus === 'framing'
                      ? 'bg-amber-400/15 text-amber-300'
                      : 'bg-white/10 text-white/50'
                  }`}
                >
                  {trackingStatus === 'tracking'
                    ? 'Pose Detected'
                    : trackingStatus === 'framing'
                    ? 'Adjust Framing'
                    : 'No Pose'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    poseRule ? 'bg-cyan-400/15 text-cyan-300' : 'bg-amber-400/15 text-amber-300'
                  }`}
                >
                  {poseRule ? 'Tracking Supported' : 'Limited Tracking'}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    phase === 'active'
                      ? 'bg-violet-400/20 text-violet-200'
                      : 'bg-white/10 text-white/50'
                  }`}
                >
                  {phase === 'active' ? 'Coach Active' : 'Coach Standby'}
                </span>
              </div>

              {/* LIVE METRICS */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/5 bg-white/[0.03] p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    {currentDef?.repCountingStrategy === 'transitions'
                      ? 'Transitions'
                      : poseRule?.mode === 'hold'
                      ? 'Hold'
                      : 'Reps'}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-lime-300">
                    {poseRule
                      ? poseRule.mode === 'hold'
                        ? `${holdSeconds}s`
                        : reps
                      : '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-white/5 bg-white/[0.03] p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Form
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-cyan-300">
                    {poseRule && cameraOn ? `${score}%` : '—'}
                  </p>
                </div>

                <div className="rounded-xl border border-white/5 bg-white/[0.03] p-2.5">
                  <p className="text-[10px] uppercase tracking-wider text-white/40">
                    Set
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold text-white">
                    {currentSet}/{current?.sets ?? 1}
                  </p>
                </div>
              </div>

              {/* AI COACH BANNER */}
              <div className={`rounded-xl border p-3 ${bannerColor}`}>
                <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Coach
                </div>
                <p className="text-xs leading-relaxed">{coachBanner.text}</p>
                {!poseRule && (
                  <p className="mt-1.5 text-[11px] text-white/50">
                    Automated form analysis is limited for this movement — follow the animated trainer and voice cues.
                  </p>
                )}
              </div>
            </div>
          </Card>

          {/* PLAYER CONTROLS */}
          {phase !== 'ready' && (
            <Card className="p-4">
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentIdx === 0}
                  aria-label="Previous exercise"
                  className="btn-ghost py-3 disabled:opacity-30"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={togglePause}
                  className="btn-primary col-span-2"
                >
                  {phase === 'active' ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Resume
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => advanceAfterSetOrExercise(true)}
                  aria-label="Next exercise"
                  className="btn-ghost py-3"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              {current && currentSet < current.sets && phase === 'active' && (
                <button
                  type="button"
                  onClick={() => advanceAfterSetOrExercise(false)}
                  className="mt-2 w-full rounded-xl border border-cyan-400/25 bg-cyan-400/5 py-2.5 text-sm font-medium text-cyan-200 transition-colors hover:bg-cyan-400/10"
                >
                  Complete Set {currentSet} &amp; Rest
                </button>
              )}

              <LiveMetricsStrip
                reps={reps}
                targetReps={parseInt(String(current?.reps ?? '12'), 10) || 12}
                isTimeBased={poseRule?.mode === 'hold'}
                elapsedSeconds={elapsed}
                targetSeconds={exerciseDuration}
                caloriesKcal={estimateCaloriesKcal({
                  exerciseName: current?.name,
                  activeSeconds,
                  weightKg: Number(onboarding?.weight) || undefined,
                })}
                workoutPct={workoutProgressPct}
                bpm={hr.bpm}
                hrStatus={hr.status}
                hrError={hr.error}
                hrSupported={hr.isSupported}
                onConnectHr={hr.connect}
                onDisconnectHr={hr.disconnect}
                paused={phase !== 'active'}
              />

              <button
                type="button"
                onClick={completeWorkout}
                className="mt-2 w-full rounded-xl border border-lime-400/20 py-2.5 text-sm font-medium text-lime-300 transition-colors hover:bg-lime-400/5"
              >
                <Check className="mr-1 inline h-4 w-4" />
                Finish workout
              </button>
            </Card>
          )}
        </div>
      </div>

      <CoachCompanionDrawer
        currentExerciseName={current?.name}
        onSubstituteExercise={handleSubstituteCurrent}
      />
    </div>
  );
}

// -----------------------------------------
// COMPLETION SCREEN
// -----------------------------------------

function CompletionScreen({
  workout,
  xp,
  onReset,
  onExit,
  name,
}: {
  workout: GeneratedWorkout;
  xp: number;
  onReset: () => void;
  onExit: () => void;
  name: string;
}) {
  const { coachLanguage, onboarding } = useApp();
  const [feeling, setFeeling] = useState('');
  const [coachReply, setCoachReply] = useState('');
  const [asking, setAsking] = useState(false);

  const askCoach = async (text: string) => {
    const clean = text.trim();
    if (!clean || asking) return;
    setAsking(true);
    setFeeling('');
    const res = await sendCoachChat({
      message: `I just finished ${workout.title} (${workout.estimatedMinutes} min, ${workout.exercises.length} exercises). How I feel: ${clean}`,
      history: [],
      context: {
        goal: onboarding?.goal ?? 'General fitness',
        personality: onboarding?.coachPersonality ?? 'Supportive bestie',
        language: coachLanguage,
        completedWorkout: workout.title,
      },
    });
    setCoachReply(res.reply);
    setAsking(false);
    voiceCoach.speak(res.reply, 'encouragement', 500);
  };

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center animate-scale-in">
      <div className="relative mb-6">
        <div className="absolute inset-0 animate-pulse-ring rounded-full bg-lime-400/20" />
        <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-lime-400 text-ink-950 shadow-glow">
          <PartyPopper className="h-12 w-12" />
        </div>
      </div>

      <h1 className="font-display text-3xl font-bold text-white">
        Workout complete!
      </h1>

      <p className="mt-2 max-w-sm text-white/60">
        {name}, you just finished {workout.title}. Character development detected.
      </p>

      <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-white/40">Duration</p>
          <p className="font-display text-xl font-bold text-white">
            {workout.estimatedMinutes}
            <span className="text-sm text-white/40">m</span>
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-white/40">XP earned</p>
          <p className="font-display text-xl font-bold text-lime-300">+{xp}</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-white/40">Exercises</p>
          <p className="font-display text-xl font-bold text-white">
            {workout.exercises.length}
          </p>
        </Card>
      </div>

      {/* Post-workout AI check-in */}
      <Card className="mt-6 w-full max-w-md p-4 text-left">
        <p className="text-xs font-semibold uppercase tracking-wider text-lime-300">
          AI Coach Check-In · How did that feel today?
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['Felt great!', 'Challenging', 'Legs felt tired'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => askCoach(chip)}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/75 hover:bg-white/10"
            >
              {chip}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askCoach(feeling);
          }}
          className="mt-2.5 flex gap-2"
        >
          <input
            type="text"
            value={feeling}
            onChange={(e) => setFeeling(e.target.value)}
            placeholder="Tell your coach how it felt..."
            className="flex-1 rounded-xl border border-white/10 bg-ink-950 px-3 py-2 text-xs text-white outline-none"
          />
          <button
            type="submit"
            disabled={asking || !feeling.trim()}
            className="rounded-xl bg-lime-400 px-3 py-2 text-xs font-semibold text-ink-950 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
        {coachReply && (
          <p className="mt-3 rounded-xl border border-lime-400/20 bg-lime-400/5 p-3 text-xs leading-relaxed text-white/85">
            {coachReply}
          </p>
        )}
      </Card>

      <div className="mt-8 flex gap-3">
        <button type="button" onClick={onReset} className="btn-ghost">
          <RotateCcw className="h-4 w-4" />
          Do it again
        </button>

        <button type="button" onClick={onExit} className="btn-primary">
          <Check className="h-4 w-4" />
          Back to workouts
        </button>
      </div>
    </div>
  );
}
