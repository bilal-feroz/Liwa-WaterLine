import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  Vector2,
  Vector3,
  type InstancedMesh,
  type Material,
} from 'three';
import { runState } from '../state/runClock';
import type { Atmosphere } from './atmosphere';
import { sceneTime } from './clock';
import {
  BASIN_FLOOR_INSET_M,
  BUBBLER_HEIGHT_M,
  buildBanksGeometry,
  buildBubblerGeometry,
  buildPipesGeometry,
} from './irrigationGeometry';
import type { FarmLayout } from './layout';
import { pipeNetwork } from './network';
import { seededRandom } from './random';

const MINT = '#74e5cf';
const AMBER = '#f4a56f';

/** Water never quite reaches the foot of the bank. */
const WATER_REACH = 0.97;
/** The pool a bubbler makes the moment water reaches it, as a fraction of the basin floor. */
const PUDDLE = 0.2;
/** How dark and how wide the basins start: last night's water has not fully dried. */
const RESTING_WET = 0.34;
const RESTING_WET_RADIUS = 0.66;

const WET_Y = 0.012;
const WATER_Y = 0.034;
const RING_Y = 0.05;
const BELL_HEIGHT_M = BUBBLER_HEIGHT_M - 0.02;

export interface IrrigationProps {
  layout: FarmLayout;
  atmosphere: Atmosphere;
  /** Flow at the pump, L/min, shared between every palm on the valve. */
  flowLpm: number;
  /** Palms on the valve. May be more than the scene draws. */
  palms: number;
  usualMinutes: number;
  /** Runtime that fills a basin to its edge: the top of the dial. */
  fullMinutes: number;
  /** The revealed farm plan, or null before the reveal. */
  planMinutes: number | null;
  hold: boolean;
}

const BASIN_PARS_VERTEX = /* glsl */ `
  attribute vec2 aBasin;
  varying vec2 vBasin;
  varying vec3 vLocal;
  varying vec3 vWorldPos;
`;

const BASIN_VERTEX = /* glsl */ `
  vBasin = aBasin;
  vLocal = position;
  #ifdef USE_INSTANCING
    vWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #else
    vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  #endif
`;

const BASIN_PARS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uFront;
  uniform float uFlowing;
  uniform float uFill;
  uniform float uStanding;
  uniform float uWet;
  uniform float uWetRadius;
  uniform float uUsual;
  uniform vec2 uBubbler;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uOver;
  varying vec2 vBasin;
  varying vec3 vLocal;
  varying vec3 vWorldPos;
`;

/** Soil stays dark where water has been, with a ragged edge. */
const WET_SOIL = /* glsl */ `
  {
    float r = length(vLocal.xz);
    float angle = atan(vLocal.z, vLocal.x);
    float ragged = sin(angle * 5.0 + vBasin.y) * 0.035 + sin(angle * 11.0 + vBasin.y * 2.3) * 0.02;
    float reach = uWetRadius + ragged;
    float damp = (1.0 - smoothstep(reach - 0.14, reach + 0.1, r)) * uWet;
    float floorShade = (1.0 - smoothstep(0.8, 1.0, r)) * 0.2;
    diffuseColor.a *= max(damp * 0.68, floorShade);
  }
