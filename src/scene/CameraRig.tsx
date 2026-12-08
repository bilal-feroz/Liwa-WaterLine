import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import type { CameraShot } from '../state/appState';
import type { FarmLayout } from './layout';
import { cameraShots } from './shots';

/** Aspect ratio the shots were framed for. Narrower screens step back. */
const FRAMED_ASPECT = 1.45;
const EASE = 2.4;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Eases the camera between the three fixed shots. No free orbit. */
export function CameraRig({ shot, layout }: { shot: CameraShot; layout: FarmLayout }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const shots = useMemo(() => cameraShots(layout), [layout]);

  const target = useRef(new Vector3());
  const desired = useRef(new Vector3());
  const goal = useRef(new Vector3());
  const placed = useRef(false);

  useFrame((_, delta) => {
    const { position, target: lookAt, fov } = shots[shot];
    const aspect = size.width / Math.max(size.height, 1);
    const stepBack = aspect < FRAMED_ASPECT ? FRAMED_ASPECT / aspect : 1;

    goal.current.set(...lookAt);
    desired.current
      .set(...position)
      .sub(goal.current)
      .multiplyScalar(stepBack)
      .add(goal.current);

    const snap = !placed.current || prefersReducedMotion();
    if (snap) {
      camera.position.copy(desired.current);
      target.current.copy(goal.current);
      camera.fov = fov;
      placed.current = true;
    } else {
      camera.position.x = MathUtils.damp(camera.position.x, desired.current.x, EASE, delta);
      camera.position.y = MathUtils.damp(camera.position.y, desired.current.y, EASE, delta);
      camera.position.z = MathUtils.damp(camera.position.z, desired.current.z, EASE, delta);
      target.current.x = MathUtils.damp(target.current.x, goal.current.x, EASE, delta);
      target.current.y = MathUtils.damp(target.current.y, goal.current.y, EASE, delta);
      target.current.z = MathUtils.damp(target.current.z, goal.current.z, EASE, delta);
      camera.fov = MathUtils.damp(camera.fov, fov, EASE, delta);
    }

    camera.lookAt(target.current);
    camera.updateProjectionMatrix();
  });

  return null;
}
