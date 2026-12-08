import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector2,
  type Group,
  type LineSegments,
  type Material,
  type Mesh,
} from 'three';
import { columnHeightM, runLitres, type Waterline } from '../model/volume';
import { runState } from '../state/runClock';
import { Anchor } from './Anchor';
import { ALONG_Z, assemble, ball, box, tube } from './assemble';
import { sceneTime } from './clock';
import { CLICK_SLOP_PX, useHoverCursor } from './cursor';
import type { Vec3 } from './layout';
import { TANK_FEED } from './network';

/** Clear air between the water and the lifted slab, metres. */
const SLAB_GAP_M = 0.34;
/** Water sits a hair inside the glass so the faces do not fight. */
const INSET = 0.985;
/** Where the standpipe's spout hangs over the tank, metres in front of the pipe. */
const SPOUT_REACH_M = 0.59;
const SPOUT_DROP_M = 0.22;

const MINT = '#74e5cf';
const AMBER = '#f4a56f';

/**
 * A unit box with one flat colour per face: front, side and top. The water and
 * the slab are exhibit graphics, drawn unlit in the brief's colours so they
 * read the same whatever the sun is doing to the farm behind them.
 */
function facetedBox(front: string, side: string, top: string): BoxGeometry {
  const geometry = new BoxGeometry(1, 1, 1);
  // BoxGeometry faces come in the order +x, -x, +y, -y, +z, -z, four vertices each.
  const faces = [side, side, top, side, front, front];
  const colors: number[] = [];
  const color = new Color();
  for (const face of faces) {
    color.set(face);
    for (let vertex = 0; vertex < 4; vertex += 1) colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** A horizontal square outline around the tank, centred on the origin. */
function squareLoop(side: number): BufferGeometry {
  const h = side / 2;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-h, 0, -h, h, 0, -h, h, 0, h, -h, 0, h], 3),
  );
  return geometry;
}

/** Four vertical unit lines at the tank's corners, for the dotted guides. */
function cornerPosts(side: number): BufferGeometry {
  const h = (side * INSET) / 2;
  const points: number[] = [];
  for (const [x, z] of [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ] as const) {
    points.push(x, 0, z, x, 1, z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  return geometry;
}

/** The pipe that fills the tank: up from the header, over the rim, and down. */
function standpipe(spoutHeightM: number): BufferGeometry {
  const steel = '#5b686c';
  const { x, z } = TANK_FEED;
  const over = z + SPOUT_REACH_M;
  return assemble([
    box([1.26, 0.04, 1.26], '#b6ab95', [0, 0.02, 0]),
    tube(0.05, spoutHeightM, steel, [x, spoutHeightM / 2, z]),
    ball(0.062, steel, [x, spoutHeightM, z]),
    tube(0.05, SPOUT_REACH_M, steel, [x, spoutHeightM, (z + over) / 2], ALONG_Z),
    ball(0.062, steel, [x, spoutHeightM, over]),
    tube([0.05, 0.06], SPOUT_DROP_M, steel, [x, spoutHeightM - SPOUT_DROP_M / 2, over]),
    // A stopcock at hand height
    tube(0.07, 0.12, '#2a8a80', [x, 1.15, z]),
    box([0.26, 0.03, 0.04], '#c2412d', [x, 1.24, z]),
  ]);
}

const WATER_PARS = /* glsl */ `
  uniform float uTime;
  uniform float uLevel;
  uniform float uBubbles;
  uniform vec2 uPour;
  uniform float uPouring;
  uniform float uFall;
  varying vec3 vLocal;
  varying vec3 vFace;
`;

/** Light wandering through the column, bubbles while the pump runs, and a bright line at the top. */
const WATER_BODY = /* glsl */ `
  {
    float wall = step(abs(vFace.y), 0.5);
    float y = (vLocal.y + 0.5) * uLevel;
    float across = abs(vFace.z) > 0.5 ? vLocal.x : vLocal.z;

    float shimmer = sin(y * 9.0 + sin(across * 7.0 + uTime * 0.9) * 1.6 - uTime * 1.3);
    diffuseColor.rgb *= 1.0 + 0.07 * shimmer * wall;
    diffuseColor.rgb *= mix(0.82, 1.04, clamp(y / max(uLevel, 0.001), 0.0, 1.0));

    // Bubbles: a few to a column, each its own size, wandering as they rise.
    vec2 cell = vec2(across * 7.0, (y - uTime * 1.15) * 3.5);
    vec2 id = floor(cell);
    float seed = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
    float size = 0.05 + 0.11 * fract(seed * 13.7);
    vec2 drift = vec2(sin(uTime * 2.3 + seed * 40.0) * 0.16, 0.0);
    vec2 offset = (fract(cell) - 0.5 + (vec2(fract(seed * 5.1), fract(seed * 7.3)) - 0.5) * 0.6 + drift) * vec2(1.0, 2.0);
    float bubble = (1.0 - smoothstep(size * 0.6, size, length(offset))) * step(0.72, seed);
    diffuseColor.rgb += bubble * uBubbles * 0.38 * wall;

    diffuseColor.rgb += (1.0 - smoothstep(0.0, 0.04, uLevel - y)) * 0.3 * wall;
  }
`;

/** The surface: a slow swell always, and rings where the stream lands. */
const WATER_SURFACE = /* glsl */ `
  {
    float d = length(vLocal.xy - uPour);
    float rings = sin(d * 44.0 - uTime * 10.0) * exp(-d * 3.2) * uPouring;
    float swell = sin(vLocal.x * 11.0 + uTime * 1.4) * sin(vLocal.y * 9.0 - uTime * 1.1);
    diffuseColor.rgb *= 1.0 + rings * 0.3 + swell * 0.05;
    diffuseColor.rgb += (1.0 - smoothstep(0.0, 0.11, d)) * uPouring * 0.5;
  }
`;

/** Falling water: streaks sliding down a column. */
const STREAM = /* glsl */ `
  {
    float angle = atan(vLocal.z, vLocal.x);
    float streak = 0.62 + 0.38 * sin(vLocal.y * uFall * 20.0 + uTime * 24.0 + angle * 3.0);
    diffuseColor.a *= streak * uPouring;
  }
`;

type Uniforms = Record<string, { value: unknown }>;

function patchWater(material: Material, uniforms: Uniforms, name: string, body: string): void {
  material.customProgramCacheKey = () => `tank-${name}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;\nvarying vec3 vFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;\nvFace = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WATER_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${body}`);
  };
}

