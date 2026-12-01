import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  X,
  AlertTriangle,
  Flower2,
} from 'lucide-react';

import { useApp } from '@/context/AppContext';
import { Card } from '@/components/ui';
import { YogaFigure } from '@/components/YogaFigure';
import { PoseOverlay } from '@/components/PoseOverlay';
import { usePoseAnalysis } from '@/hooks/usePoseAnalysis';
import { calcAngle } from '@/lib/poseRules';
import {
  buildYogaSession,
  type YogaAnswers,
  type YogaSession,
} from '@/lib/yogaSafety';

interface YogaPlayerProps {
  session: YogaSession;
  answers: YogaAnswers;
  onBack: () => void;
}

type PlayerPhase = 'active' | 'paused' | 'done' | 'stopped' | 'pain-stopped';

export function YogaPlayer({
  session,
  answers,
  onBack,
}: YogaPlayerProps) {
  const { recordWorkout } = useApp();

  const [activeSession, setActiveSession] = useState(session);
  const [phase, setPhase] = useState<PlayerPhase>('active');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remaining, setRemaining] = useState(session.poses[0]?.durationSeconds ?? 45);
  const [elapsed, setElapsed] = useState(0);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [voiceOn, setVoiceOn] = useState(true);
  const [rating, setRating] = useState<number | null>(null);
  const [breathingIn, setBreathingIn] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordedRef = useRef(false);

  const currentPose = activeSession.poses[currentIndex];

  const {
    liveRef,
    trackingStatus,
    tracking,
  } = usePoseAnalysis(
    videoRef,
    'standingstretch',
    phase === 'active' && cameraOn
  );

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = async () => {
    setCameraError('');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access requires localhost or HTTPS.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraOn(true);
    } catch (error) {
      setCameraOn(false);
      setCameraError(
        error instanceof Error ? error.message : 'Camera permission was blocked.'
      );
    }
  };

  useEffect(() => {
    if (!cameraOn || !streamRef.current || !videoRef.current) return;

    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;

    video.play().catch(() => {
      setCameraError('Camera opened, but the video preview could not start.');
    });

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraOn]);

  useEffect(() => {
    return () => {
      stopCamera();

      if (typeof window !== 'undefined') {
        window.speechSynthesis?.cancel();
      }
    };
  }, [stopCamera]);

  useEffect(() => {
    setRemaining(currentPose?.durationSeconds ?? 45);
  }, [currentIndex, currentPose]);

  useEffect(() => {
    if (phase !== 'active') return;

    const timer = window.setInterval(() => {
      setElapsed((previous) => previous + 1);

      setRemaining((previous) => {
        if (previous <= 1) {
          if (currentIndex >= activeSession.poses.length - 1) {
            setPhase('done');
            return 0;
          }

          setCurrentIndex((index) => index + 1);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, currentIndex, activeSession.poses.length]);

  useEffect(() => {
    if (phase !== 'active' || !voiceOn || !currentPose) return;

    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      `${currentPose.name}. ${currentPose.instructions[0]}`
    );

    utterance.rate = 0.85;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);

    return () => window.speechSynthesis.cancel();
  }, [currentIndex, phase, voiceOn, currentPose]);

  useEffect(() => {
    if (phase !== 'done' || recordedRef.current) return;

    recordedRef.current = true;

    recordWorkout({
      date: new Date().toISOString().slice(0, 10),
      title: 'Gentle Yoga',
      durationMinutes: Math.max(1, Math.ceil(elapsed / 60)),
      intensity: 'Gentle',
    });

    stopCamera();
  }, [phase, elapsed, recordWorkout, stopCamera]);

  useEffect(() => {
    const breathing = window.setInterval(() => {
      setBreathingIn((previous) => !previous);
    }, 4000);

    return () => window.clearInterval(breathing);
  }, []);

  const skipPose = () => {
    if (currentIndex >= activeSession.poses.length - 1) {
      setPhase('done');
      return;
    }

    setCurrentIndex((previous) => previous + 1);
  };

  const stopSession = () => {
    stopCamera();
    window.speechSynthesis?.cancel();
    setPhase('stopped');
  };

  const stopForPain = () => {
    stopCamera();
    window.speechSynthesis?.cancel();
    setPhase('pain-stopped');
  };

  const tryGentlerSession = () => {
    const result = buildYogaSession({
      ...answers,
      minutes: 5,
      goal: 'relax',
      feeling: 'tired',
    });

    if (!result.session) return;

    recordedRef.current = false;
    setActiveSession(result.session);
    setCurrentIndex(0);
    setElapsed(0);
    setRemaining(result.session.poses[0]?.durationSeconds ?? 45);
    setPhase('active');
  };

  const pts = liveRef.current?.pts;

const spineAngle =
  pts?.[11] && pts?.[23] && pts?.[25]
    ? calcAngle(pts[11], pts[23], pts[25])
    : null;

  const alignmentHint =
    tracking && spineAngle !== null && spineAngle > 150
      ? 'Nice long spine.'
      : tracking
      ? 'Move gently and stay within your comfortable range.'
      : 'Camera alignment hints appear when tracking is ready.';

  const progress = currentPose
    ? Math.round(
        ((currentPose.durationSeconds - remaining) /
          currentPose.durationSeconds) *
          100
      )
    : 0;

  if (phase === 'done') {
    return (
      <div className="space-y-5">
        <Card className="p-7 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-lime-300" />
          <h1 className="mt-4 font-display text-3xl font-bold text-white">
            Session complete
          </h1>
          <p className="mt-2 text-sm text-white/55">
            You made time for a gentle movement break. Well done.
          </p>

          <div className="mt-6 flex justify-center gap-8">
            <div>
              <p className="text-3xl font-bold text-lime-300">
                {Math.ceil(elapsed / 60)}
              </p>
              <p className="text-xs text-white/45">Minutes</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-violet-300">
                {activeSession.poses.length}
              </p>
              <p className="text-xs text-white/45">Poses</p>
            </div>
          </div>

          <h2 className="mt-8 text-sm font-semibold text-white">
            How do you feel now?
          </h2>

          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`Rate how you feel ${value} out of 5`}
                aria-pressed={rating === value}
                className={`h-12 w-12 rounded-xl border text-lg transition ${
                  rating === value
                    ? 'border-lime-400 bg-lime-400/15 text-lime-300'
                    : 'border-white/10 bg-white/5 text-white/60'
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <p className="mt-2 text-xs text-white/40">
            1 = not great · 5 = very good
          </p>
        </Card>

        <button className="btn-primary w-full" onClick={onBack}>
          Back to FitAdapt
        </button>
      </div>
    );
  }

  if (phase === 'pain-stopped' || phase === 'stopped') {
    const easier = buildYogaSession({
      ...answers,
      minutes: 5,
      goal: 'relax',
      feeling: 'tired',
    });

    return (
      <div className="space-y-4">
        <Card className="p-6">
          <AlertTriangle className="h-9 w-9 text-amber-300" />
          <h2 className="mt-3 font-display text-xl font-semibold text-white">
            {phase === 'pain-stopped'
              ? 'Session stopped'
              : 'Session paused'}
          </h2>
          <p className="mt-2 text-sm text-white/60">
            {phase === 'pain-stopped'
              ? 'You did the right thing by stopping. Do not push through pain.'
              : 'Your session was stopped. You can return to the yoga check-in.'}
          </p>
          {phase === 'pain-stopped' && (
            <p className="mt-3 text-xs text-white/50">
              If discomfort continues, speak with a healthcare professional.
            </p>
          )}
        </Card>

        {phase === 'pain-stopped' && easier.session && (
          <button className="btn-primary w-full" onClick={tryGentlerSession}>
            Try a gentler seated-focused session
          </button>
        )}

        <button className="btn-ghost w-full" onClick={onBack}>
          Return to check-in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Flower2 className="h-5 w-5 text-lime-300" />
            <span className="text-xs font-semibold uppercase tracking-wider text-lime-300">
              Gentle Yoga
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            {currentPose?.name}
          </h1>
          <p className="text-xs text-white/45">
            Pose {currentIndex + 1} of {activeSession.poses.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setVoiceOn((previous) => !previous)}
          className="btn-ghost px-3 py-2"
          aria-label={voiceOn ? 'Mute spoken instructions' : 'Enable spoken instructions'}
        >
          {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          {voiceOn ? 'Voice on' : 'Muted'}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden p-4">
          <div className="flex h-72 items-center justify-center rounded-2xl bg-gradient-to-b from-lime-400/5 to-violet-500/5">
            {currentPose && (
              <YogaFigure
                kind={currentPose.kind}
                poseName={currentPose.name}
              />
            )}
          </div>

          <div className="mt-4">
            <p className="text-xs uppercase tracking-wider text-lime-300">
              Your modification
            </p>
            <p className="mt-1 text-sm text-white/70">
              {currentPose?.modifications}
            </p>
          </div>

          <div className="mt-4 space-y-2">
            {currentPose?.instructions.map((instruction) => (
              <p key={instruction} className="text-sm text-white/60">
                • {instruction}
              </p>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-black">
              <video
                ref={videoRef}
                muted
                autoPlay
                playsInline
                aria-label="Yoga camera preview"
                className={`absolute inset-0 h-full w-full object-cover ${
                  cameraOn ? 'visible' : 'invisible'
                }`}
              />

              {cameraOn && (
                <PoseOverlay
                  videoRef={videoRef}
                  liveRef={liveRef}
                  mirrored
                />
              )}

              {!cameraOn && (
                <div className="text-center">
                  <CameraOff className="mx-auto h-8 w-8 text-white/35" />
                  <p className="mt-2 text-xs text-white/45">
                    Camera is off
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {!cameraOn ? (
                <button className="btn-ghost flex-1" onClick={startCamera}>
                  <Camera className="h-4 w-4" />
                  Enable camera
                </button>
              ) : (
                <button className="btn-ghost flex-1" onClick={stopCamera}>
                  <CameraOff className="h-4 w-4" />
                  Turn camera off
                </button>
              )}
            </div>

            {cameraError && (
              <p role="alert" className="mt-2 text-xs text-rose-300">
                {cameraError}
              </p>
            )}

            {cameraOn && (
              <p className="mt-2 text-xs text-white/50">
                {trackingStatus === 'loading'
                  ? 'Loading the pose model…'
                  : trackingStatus === 'error'
                  ? 'Pose model could not load. Check your connection.'
                  : trackingStatus === 'framing'
                  ? 'Move slightly so your upper body is visible.'
                  : trackingStatus === 'no-pose'
                  ? 'Waiting for a person to appear in the camera.'
                  : tracking
                  ? alignmentHint
                  : 'Preparing pose tracking…'}
              </p>
            )}
          </Card>

          <Card className="p-5 text-center">
            <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-lime-400/30">
              <div>
                <p className="font-display text-4xl font-bold text-white">
                  {remaining}
                </p>
                <p className="text-xs text-white/45">seconds</p>
              </div>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-lime-400 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-5 flex flex-col items-center gap-2">
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/15 text-violet-300 transition-transform duration-[4000ms] ${
                  breathingIn ? 'scale-110' : 'scale-90'
                }`}
                aria-label={breathingIn ? 'Inhale gently' : 'Exhale gently'}
              >
                <span className="text-xs font-semibold">
                  {breathingIn ? 'Inhale' : 'Exhale'}
                </span>
              </div>
              <p className="text-xs text-white/45">
                Follow your natural breathing. Do not force it.
              </p>
            </div>
          </Card>

          <div className="grid grid-cols-3 gap-2">
            <button
              className="btn-ghost"
              onClick={() => setPhase(phase === 'active' ? 'paused' : 'active')}
              aria-label={phase === 'active' ? 'Pause session' : 'Resume session'}
            >
              {phase === 'active'
                ? <Pause className="h-4 w-4" />
                : <Play className="h-4 w-4" />}
              {phase === 'active' ? 'Pause' : 'Resume'}
            </button>

            <button className="btn-ghost" onClick={skipPose}>
              <SkipForward className="h-4 w-4" />
              Skip
            </button>

            <button className="btn-ghost" onClick={stopSession}>
              <X className="h-4 w-4" />
              Stop
            </button>
          </div>

          <button
            className="w-full rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-400/15"
            onClick={stopForPain}
          >
            I feel pain — stop session
          </button>
        </div>
      </div>

      <Card className="border-amber-500/15 p-4">
        <p className="text-xs text-white/55">
          Not medical advice. These are general beginner wellness movements, not treatment or rehabilitation. Stop if you feel pain, dizziness, or unusual discomfort.
        </p>
      </Card>
    </div>
  );
}