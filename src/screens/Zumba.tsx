
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Camera,
  CameraOff,
  CheckCircle2,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

import { useApp } from '@/context/AppContext';
import { Card } from '@/components/ui';
import { PoseOverlay } from '@/components/PoseOverlay';
import { usePoseAnalysis } from '@/hooks/usePoseAnalysis';

// Load the 3D scene only when Zumba is opened.
const Zumba3DScene = lazy(() =>
  import('@/components/zumba/Zumba3DScene').then((module) => ({
    default: module.Zumba3DScene,
  }))
);

const MUSIC_PATH = '/music/bole-chudiyan-trimmed.mp3';

type PlayerPhase = 'ready' | 'active' | 'paused' | 'done' | 'stopped';

function formatTime(seconds: number) {
  const totalSeconds = Math.max(
    0,
    Math.floor(Number.isFinite(seconds) ? seconds : 0)
  );
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`;
}

function cameraErrorMessage(error: unknown) {
  const name = error instanceof Error ? error.name : '';

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Allow camera access in your browser settings, or continue without it.';
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found. You can continue without movement feedback.';
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The camera is already in use by another app. Close it there and try again.';
  }

  if (name === 'SecurityError') {
    return 'Camera access requires localhost or a secure HTTPS connection.';
  }

  return 'The camera could not be started. You can continue without movement feedback.';
}

function SceneLoading() {
  return (
    <div className="flex h-full min-h-80 items-center justify-center rounded-2xl bg-black/30">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-fuchsia-400/30 border-t-fuchsia-400" />
        <p className="mt-3 text-sm text-white/50">
          Loading your 3D dance character...
        </p>
      </div>
    </div>
  );
}

export function Zumba() {
  const { recordWorkout } = useApp();

  const [phase, setPhase] = useState<PlayerPhase>('ready');
  const [playbackTime, setPlaybackTime] = useState(0);
  const [musicDuration, setMusicDuration] = useState(0);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [musicError, setMusicError] = useState('');
  const [musicVolume, setMusicVolume] = useState(65);

  const [motionLabel, setMotionLabel] = useState(
    'Turn the camera on for optional movement feedback.'
  );

  const [movementLevel, setMovementLevel] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const recordedRef = useRef(false);
  const cameraRequestRef = useRef(0);

  const previousPointsRef = useRef<{ x: number; y: number }[] | null>(null);

  const { liveRef, trackingStatus, tracking } = usePoseAnalysis(
    videoRef,
    null,
    phase === 'active' && cameraOn
  );

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    setCameraOn(false);
    setCameraLoading(false);

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    const requestId = cameraRequestRef.current + 1;
    cameraRequestRef.current = requestId;
    setCameraError('');
    setCameraLoading(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException(
          'Camera access requires localhost or HTTPS.',
          'SecurityError'
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      setCameraOn(true);
    } catch (error) {
      if (requestId !== cameraRequestRef.current) return;

      setCameraOn(false);
      setCameraError(cameraErrorMessage(error));
    } finally {
      if (requestId === cameraRequestRef.current) {
        setCameraLoading(false);
      }
    }
  }, []);

  // Attach camera stream.
  useEffect(() => {
    if (!cameraOn || !streamRef.current || !videoRef.current) return;

    const video = videoRef.current;

    video.srcObject = streamRef.current;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;

    video.play().catch(() => {
      setCameraError('Camera opened, but its preview could not start.');
      stopCamera();
    });

    return () => {
      video.pause();
      video.srcObject = null;
    };
  }, [cameraOn, stopCamera]);

  // Music volume.
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = musicVolume / 100;
    }
  }, [musicVolume]);

  // Pause music when session is inactive.
  useEffect(() => {
    if (phase !== 'active') {
      audioRef.current?.pause();
    }
  }, [phase]);

  // Cleanup.
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopCamera();
    };
  }, [stopCamera]);

  // Record completed workout once.
  useEffect(() => {
    if (phase !== 'done' || recordedRef.current) return;

    recordedRef.current = true;

    recordWorkout({
      date: new Date().toISOString().slice(0, 10),
      title: 'Zumba Dance',
      durationMinutes: Math.max(1, Math.ceil(playbackTime / 60)),
      intensity: 'Moderate',
    });

    stopCamera();
  }, [phase, playbackTime, recordWorkout, stopCamera]);

  // Movement feedback.
  useEffect(() => {
    if (phase !== 'active' || !cameraOn) {
      previousPointsRef.current = null;
      setMovementLevel(0);
      if (!cameraOn && phase === 'active') {
        setMotionLabel('Turn the camera on for optional movement feedback.');
      } else if (cameraOn) {
        setMotionLabel('Start the music to enable optional movement feedback.');
      }
      return;
    }

    const interval = window.setInterval(() => {
      if (!tracking) {
        previousPointsRef.current = null;
        setMovementLevel(0);

        if (trackingStatus === 'framing') {
          setMotionLabel('Move into the camera frame.');
        } else if (trackingStatus === 'no-pose') {
          setMotionLabel('Waiting for your body to appear.');
        } else if (trackingStatus === 'loading') {
          setMotionLabel('Loading movement tracking...');
        } else if (trackingStatus === 'error') {
          setMotionLabel('Movement tracking is unavailable.');
        }

        return;
      }

      const points = liveRef.current?.pts;

      if (!points) {
        previousPointsRef.current = null;
        return;
      }

      const indices = [15, 16, 27, 28];

      const visiblePoints = indices
        .map((index) => points[index])
        .filter(
          (point) => point && (point.visibility ?? 0) >= 0.5
        );

      if (visiblePoints.length < 2) {
        previousPointsRef.current = null;
        setMotionLabel('Keep your movements within the camera frame.');
        return;
      }

      const currentPoints = visiblePoints.map((point) => ({
        x: point.x,
        y: point.y,
      }));

      const previous = previousPointsRef.current;

      if (previous && previous.length === currentPoints.length) {
        const movement =
          currentPoints.reduce((total, point, index) => {
            const old = previous[index];

            return total + Math.hypot(
              point.x - old.x,
              point.y - old.y
            );
          }, 0) / currentPoints.length;

        const level = Math.min(100, Math.round(movement * 700));

        setMovementLevel(level);

        if (level < 3) {
          setMotionLabel(
            'Tracking ready — move whenever you are comfortable.'
          );
        } else if (level < 12) {
          setMotionLabel('Nice gentle movement!');
        } else {
          setMotionLabel('Great rhythm — keep enjoying the dance!');
        }
      }

      previousPointsRef.current = currentPoints;
    }, 400);

    return () => window.clearInterval(interval);
  }, [phase, cameraOn, tracking, trackingStatus, liveRef]);

  const startSession = async () => {
    setMusicError('');
    setPlaybackTime(0);
    setMovementLevel(0);
    setMotionLabel('Turn the camera on for optional movement feedback.');

    previousPointsRef.current = null;
    recordedRef.current = false;

    const audio = audioRef.current;

    if (!audio) {
      setMusicError('The music player is not available. Please try again.');
      return;
    }

    audio.currentTime = 0;
    audio.volume = musicVolume / 100;

    try {
      await audio.play();
      setPhase('active');
    } catch {
      setPhase('ready');
      setMusicError(
        'Music could not start. Check that the local music file is available.'
      );
    }
  };

  const pauseSession = () => {
    audioRef.current?.pause();
    setPhase('paused');
  };

  const resumeSession = async () => {
    try {
      const audio = audioRef.current;
      if (!audio) throw new Error('Audio player unavailable');

      await audio.play();
      setPhase('active');
      setMusicError('');
    } catch {
      setMusicError(
        'Music could not resume. The session remains paused.'
      );
    }
  };

  const restartSession = async () => {
    const audio = audioRef.current;
    if (!audio) {
      setMusicError('The music player is not available. Please try again.');
      return;
    }

    audio.pause();
    audio.currentTime = 0;
    setPlaybackTime(0);
    setMusicError('');

    try {
      await audio.play();
      setPhase('active');
    } catch {
      setPhase('paused');
      setMusicError('Music could not restart. The session remains paused.');
    }
  };

  const stopSession = () => {
    audioRef.current?.pause();

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }

    setPlaybackTime(0);
    stopCamera();
    setPhase('stopped');
  };

  const resetSession = () => {
    audioRef.current?.pause();

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
    }

    stopCamera();

    recordedRef.current = false;
    setPlaybackTime(0);
    setMovementLevel(0);
    setCameraError('');
    setMusicError('');
    setPhase('ready');
  };

  const handleSongEnded = () => {
    const duration = audioRef.current?.duration;
    if (duration && Number.isFinite(duration)) {
      setPlaybackTime(duration);
    }
    setPhase('done');
    stopCamera();
  };

  const trackingMessage =
    phase !== 'active'
      ? 'Movement tracking starts only during an active session.'
      : trackingStatus === 'loading'
      ? 'Loading MediaPipe pose model...'
      : trackingStatus === 'error'
        ? 'Pose tracking is unavailable. Check your internet connection; the camera preview can remain on.'
        : trackingStatus === 'framing'
          ? 'Move back slightly so your shoulders and hips are visible.'
          : trackingStatus === 'no-pose'
            ? 'Waiting for you to appear in the camera.'
            : tracking
              ? 'Your body movement is being tracked.'
              : 'Preparing movement tracking...';

  const updatePlaybackTime = () => {
    const audio = audioRef.current;
    if (audio && Number.isFinite(audio.currentTime)) {
      setPlaybackTime(audio.currentTime);
    }
  };

  const handleAudioMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      setMusicDuration(audio.duration);
    }
    updatePlaybackTime();
  };

  const seekMusic = (time: number) => {
    const audio = audioRef.current;
    if (
      !audio ||
      !Number.isFinite(audio.duration) ||
      phase === 'ready' ||
      phase === 'done' ||
      phase === 'stopped'
    ) {
      return;
    }

    const nextTime = Math.min(Math.max(0, time), audio.duration);
    audio.currentTime = nextTime;
    setPlaybackTime(nextTime);
  };

  return (
    <div className="space-y-5">
      <audio
        ref={audioRef}
        src={MUSIC_PATH}
        preload="metadata"
        onLoadedMetadata={handleAudioMetadata}
        onDurationChange={handleAudioMetadata}
        onTimeUpdate={updatePlaybackTime}
        onSeeked={updatePlaybackTime}
        onEnded={handleSongEnded}
        onError={() => {
          setMusicError(
            'The music file could not be found. Check public/music/bole-chudiyan.mp3.'
          );
          setPhase((current) =>
            current === 'active' ? 'paused' : current
          );
        }}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Music2 className="h-5 w-5 text-fuchsia-300" />

            <span className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
              FITADAPT Dance Studio
            </span>
          </div>

          <h1 className="mt-1 font-display text-3xl font-bold text-white">
            Zumba Dance
          </h1>

          <p className="mt-1 text-sm text-white/50">
            Follow the music and dance along with your animated 3D guide.
          </p>
        </div>

        <div className="rounded-xl border border-fuchsia-400/20 bg-fuchsia-400/10 px-4 py-2">
          <p className="text-xs text-fuchsia-200">Dance time</p>
          <p className="font-display text-2xl font-bold text-white">
            {formatTime(playbackTime)}
          </p>
        </div>
      </div>

      {/* Completion */}
      {phase === 'done' ? (
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-lime-300" />

          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            Dance session complete!
          </h2>

          <p className="mt-2 text-sm text-white/55">
            You completed your guided dance session. Great job!
          </p>

          <p className="mt-5 text-3xl font-bold text-fuchsia-300">
            {formatTime(playbackTime)}
          </p>

          <p className="mt-1 text-xs text-white/40">
            Total dance time
          </p>

          <button
            type="button"
            onClick={resetSession}
            className="btn-primary mt-7 w-full"
          >
            <RotateCcw className="h-4 w-4" />
            Dance again
          </button>
        </Card>
      ) : phase === 'stopped' ? (
        <Card className="p-8 text-center">
          <Pause className="mx-auto h-12 w-12 text-violet-300" />

          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            Dance session stopped
          </h2>

          <p className="mt-2 text-sm text-white/55">
            You can start a fresh dance session whenever you're ready.
          </p>

          <button
            type="button"
            onClick={resetSession}
            className="btn-primary mt-6 w-full"
          >
            <RotateCcw className="h-4 w-4" />
            Start again
          </button>
        </Card>
      ) : (
        <>
          {/* 3D demonstration and camera */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="overflow-hidden p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold text-white">
                  3D Dance Demonstration
                </p>

                <span className="rounded-full bg-fuchsia-400/10 px-3 py-1 text-xs text-fuchsia-200">
                  Animated character
                </span>
              </div>

              <div className="h-[min(72vh,640px)] min-h-[420px] w-full overflow-hidden rounded-2xl bg-[#17152d]">
                <Suspense fallback={<SceneLoading />}>
                  <Zumba3DScene audioRef={audioRef} />
                </Suspense>
              </div>

              <div className="mt-4">
                <h2 className="text-xl font-bold text-white">
                  Athletic_man
                </h2>

                <p className="mt-2 text-sm text-fuchsia-200">
                  One full-body animation is embedded in this GLB character.
                </p>

                <p className="mt-2 text-sm leading-relaxed text-white/55">
                  Its movement style has not been verified. The animation
                  follows the music timeline, pauses and seeks with it, and
                  repeats if the song outlasts the clip.
                </p>
              </div>

              <div className="mt-4 rounded-xl bg-white/5 p-4">
                <p className="text-sm font-medium text-white">
                  Beginner tip
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/55">
                  Start with gentle side steps, keep your feet grounded, and
                  follow at a pace that feels comfortable.
                </p>
              </div>
            </Card>

            {/* Camera */}
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold text-white">
                  Your movement
                </p>

                <span
                  className={`rounded-full px-3 py-1 text-xs ${
                    tracking
                      ? 'bg-lime-400/10 text-lime-300'
                      : 'bg-white/5 text-white/45'
                  }`}
                >
                  {tracking
                    ? 'Tracking'
                    : cameraOn
                      ? 'Camera on'
                      : cameraLoading
                        ? 'Connecting'
                        : 'Camera off'}
                </span>
              </div>

              <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-black">
                <video
                  ref={videoRef}
                  muted
                  autoPlay
                  playsInline
                  aria-label="Zumba movement tracking camera"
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
                    {cameraLoading ? (
                      <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-fuchsia-400/30 border-t-fuchsia-400" />
                    ) : (
                      <CameraOff className="mx-auto h-10 w-10 text-white/30" />
                    )}
                    <p className="mt-2 text-sm text-white/45">
                      {cameraLoading
                        ? 'Requesting camera permission...'
                        : 'Camera is off'}
                    </p>
                  </div>
                )}
              </div>

              {cameraError && (
                <p role="alert" className="mt-3 text-xs text-rose-300">
                  {cameraError}
                </p>
              )}

              {cameraOn && (
                <p className="mt-3 text-xs text-white/50">
                  {trackingMessage}
                </p>
              )}

              <div className="mt-4 rounded-xl bg-white/5 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">
                    Movement feedback
                  </span>

                  <span className="text-xs text-fuchsia-200">
                    {movementLevel}%
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400 transition-all duration-300"
                    style={{ width: `${movementLevel}%` }}
                  />
                </div>

                <p className="mt-3 text-xs text-white/55">
                  {motionLabel}
                </p>
              </div>

              <p className="mt-3 text-xs text-white/35">
                Movement feedback is a general motion indicator, not a score
                of your dancing technique.
              </p>

              <button
                type="button"
                onClick={() => {
                  if (cameraOn) stopCamera();
                  else void startCamera();
                }}
                disabled={cameraLoading}
                className="btn-ghost mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cameraOn ? (
                  <CameraOff className="h-4 w-4" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                {cameraLoading
                  ? 'Connecting camera...'
                  : cameraOn
                    ? 'Turn camera off'
                    : 'Turn camera on'}
              </button>
            </Card>
          </div>

          {/* Music */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">
                  <Music2 className="mr-2 inline h-4 w-4 text-fuchsia-300" />
                  Bole Chudiyan
                </p>

                <p className="mt-1 text-xs text-white/45">
                  Your local dance music
                </p>
              </div>

              <div className="flex items-center gap-3">
                <VolumeX className="h-4 w-4 text-white/40" />

                <input
                  type="range"
                  min="0"
                  max="100"
                  value={musicVolume}
                  onChange={(event) =>
                    setMusicVolume(Number(event.target.value))
                  }
                  className="w-28 accent-fuchsia-400"
                  aria-label="Music volume"
                />

                <Volume2 className="h-4 w-4 text-fuchsia-300" />

                <span className="w-9 text-right text-xs text-white/45">
                  {musicVolume}%
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center gap-3">
                <span className="w-12 text-right text-xs tabular-nums text-white/55">
                  {formatTime(playbackTime)}
                </span>
                <input
                  type="range"
                  min="0"
                  max={musicDuration || 1}
                  step="0.1"
                  value={Math.min(playbackTime, musicDuration || 0)}
                  onChange={(event) => seekMusic(Number(event.target.value))}
                  disabled={
                    !musicDuration ||
                    phase === 'ready'
                  }
                  className="min-w-0 flex-1 accent-fuchsia-400 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Music playback position"
                  aria-valuetext={`${formatTime(playbackTime)} of ${formatTime(musicDuration)}`}
                />
                <span className="w-12 text-xs tabular-nums text-white/55">
                  {formatTime(musicDuration)}
                </span>
              </div>
            </div>

            {musicError && (
              <p role="alert" className="mt-3 text-xs text-rose-300">
                {musicError}
              </p>
            )}
          </Card>

          {/* Controls */}
          <Card className="p-4">
            {phase === 'ready' ? (
              <div className="text-center">
                <p className="mb-4 text-sm text-white/55">
                  Your music and 3D dance animation are ready.
                  Turn on the camera only if you want optional movement
                  feedback.
                </p>

                <button
                  type="button"
                  onClick={startSession}
                  className="btn-primary w-full py-4 text-base"
                >
                  <Play className="h-5 w-5" />
                  Start Zumba
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {phase === 'active' ? (
                  <button
                    type="button"
                    onClick={pauseSession}
                    className="btn-primary"
                  >
                    <Pause className="h-4 w-4" />
                    Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={resumeSession}
                    className="btn-primary"
                  >
                    <Play className="h-4 w-4" />
                    Resume
                  </button>
                )}

                <button
                  type="button"
                  onClick={restartSession}
                  className="btn-ghost"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restart
                </button>

                <button
                  type="button"
                  onClick={stopSession}
                  className="btn-ghost"
                >
                  <X className="h-4 w-4" />
                  Stop
                </button>
              </div>
            )}
          </Card>

          {/* Safety note */}
          <Card className="border-amber-400/15 p-4">
            <p className="text-xs leading-relaxed text-white/55">
              Follow movements at a comfortable pace. You can make any
              movement smaller, keep your feet grounded, pause, or stop
              whenever you need to.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
