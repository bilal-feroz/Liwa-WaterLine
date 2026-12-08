import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  Float32BufferAttribute,
  MathUtils,
  type Group,
  type LineSegments,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import type { Waterline } from '../model/volume';
import { Anchor } from './Anchor';
import type { Vec3 } from './layout';

/** Clear air between the water and the lifted slab, metres. */
const SLAB_GAP_M = 0.34;
/** Water sits a hair inside the glass so the faces do not fight. */
const INSET = 0.985;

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

export interface TankProps {
  position: Vec3;
  waterline: Waterline;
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
 * The glass outline holds the usual run. Water fills to the lower of the two
 * schedules. The difference between them is the slab, which lifts clear of
 * the water when the dial is released.
 */
export function Tank({
  position,
  waterline: w,
  dragging,
  planHeightM,
  hold,
  guessHeightsM,
  onInspect,
}: TankProps) {
  const glass = useRef<Group>(null);
  const water = useRef<Mesh>(null);
  const surface = useRef<Mesh>(null);
  const slab = useRef<Group>(null);
  const slabMaterial = useRef<MeshBasicMaterial>(null);
  const guides = useRef<LineSegments>(null);
  const slabLabel = useRef<Group>(null);
  const waterLabel = useRef<Group>(null);

  // Animated values. Water starts empty so the tank fills when the scene opens.
  const live = useRef({ base: 0, slab: 0, gap: 0, usual: w.usualHeightM, opacity: 0 });

  const geometry = useMemo(() => {
    const box = new BoxGeometry(1, 1, 1);
    return {
      box,
      water: facetedBox('#2a9d92', '#17807a', '#6bdccb'),
      slab: facetedBox('#eea273', '#c07a58', '#ffd2a6'),
      edges: new EdgesGeometry(box),
      loop: squareLoop(1),
      planLoop: squareLoop(1.18),
      guessLoop: squareLoop(1.09),
      posts: cornerPosts(1),
    };
  }, []);

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry],
  );

  useEffect(() => {
    guides.current?.computeLineDistances();
  }, [geometry]);

  // The reduction is paused: the slab settles back and fades to an outline.
  const paused = hold && planHeightM !== null && w.direction === 'less';
  const lifted = !dragging && !paused && w.slabHeightM > 0;

  useFrame((_, delta) => {
    const v = live.current;
    v.base = MathUtils.damp(v.base, w.baseHeightM, 7, delta);
    v.slab = MathUtils.damp(v.slab, w.slabHeightM, 9, delta);
    v.usual = MathUtils.damp(v.usual, w.usualHeightM, 7, delta);
    v.gap = MathUtils.damp(v.gap, lifted ? SLAB_GAP_M : 0, 5, delta);
    v.opacity = MathUtils.damp(v.opacity, dragging ? 0.4 : paused ? 0.22 : 0.96, 8, delta);

    if (glass.current) glass.current.scale.y = Math.max(v.usual, 0.001);

    if (water.current) {
      water.current.scale.y = Math.max(v.base, 0.001);
      water.current.position.y = v.base / 2;
      water.current.visible = v.base > 0.002;
    }
    if (surface.current) {
      surface.current.position.y = v.base + 0.002;
      surface.current.visible = v.base > 0.002;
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

    if (slabLabel.current) slabLabel.current.position.y = slabBottom + v.slab / 2;
    if (waterLabel.current) waterLabel.current.position.y = v.base * 0.45;
  });

  const inspect = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onInspect();
  };

  const setCursor = (cursor: string) => () => {
    document.body.style.cursor = cursor;
  };
  useEffect(() => setCursor(''), []);

  // Volume marks every 1,000 L up to the usual run.
  const marks = Array.from({ length: Math.max(0, Math.ceil(w.usualHeightM) - 1) }, (_, i) => i + 1);

  return (
    <group position={position}>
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

      {/* Water: what both schedules pump */}
      <mesh ref={water} geometry={geometry.water} scale={[INSET, 0.001, INSET]}>
        <meshBasicMaterial vertexColors transparent opacity={0.92} toneMapped={false} />
      </mesh>
      <mesh ref={surface} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[INSET, INSET]} />
        <meshBasicMaterial color="#6bdccb" toneMapped={false} />
      </mesh>

      {/* Dotted guides between the water and the lifted slab */}
      <lineSegments ref={guides} geometry={geometry.posts}>
        <lineDashedMaterial color="#f7f2e7" dashSize={0.11} gapSize={0.11} transparent opacity={0.7} />
      </lineSegments>

      {/* The slab: the difference between the two schedules */}
      <group
        ref={slab}
        onClick={inspect}
        onPointerOver={setCursor('pointer')}
        onPointerOut={setCursor('')}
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
          <lineLoop geometry={geometry.planLoop}>
            <lineBasicMaterial color={hold ? AMBER : MINT} />
          </lineLoop>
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
