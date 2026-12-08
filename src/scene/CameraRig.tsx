import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import type { CameraShot } from '../state/appState';
import { markExplored } from '../state/explored';
import { prefersReducedMotion, sceneTime } from './clock';
import { CLICK_SLOP_PX } from './cursor';
import type { FarmLayout } from './layout';
import { orbitGoal, orbitIdleFor, resetOrbit, turnOrbit, zoomOrbit } from './orbit';
import { nearestTurn, orbitPosition } from './orbitMath';
import { cameraShots } from './shots';
import { groundHeight } from './terrainGeometry';

/** Aspect ratio the shots were framed for. Narrower screens step back. */
const FRAMED_ASPECT = 1.45;
const EASE = 2.4;
/** The hand is followed faster than a change of shot. */
const HAND_EASE = 9;
/** The camera keeps this far above the sand, metres. */
const CLEARANCE_M = 0.6;
/** Left alone this long, the camera starts to drift. */
const DRIFT_AFTER_S = 3;
/** How far it drifts either way, radians: enough for the palms to slide past each other. */
const DRIFT_RAD = 0.03;
/** The first shot is flown into: from this many times farther back, and this much higher. */
const ARRIVAL_BACK = 1.75;
const ARRIVAL_LIFT_M = 16;
/** The pace of that arrival, slower than a change of shot, and how long it holds. */
const ARRIVAL_EASE = 1.05;
const ARRIVAL_S = 4.5;

/** True when the page itself scrolls, so the wheel belongs to the page. */
const pageScrolls = () => document.documentElement.scrollHeight > window.innerHeight + 1;

/**
 * Flies the camera in to the first shot, eases it between the exhibit's shots,
 * and lets a hand turn, tilt and zoom it about the shot's subject: drag, pinch,
 * or the wheel. Picking a shot, or a double press, puts it back.
 */
export function CameraRig({ shot, layout }: { shot: CameraShot; layout: FarmLayout }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const size = useThree((state) => state.size);
  const shots = useMemo(() => cameraShots(layout), [layout]);

  const target = useRef(new Vector3());
  const desired = useRef(new Vector3());
  const goal = useRef(new Vector3());
  /** Where the shot itself has the camera, before the hand's turn is added. */
  const base = useRef(new Vector3());
  const live = useRef({ yaw: 0, pitch: 0, zoom: 1 });
  const placed = useRef(false);
  /** Seconds of the opening arrival still to play. */
  const arriving = useRef(0);

  // A new shot starts as it was framed, by the short way round.
  useEffect(() => {
    resetOrbit();
    live.current.yaw = nearestTurn(live.current.yaw);
    // Asking for a shot ends the arrival: the camera goes there at the usual pace.
    arriving.current = 0;
  }, [shot]);

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number; travelled: number }>();

    const spread = () => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, travelled: 0 });
    };

    const move = (event: PointerEvent) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      const before = spread();
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.travelled += Math.hypot(dx, dy);

      if (pointers.size === 1) {
        // A press that barely moves is a click on something in the scene.
        if (pointer.travelled < CLICK_SLOP_PX) return;
        canvas.classList.add('is-grabbing');
        turnOrbit(dx, dy, canvas.clientHeight, sceneTime.value);
        markExplored();
      } else if (pointers.size === 2) {
        const after = spread();
        if (before > 0 && after > 0) {
          zoomOrbit(before / after, sceneTime.value);
          markExplored();
        }
      }
    };

    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size === 0) canvas.classList.remove('is-grabbing');
    };

    const wheel = (event: WheelEvent) => {
      // On a page that scrolls, the wheel scrolls it. A pinch on a trackpad still zooms.
      if (pageScrolls() && !event.ctrlKey) return;
      event.preventDefault();
      zoomOrbit(Math.exp(event.deltaY * (event.ctrlKey ? 0.01 : 0.0012)), sceneTime.value);
      markExplored();
    };

    // Lost in the dunes: a double press puts the shot back as it was framed.
    const home = () => resetOrbit();

    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('dblclick', home);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('dblclick', home);
      canvas.classList.remove('is-grabbing');
    };
  }, [canvas]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const { position, target: lookAt, fov } = shots[shot];
    const aspect = size.width / Math.max(size.height, 1);
    const stepBack = aspect < FRAMED_ASPECT ? FRAMED_ASPECT / aspect : 1;
    const still = prefersReducedMotion();

    goal.current.set(...lookAt);
    desired.current
      .set(...position)
      .sub(goal.current)
      .multiplyScalar(stepBack)
      .add(goal.current);

    // Left alone, the camera sways a little so the scene never sits dead still.
    const idle = orbitIdleFor(sceneTime.value);
    const drift =
      still || idle < DRIFT_AFTER_S
        ? 0
        : Math.sin(sceneTime.value * 0.16) * DRIFT_RAD * Math.min(1, (idle - DRIFT_AFTER_S) / 4);

    const v = live.current;
    const snap = !placed.current || still;
    if (snap) {
      base.current.copy(desired.current);
      target.current.copy(goal.current);
      camera.fov = fov;
      v.yaw = orbitGoal.yaw;
      v.pitch = orbitGoal.pitch;
      v.zoom = orbitGoal.zoom;
      if (!placed.current && !still) {
        // The exhibit opens in the air: the camera comes down out of the haze to its first shot.
        base.current.sub(goal.current).multiplyScalar(ARRIVAL_BACK).add(goal.current);
        base.current.y += ARRIVAL_LIFT_M;
        arriving.current = ARRIVAL_S;
      }
      placed.current = true;
    } else {
      const pace = arriving.current > 0 ? ARRIVAL_EASE : EASE;
      arriving.current = Math.max(0, arriving.current - dt);
      base.current.x = MathUtils.damp(base.current.x, desired.current.x, pace, dt);
      base.current.y = MathUtils.damp(base.current.y, desired.current.y, pace, dt);
      base.current.z = MathUtils.damp(base.current.z, desired.current.z, pace, dt);
      target.current.x = MathUtils.damp(target.current.x, goal.current.x, EASE, dt);
      target.current.y = MathUtils.damp(target.current.y, goal.current.y, EASE, dt);
      target.current.z = MathUtils.damp(target.current.z, goal.current.z, EASE, dt);
      camera.fov = MathUtils.damp(camera.fov, fov, EASE, dt);
      // Follow the hand briskly. Going back to a shot takes the shot's own pace.
      const ease = Number.isFinite(idle) ? HAND_EASE : EASE;
      v.yaw = MathUtils.damp(v.yaw, orbitGoal.yaw + drift, ease, dt);
      v.pitch = MathUtils.damp(v.pitch, orbitGoal.pitch, ease, dt);
      v.zoom = MathUtils.damp(v.zoom, orbitGoal.zoom, ease, dt);
    }

    const [x, y, z] = orbitPosition(base.current.toArray(), target.current.toArray(), v);
    // Turning must never put the camera inside a dune.
    camera.position.set(x, Math.max(y, groundHeight(x, z, layout) + CLEARANCE_M), z);
    camera.lookAt(target.current);
    camera.updateProjectionMatrix();
  });

  return null;
}