export interface TankProps {
  position: Vec3;
  waterline: Waterline;
  /** Flow at the pump, L/min: how fast the tank fills while a run plays. */
  flowLpm: number;
  /** Height of the spout, above the tallest column the dial can ask for. */
  spoutHeightM: number;
  /** True while the dial is held: the difference forms but has not lifted. */
  dragging: boolean;
  /** Height of the revealed farm plan line, or null before the reveal. */
  planHeightM: number | null;
  /** True when the reviewed plan holds the reduction. */
  hold: boolean;
  /** Heights of the runtimes the room locked in. */
  guessHeightsM: readonly number[];
  onInspect(): void;
}

/**
 * The exhibit's centrepiece: a glass tank on a fixed 1 m² footprint.
 *
 * The glass outline holds the usual run. At rest, water fills to the lower of
 * the two schedules and the difference between them is the slab, which lifts
 * clear when the dial is released. While a run plays, the tank instead fills
 * from the standpipe at the pump's own rate, and anything past the usual run
 * arrives in the colour of the slab.
 */
export function Tank({
  position,
  waterline: w,
  flowLpm,
  spoutHeightM,
  dragging,
  planHeightM,
  hold,
  guessHeightsM,
  onInspect,
}: TankProps) {
  const glass = useRef<Group>(null);
  const water = useRef<Mesh>(null);
  const surface = useRef<Mesh>(null);
  const stream = useRef<Mesh>(null);
  const slab = useRef<Group>(null);
  const slabMaterial = useRef<MeshBasicMaterial>(null);
  const guides = useRef<LineSegments>(null);
  const slabLabel = useRef<Group>(null);
  const waterLabel = useRef<Group>(null);
  const plan = useRef<Group>(null);

  // Animated values. Water starts empty so the tank fills when the scene opens.
  const live = useRef({ base: 0, slab: 0, gap: 0, usual: w.usualHeightM, opacity: 0, pour: 0, flash: 0, below: true });

  const geometry = useMemo(() => {
    const unit = new BoxGeometry(1, 1, 1);
    // Hung from its top, so it can be stretched down to the water.
    const fall = new CylinderGeometry(0.034, 0.05, 1, 10, 1, true);
    fall.translate(0, -0.5, 0);
    return {
      box: unit,
      water: facetedBox('#2a9d92', '#17807a', '#6bdccb'),
      slab: facetedBox('#eea273', '#c07a58', '#ffd2a6'),
      edges: new EdgesGeometry(unit),
      loop: squareLoop(1),
      planLoop: squareLoop(1.18),
      guessLoop: squareLoop(1.09),
      posts: cornerPosts(1),
      fall,
    };
  }, []);
  const pipe = useMemo(() => standpipe(spoutHeightM), [spoutHeightM]);

  const uniforms = useMemo(
    () => ({
      uTime: sceneTime,
      uLevel: { value: 0 },
      uBubbles: { value: 0 },
      // In the surface plane's own axes: x across the tank, y toward the back.
      uPour: { value: new Vector2(TANK_FEED.x, -(TANK_FEED.z + SPOUT_REACH_M)) },
      uPouring: { value: 0 },
      // Length of the falling stream, metres, so its streaks keep their size as it shortens.
      uFall: { value: 1 },
    }),
    [],
  );

  const material = useMemo(() => {
    const body = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.93, toneMapped: false });
    patchWater(body, uniforms, 'body', WATER_BODY);
    const top = new MeshBasicMaterial({ color: '#6bdccb', toneMapped: false });
    patchWater(top, uniforms, 'surface', WATER_SURFACE);
    const fall = new MeshBasicMaterial({
      color: '#c9f6ee',
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
      depthWrite: false,
      side: DoubleSide,
    });
    patchWater(fall, uniforms, 'stream', STREAM);
    return {
      body,
      top,
      fall,
      steel: new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 }),
    };
  }, [uniforms]);

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry],
  );
  useEffect(() => () => pipe.dispose(), [pipe]);
  useEffect(
    () => () => {
      for (const item of Object.values(material)) item.dispose();
    },
    [material],
  );

  useEffect(() => {
    guides.current?.computeLineDistances();
  }, [geometry]);

  // The reduction is paused: the slab settles back and fades to an outline.
  const paused = hold && planHeightM !== null && w.direction === 'less';
  const lifted = !dragging && !paused && w.slabHeightM > 0;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const v = live.current;
    const run = runState();
    const playing = run.phase === 'priming' || run.phase === 'running';
    const pumped = columnHeightM(runLitres(run.minute, flowLpm));

    // While a run plays the tank shows what has been pumped so far, not the comparison.
    const baseTarget = playing ? Math.min(pumped, w.usualHeightM) : w.baseHeightM;
    const slabTarget = playing ? Math.max(0, pumped - w.usualHeightM) : w.slabHeightM;
    const gapTarget = !playing && lifted ? SLAB_GAP_M : 0;
    const opacityTarget = playing ? 0.96 : dragging ? 0.4 : paused ? 0.22 : 0.96;

    v.base = MathUtils.damp(v.base, baseTarget, playing ? 14 : 7, dt);
    v.slab = MathUtils.damp(v.slab, slabTarget, playing ? 14 : 9, dt);
    v.usual = MathUtils.damp(v.usual, w.usualHeightM, 7, dt);
    v.gap = MathUtils.damp(v.gap, gapTarget, 5, dt);
    v.opacity = MathUtils.damp(v.opacity, opacityTarget, 8, dt);
    v.pour = MathUtils.damp(v.pour, run.phase === 'running' ? 1 : 0, 7, dt);

    const top = v.base + (playing ? v.slab : 0);
    uniforms.uLevel.value = Math.max(v.base, 0.001);
    uniforms.uBubbles.value = v.pour;
    uniforms.uPouring.value = v.pour;

    if (glass.current) glass.current.scale.y = Math.max(v.usual, 0.001);

    if (water.current) {
      water.current.scale.y = Math.max(v.base, 0.001);
      water.current.position.y = v.base / 2;
      water.current.visible = v.base > 0.002;
    }
    if (surface.current) {
      surface.current.position.y = v.base + 0.002;
      // Under the slab there is no open surface to see.
      surface.current.visible = v.base > 0.002 && !(playing && v.slab > 0.004);
    }
    if (stream.current) {
      const mouth = spoutHeightM - SPOUT_DROP_M;
      stream.current.visible = v.pour > 0.02;
      const fall = Math.max(mouth - top, 0.05);
      stream.current.scale.y = fall;
      uniforms.uFall.value = fall;
    }

    const slabBottom = v.base + v.gap;
    if (slab.current) {
      slab.current.visible = v.slab > 0.004;
      slab.current.scale.y = Math.max(v.slab, 0.001);
      slab.current.position.y = slabBottom + v.slab / 2;
    }
    if (slabMaterial.current) slabMaterial.current.opacity = v.opacity;

    if (guides.current) {
      guides.current.visible = v.gap > 0.02 && v.slab > 0.004;
      guides.current.position.y = v.base;
      guides.current.scale.y = Math.max(v.gap, 0.001);
    }

    // The plan line jumps as the water passes it.
    if (planHeightM !== null) {
      const below = top < planHeightM - 0.005;
      if (playing && v.below && !below) v.flash = 1;
      v.below = below;
    }
    v.flash = MathUtils.damp(v.flash, 0, 3.2, dt);
    if (plan.current) plan.current.scale.setScalar(1 + 0.16 * v.flash);

    if (slabLabel.current) slabLabel.current.position.y = slabBottom + v.slab / 2;
    if (waterLabel.current) waterLabel.current.position.y = v.base * 0.45;
  });

  const hover = useHoverCursor();
  const inspect = (event: ThreeEvent<MouseEvent>) => {
    // Letting go over the slab after turning the view is not a press.
    if (event.delta > CLICK_SLOP_PX) return;
    event.stopPropagation();
    onInspect();
  };

  // Volume marks every 1,000 L up to the usual run.
  const marks = Array.from({ length: Math.max(0, Math.ceil(w.usualHeightM) - 1) }, (_, i) => i + 1);

  return (
    <group position={position}>
      <mesh geometry={pipe} material={material.steel} castShadow receiveShadow />

      {/* Glass outline of the usual run */}
      <group ref={glass}>
        <mesh position={[0, 0.5, 0]} geometry={geometry.box}>
          <meshBasicMaterial color={MINT} transparent opacity={0.05} depthWrite={false} side={DoubleSide} />
        </mesh>
        <lineSegments position={[0, 0.5, 0]} geometry={geometry.edges}>
          <lineBasicMaterial color={MINT} transparent opacity={0.75} />
        </lineSegments>
      </group>

      {marks.map((metre) => (
        <lineLoop key={metre} position={[0, metre, 0]} geometry={geometry.loop}>
          <lineBasicMaterial color={MINT} transparent opacity={0.4} />
        </lineLoop>
      ))}

      {/* Water: what both schedules pump, or what this run has pumped so far */}
      <mesh ref={water} geometry={geometry.water} material={material.body} scale={[INSET, 0.001, INSET]} />
      <mesh ref={surface} rotation={[-Math.PI / 2, 0, 0]} material={material.top}>
        <planeGeometry args={[INSET, INSET]} />
      </mesh>
      <mesh
        ref={stream}
        geometry={geometry.fall}
        material={material.fall}
        position={[TANK_FEED.x, spoutHeightM - SPOUT_DROP_M, TANK_FEED.z + SPOUT_REACH_M]}
        visible={false}
      />

      {/* Dotted guides between the water and the lifted slab */}
      <lineSegments ref={guides} geometry={geometry.posts}>
        <lineDashedMaterial color="#f7f2e7" dashSize={0.11} gapSize={0.11} transparent opacity={0.7} />
      </lineSegments>

      {/* The slab: the difference between the two schedules */}
      <group
        ref={slab}
        onClick={inspect}
        {...hover}
      >
        <mesh geometry={geometry.slab} scale={[INSET, 1, INSET]} castShadow>
          <meshBasicMaterial ref={slabMaterial} vertexColors transparent opacity={0} toneMapped={false} />
        </mesh>
        <lineSegments geometry={geometry.edges} scale={[INSET, 1, INSET]}>
          <lineBasicMaterial color="#ffe1c4" toneMapped={false} />
        </lineSegments>
      </group>

      {/* The room's guesses */}
      {guessHeightsM.map((height) => (
        <lineLoop key={height} position={[0, height, 0]} geometry={geometry.guessLoop}>
          <lineBasicMaterial color="#f7f2e7" transparent opacity={0.45} />
        </lineLoop>
      ))}

      {/* The farm plan */}
      {planHeightM !== null && (
        <group position={[0, planHeightM, 0]}>
          <group ref={plan}>
            <lineLoop geometry={geometry.planLoop}>
              <lineBasicMaterial color={hold ? AMBER : MINT} />
            </lineLoop>
          </group>
          <Anchor id="plan" position={[-0.59, 0, 0.59]} />
        </group>
      )}

      <group ref={slabLabel} position={[0.5, 0, 0.5]}>
        <Anchor id="slab" />
      </group>
      <group ref={waterLabel} position={[0.5, 0, 0.5]}>
        <Anchor id="water" />
      </group>
    </group>
  );
}