`;

/**
 * Standing water: it spreads from the bubbler, rings while the pump runs,
 * mirrors the low sun, and turns the colour of the slab past the usual run.
 */
const WATER = /* glsl */ `
  {
    float r = length(vLocal.xz);
    float angle = atan(vLocal.z, vLocal.x);
    float on = step(vBasin.x, uFront);
    float radius = max(uFill, ${PUDDLE.toFixed(2)} * on);
    float wobble = sin(angle * 4.0 + vBasin.y + uTime * 0.7) * 0.022
      + sin(angle * 9.0 - uTime * 1.1 + vBasin.y * 1.9) * 0.012;
    float edge = radius * (1.0 + wobble);
    float body = 1.0 - smoothstep(edge - 0.05, edge, r);

    float d = length(vLocal.xz - uBubbler);
    float rings = sin(d * 30.0 - uTime * 7.0 + vBasin.y) * exp(-d * 2.6) * uFlowing * on;
    float swell = sin(vLocal.x * 9.0 + uTime * 1.3 + vBasin.y) * sin(vLocal.z * 8.0 - uTime * 1.1) * 0.5;

    float depth = 1.0 - smoothstep(edge - 0.45, edge, r);
    vec3 tint = mix(uShallow, uDeep, depth * 0.7);
    tint = mix(tint, uOver, smoothstep(uUsual - 0.012, uUsual + 0.012, r));
    tint += (rings * 0.3 + swell * 0.05) * uShallow;

    vec3 view = normalize(cameraPosition - vWorldPos);
    vec3 tilt = normalize(vec3(rings * 0.5 + swell * 0.12, 1.0, rings * 0.4 - swell * 0.1));
    float glint = pow(max(dot(reflect(-view, tilt), uSunDir), 0.0), 70.0);
    tint += uSunColor * glint * 1.5;

    float rim = smoothstep(edge - 0.07, edge - 0.012, r);
    tint = mix(tint, vec3(1.0), rim * 0.45);

    diffuseColor.rgb = tint;
    diffuseColor.a = body * uStanding * 0.92;
  }
`;

/** The bell of water falling from a bubbler's cap. */
const BELL = /* glsl */ `
  {
    float h = vLocal.y / ${BELL_HEIGHT_M.toFixed(3)} + 0.5;
    float angle = atan(vLocal.z, vLocal.x);
    float on = step(vBasin.x, uFront) * uFlowing;
    float streak = 0.55 + 0.45 * sin(angle * 9.0 + vBasin.y) * sin(h * 14.0 + uTime * 16.0 + vBasin.y);
    diffuseColor.rgb = mix(uShallow, vec3(1.0), 0.55 * streak);
    diffuseColor.a = on * (0.3 + 0.5 * streak) * smoothstep(0.0, 0.2, h);
  }
`;

/** Water travelling down a pipe: a bright head while the line fills, then steady pulses. */
const PIPE_FLOW = /* glsl */ `
  {
    float behind = 1.0 - smoothstep(uFront - 2.0, uFront, vAlong);
    float pulse = pow(0.5 + 0.5 * sin(vAlong * 1.25 - uTime * 6.5), 5.0);
    float head = exp(-abs(vAlong - uFront) * 0.9) * step(vAlong, uFront + 0.5);
    totalEmissiveRadiance += uShallow * uFlowing * (behind * (0.1 + 1.15 * pulse) + head * 1.7);
  }
`;

type Uniforms = Record<string, { value: unknown }>;

function patchBasin(material: Material, uniforms: Uniforms, name: string, body: string): void {
  // Three caches programs by the patch function's source, which is the same for all three.
  material.customProgramCacheKey = () => `basin-${name}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BASIN_PARS_VERTEX}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${BASIN_VERTEX}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${BASIN_PARS_FRAGMENT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
}

/**
 * The block's plumbing and the water in it: the header and laterals, a
 * bubbler and an earth basin at every palm, and the water itself, which
 * follows the pump run minute by minute.
 */
