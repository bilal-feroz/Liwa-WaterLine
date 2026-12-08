import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, MathUtils, MeshStandardMaterial, type Group, type PointLight } from 'three';
import { runState } from '../state/runClock';
import { Anchor } from './Anchor';
import { assemble } from './assemble';
import { sceneTime } from './clock';
import { CLICK_SLOP_PX, useHoverCursor } from './cursor';
import type { Vec3 } from './layout';
import {
  COUPLING_AT,
  couplingParts,
  LAMP_AT,
  MOTOR_BASE,
  motorParts,
  STATION_HEIGHT_M,
  stationParts,
} from './pumpParts';

const LAMP_IDLE = new Color('#c2412d');
const LAMP_STARTING = new Color('#f4a56f');
const LAMP_RUNNING = new Color('#59f0a8');

/** Shaft speed at full flow, radians a second. Slow enough to read as turning, not flicker. */
const SHAFT_SPEED = 26;

/**
 * The pump on its pad. It is the one working machine on the farm: the motor
 * shakes and the shaft turns while a run plays, and its lamp says which
 * state it is in. Clicking it starts or stops the run.
 */
export function PumpStation({ position, onToggle }: { position: Vec3; onToggle(): void }) {
  const motor = useRef<Group>(null);
  const coupling = useRef<Group>(null);
  const glow = useRef<PointLight>(null);
  const live = useRef({ power: 0 });

  const geometry = useMemo(
    () => ({
      station: assemble(stationParts()),
      motor: assemble(motorParts()),
      coupling: assemble(couplingParts()),
    }),
    [],
  );

  const material = useMemo(
    () => ({
      body: new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25 }),
      lamp: new MeshStandardMaterial({ color: '#1a1a1a', emissive: LAMP_IDLE, emissiveIntensity: 0.9, roughness: 0.3 }),
    }),
    [],
  );

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
      for (const item of Object.values(material)) item.dispose();
    },
    [geometry, material],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const run = runState();
    const pumping = run.phase === 'priming' || run.phase === 'running';
    const v = live.current;
    // A motor takes a moment to reach speed and a moment to run down.
    v.power = MathUtils.damp(v.power, pumping ? 1 : 0, pumping ? 3.2 : 1.6, dt);

    const t = sceneTime.value;
    if (motor.current) {
      motor.current.position.set(
        MOTOR_BASE[0] + Math.sin(t * 71) * 0.0035 * v.power,
        MOTOR_BASE[1] + Math.sin(t * 97) * 0.0015 * v.power,
        MOTOR_BASE[2] + Math.cos(t * 83) * 0.0035 * v.power,
      );
    }
    if (coupling.current) coupling.current.rotation.y -= dt * SHAFT_SPEED * v.power;

    // Red at rest, a blinking amber while the line fills, green once water is counted.
    const lamp = material.lamp;
    if (run.phase === 'priming') {
      lamp.emissive.copy(LAMP_STARTING);
      lamp.emissiveIntensity = 1.2 + 1.4 * (0.5 + 0.5 * Math.sin(t * 14));
    } else if (run.phase === 'running') {
      lamp.emissive.copy(LAMP_RUNNING);
      lamp.emissiveIntensity = 2.6;
    } else {
      lamp.emissive.copy(LAMP_IDLE);
      lamp.emissiveIntensity = 0.9;
    }
    if (glow.current) {
      glow.current.color.copy(lamp.emissive);
      glow.current.intensity = pumping ? lamp.emissiveIntensity * 1.6 : 0.6;
    }
  });

  const hover = useHoverCursor();
  const toggle = (event: ThreeEvent<MouseEvent>) => {
    // Letting go over the pump after turning the view is not a press.
    if (event.delta > CLICK_SLOP_PX) return;
    event.stopPropagation();
    onToggle();
  };

  return (
    <group position={position}>
      <mesh geometry={geometry.station} material={material.body} castShadow receiveShadow />
      <group ref={motor} position={MOTOR_BASE}>
        <mesh geometry={geometry.motor} material={material.body} castShadow />
      </group>
      <group ref={coupling} position={COUPLING_AT}>
        <mesh geometry={geometry.coupling} material={material.body} />
      </group>

      <mesh position={LAMP_AT} material={material.lamp}>
        <sphereGeometry args={[0.062, 14, 10]} />
      </mesh>
      <pointLight ref={glow} position={[LAMP_AT[0], LAMP_AT[1] + 0.1, LAMP_AT[2] + 0.2]} distance={7} decay={2} />

      {/* One generous target, so the pump is easy to hit from the dunes */}
      <mesh
        position={[0.15, STATION_HEIGHT_M / 2, 0.05]}
        visible={false}
        onClick={toggle}
        {...hover}
      >
        <boxGeometry args={[3.2, STATION_HEIGHT_M, 2.8]} />
      </mesh>

      <Anchor id="pump" position={[0, STATION_HEIGHT_M + 0.25, -0.45]} />
    </group>
  );
}
