import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { RefObject } from 'react';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, useAnimations, useGLTF } from '@react-three/drei';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import * as THREE from 'three';

const MODEL_PATH = '/models/zumba-dancer.glb?v=anarkali2';

interface AnimatedDancerProps {
  audioRef: RefObject<HTMLAudioElement | null>;
}

function AnimatedDancer({ audioRef }: AnimatedDancerProps) {
  const { scene, animations } = useGLTF(MODEL_PATH);
  const model = useMemo(() => cloneSkeleton(scene), [scene]);
  const dancerRef = useRef<THREE.Group>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const { actions, names, mixer } = useAnimations(animations, dancerRef);
  const camera = useThree((state) => state.camera);
  const canvasSize = useThree((state) => state.size);

  useLayoutEffect(() => {
    const group = dancerRef.current;
    if (!group) return;

    group.scale.setScalar(1);
    group.position.set(0, 0, 0);
    group.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();

    bounds.getSize(size);
    bounds.getCenter(center);

    if (
      !Number.isFinite(size.y) ||
      size.y <= 0 ||
      !Number.isFinite(size.x)
    ) {
      console.error('Invalid dancer dimensions.');
      return;
    }

    const targetHeight = 2.35;
    const scale = targetHeight / size.y;

    group.scale.setScalar(scale);
    group.position.set(
      -center.x * scale,
      -bounds.min.y * scale,
      -center.z * scale
    );
    group.updateMatrixWorld(true);

    if (camera instanceof THREE.PerspectiveCamera) {
      const verticalFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(canvasSize.width / Math.max(canvasSize.height, 1), 0.1);
      const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
      const heightDistance =
        targetHeight / (2 * Math.tan(verticalFov / 2));
      const widthDistance =
        (size.x * scale) / (2 * Math.tan(horizontalFov / 2));
      const distance = Math.max(heightDistance, widthDistance) * 1.18;

      camera.position.set(0, targetHeight * 0.52, distance);
      camera.lookAt(0, targetHeight * 0.5, 0);
      camera.updateProjectionMatrix();
    }
  }, [camera, canvasSize.height, canvasSize.width, model]);

  useEffect(() => {
    if (!names.length) {
      console.error('No animation clips found in GLB.');
      return;
    }

    const action = actions[names[0]];

    if (!action) {
      console.error('Could not initialize animation:', names[0]);
      return;
    }

    action.reset();
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.setEffectiveWeight(1);
    action.play();
    action.paused = true;
    actionRef.current = action;
    mixer.update(0);

    return () => {
      actionRef.current = null;
      action.stop();
    };
  }, [actions, mixer, names]);

  useFrame(() => {
    const audio = audioRef.current;
    const action = actionRef.current;

    if (!audio || !action) return;

    const duration = action.getClip().duration;
    if (!Number.isFinite(duration) || duration <= 0) return;

    const currentTime = Number.isFinite(audio.currentTime)
      ? Math.max(0, audio.currentTime)
      : 0;

    action.time = currentTime % duration;
  }, -1);

  return (
    <group ref={dancerRef}>
      <primitive object={model} dispose={null} />
    </group>
  );
}

function LoadingDancer() {
  return (
    <Html center>
      <div className="whitespace-nowrap rounded-lg bg-black/50 px-3 py-2 text-sm text-white/70">
        Loading 3D dancer...
      </div>
    </Html>
  );
}

export function Zumba3DScene({ audioRef }: AnimatedDancerProps) {
  return (
    <div className="relative aspect-video w-full min-h-[280px] overflow-hidden rounded-2xl bg-gradient-to-br from-[#21132f] via-[#17152d] to-[#111827]">
      <Canvas
        camera={{
          position: [0, 1.2, 4.4],
          fov: 35,
          near: 0.1,
          far: 100,
        }}
        dpr={1}
        frameloop="always"
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'low-power',
        }}
        onCreated={({ gl }) => {
          gl.setClearColor('#17152d', 1);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.NoToneMapping;
          gl.toneMappingExposure = 1;
        }}
      >
        <ambientLight intensity={0.65} />
        <hemisphereLight args={['#fff5e6', '#2a1f1a', 0.85]} />
        <directionalLight position={[3, 5, 4]} intensity={1.1} />

        <Suspense fallback={<LoadingDancer />}>
          <AnimatedDancer audioRef={audioRef} />
        </Suspense>
      </Canvas>

      <div className="pointer-events-none absolute left-4 top-4 z-10">
        <span className="rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-3 py-1 text-xs font-semibold text-fuchsia-200">
          3D motion reference
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-0 right-0 z-10 text-center">
        <span className="rounded-full bg-black/30 px-3 py-1 text-xs text-white/80">
          Athletic_man · Original GLB character
        </span>
      </div>
    </div>
  );
}

useGLTF.preload(MODEL_PATH);