export function Irrigation({
  layout,
  atmosphere,
  flowLpm,
  palms,
  usualMinutes,
  fullMinutes,
  planMinutes,
  hold,
}: IrrigationProps) {
  const network = useMemo(() => pipeNetwork(layout), [layout]);
  const count = network.outlets.length;
  const floorRadius = network.basinRadius - BASIN_FLOOR_INSET_M;

  const geometry = useMemo(() => {
    const disc = new CircleGeometry(1, 48);
    disc.rotateX(-Math.PI / 2);
    const ring = new RingGeometry(0.972, 1, 72);
    ring.rotateX(-Math.PI / 2);
    const bell = new CylinderGeometry(0.06, 0.24, BELL_HEIGHT_M, 14, 1, true);

    // Each basin's own numbers: how far down the pipe it is, and a phase so no two ripple alike.
    const basins = new Float32Array(count * 2);
    network.outlets.forEach((outlet, i) => {
      basins[i * 2] = outlet.distance;
      basins[i * 2 + 1] = seededRandom((outlet.palm + 1) * 7879)() * Math.PI * 2;
    });
    disc.setAttribute('aBasin', new InstancedBufferAttribute(basins, 2));
    bell.setAttribute('aBasin', new InstancedBufferAttribute(basins, 2));

    return {
      disc,
      ring,
      bell,
      pipes: buildPipesGeometry(network),
      banks: buildBanksGeometry(layout, network.basinRadius),
      bubbler: buildBubblerGeometry(),
    };
  }, [layout, network, count]);

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry],
  );

  const uniforms = useMemo(
    () => ({
      uTime: sceneTime,
      uFront: { value: 0 },
      uFlowing: { value: 0 },
      uFill: { value: 0 },
      uStanding: { value: 0 },
      uWet: { value: RESTING_WET },
      uWetRadius: { value: RESTING_WET_RADIUS },
      uUsual: { value: 1 },
      uBubbler: { value: new Vector2() },
      uSunDir: { value: new Vector3(...atmosphere.sun) },
      uSunColor: { value: new Color(atmosphere.sunLight.color) },
      uShallow: { value: new Color(MINT) },
      uDeep: { value: new Color('#1f9a8f') },
      uOver: { value: new Color('#f0a878') },
    }),
    [atmosphere],
  );

  const material = useMemo(() => {
    const pipe = new MeshStandardMaterial({ color: '#27302f', roughness: 0.55, metalness: 0.1 });
    pipe.customProgramCacheKey = () => 'pipe-flow';
    pipe.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAlong;\nvarying float vAlong;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = aAlong;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nuniform float uFront;\nuniform float uFlowing;\nuniform vec3 uShallow;\nvarying float vAlong;',
        )
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${PIPE_FLOW}`);
    };

    // Drawn over the soil it darkens, so it must never fight it for depth.
    const wet = new MeshBasicMaterial({
      color: '#2a1b10',
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    patchBasin(wet, uniforms, 'wet', WET_SOIL);

    // Exhibit water, in the brief's colours whatever the sun is doing.
    const water = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    patchBasin(water, uniforms, 'water', WATER);

    const bell = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: DoubleSide,
    });
    patchBasin(bell, uniforms, 'bell', BELL);

    return {
      pipe,
      wet,
      water,
      bell,
      bank: new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
      bubbler: new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 }),
      plan: new MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }),
    };
  }, [uniforms]);

  useEffect(
    () => () => {
      for (const item of Object.values(material)) item.dispose();
    },
    [material],
  );

  const wetMesh = useRef<InstancedMesh>(null);
  const waterMesh = useRef<InstancedMesh>(null);
  const bellMesh = useRef<InstancedMesh>(null);
  const bubblerMesh = useRef<InstancedMesh>(null);
  const planMesh = useRef<InstancedMesh>(null);

  const planRadius =
    planMinutes === null ? 0 : floorRadius * WATER_REACH * Math.sqrt(Math.min(1, planMinutes / fullMinutes));

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    network.outlets.forEach((outlet, i) => {
      const palm = layout.palms[outlet.palm];
      if (!palm) return;
      matrix.makeScale(floorRadius, 1, floorRadius).setPosition(palm.x, WET_Y, palm.z);
      wetMesh.current?.setMatrixAt(i, matrix);
      matrix.setPosition(palm.x, WATER_Y, palm.z);
      waterMesh.current?.setMatrixAt(i, matrix);

      matrix.makeTranslation(outlet.x, 0, outlet.z);
      bubblerMesh.current?.setMatrixAt(i, matrix);
      matrix.makeTranslation(outlet.x, BELL_HEIGHT_M / 2, outlet.z);
      bellMesh.current?.setMatrixAt(i, matrix);
    });
    for (const mesh of [wetMesh.current, waterMesh.current, bubblerMesh.current, bellMesh.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }

    // The bubbler stands off-centre in its basin, the same way in every one.
    const first = network.outlets[0];
    const firstPalm = first ? layout.palms[first.palm] : undefined;
    if (first && firstPalm) {
      uniforms.uBubbler.value.set((first.x - firstPalm.x) / floorRadius, (first.z - firstPalm.z) / floorRadius);
    }
  }, [layout, network, floorRadius, uniforms]);

  useLayoutEffect(() => {
    const mesh = planMesh.current;
    if (!mesh) return;
    const matrix = new Matrix4();
    network.outlets.forEach((outlet, i) => {
      const palm = layout.palms[outlet.palm];
      if (!palm) return;
      matrix.makeScale(planRadius, 1, planRadius).setPosition(palm.x, RING_Y, palm.z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [layout, network, planRadius]);

  useEffect(() => {
    material.plan.color.set(hold ? AMBER : MINT);
  }, [material, hold]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const run = runState();
    const pumping = run.phase === 'priming' || run.phase === 'running';
    const u = uniforms;

    const perPalm = (run.minute * flowLpm) / Math.max(1, palms);
    const full = (fullMinutes * flowLpm) / Math.max(1, palms);
    const level = run.phase === 'idle' || full <= 0 ? 0 : WATER_REACH * Math.sqrt(Math.min(1, perPalm / full));

    // Water reaches the bubblers one after another while the line fills.
    u.uFront.value = run.phase === 'priming' ? run.prime * (network.reach + 3) : 1e6;
    u.uFlowing.value = MathUtils.damp(u.uFlowing.value, pumping ? 1 : 0, pumping ? 9 : 3, dt);
    u.uFill.value = MathUtils.damp(u.uFill.value, level, 9, dt);
    // Once the pump stops the water sinks in: slowly after a run, quickly when the run is dropped.
    const soak = pumping ? 10 : run.phase === 'done' ? 0.2 : 0.9;
    u.uStanding.value = MathUtils.damp(u.uStanding.value, pumping ? 1 : 0, soak, dt);
    u.uUsual.value = WATER_REACH * Math.sqrt(Math.min(1, usualMinutes / Math.max(fullMinutes, 1)));

    if (u.uStanding.value > 0.08) {
      u.uWetRadius.value = Math.max(u.uWetRadius.value, Math.max(u.uFill.value, PUDDLE) + 0.05);
      u.uWet.value = MathUtils.damp(u.uWet.value, 1, 2.5, dt);
    } else {
      // The soil dries far more slowly than the water sinks.
      u.uWet.value = MathUtils.damp(u.uWet.value, RESTING_WET, 0.02, dt);
    }
  });

  return (
    // Keyed by size: instanced meshes are allocated for a fixed number of basins.
    <group key={count}>
      <mesh geometry={geometry.banks} material={material.bank} castShadow receiveShadow />
      <mesh geometry={geometry.pipes} material={material.pipe} castShadow receiveShadow />
      <instancedMesh ref={bubblerMesh} args={[geometry.bubbler, material.bubbler, count]} castShadow />
      <instancedMesh ref={wetMesh} args={[geometry.disc, material.wet, count]} renderOrder={1} />
      <instancedMesh ref={waterMesh} args={[geometry.disc, material.water, count]} renderOrder={2} />
      {planMinutes !== null && (
        <instancedMesh ref={planMesh} args={[geometry.ring, material.plan, count]} renderOrder={3} />
      )}
      <instancedMesh ref={bellMesh} args={[geometry.bell, material.bell, count]} renderOrder={4} />
    </group>
  );
}
