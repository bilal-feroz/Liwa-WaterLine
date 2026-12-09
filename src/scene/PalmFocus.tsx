import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CylinderGeometry,
  DoubleSide,
  Matrix4,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  type InstancedMesh,
  type Mesh,
} from 'three';
import { focusedPalm, focusPalm, useFocusedPalm } from '../state/palmFocus';
import { Anchor } from './Anchor';
import { sceneTime } from './clock';
import { CLICK_SLOP_PX, useHoverCursor } from './cursor';
import { BANK_HEIGHT_M } from './irrigationGeometry';
import type { FarmLayout } from './layout';
import { pipeNetwork } from './network';
import { palmSpec, trunkPoint } from './palmGeometry';

/** How far above the crown the note is pinned, metres. */
const NOTE_LIFT_M = 1.5;
/** The stem that joins the note to its palm, pixels. Matches the note's style. */
const NOTE_STEM_PX = 14;
/** The ring rides the crest of the basin's bank, where nothing hides it. */
const RING_Y = BANK_HEIGHT_M + 0.05;

/**
 * Lets a palm be picked out. Each palm has an unseen stand-in the pointer can
 * find: a post for the trunk and a low dome for the crown. The one in focus
 * gets a ring round its basin and carries the note that says what it is given.
 */
export function PalmFocus({ layout }: { layout: FarmLayout }) {
  const focus = useFocusedPalm();
  const hover = useHoverCursor();
  const count = layout.palms.length;
  const perRow = layout.columns.length;

  const palms = useMemo(
    () => layout.palms.map((site) => palmSpec(site, layout.crownRadius, 'light')),
    [layout],
  );
  const basinRadius = useMemo(() => pipeNetwork(layout).basinRadius, [layout]);

  const geometry = useMemo(() => {
    const post = new CylinderGeometry(0.55, 0.55, 1, 8);
    post.translate(0, 0.5, 0);
    return {
      post,
      dome: new SphereGeometry(1, 12, 8),
      ring: new RingGeometry(0.97, 1.1, 56).rotateX(-Math.PI / 2),
    };
  }, []);
  const material = useMemo(
    () => ({
      unseen: new MeshBasicMaterial(),
      ring: new MeshBasicMaterial({
        color: '#74e5cf',
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
      }),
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

  const posts = useRef<InstancedMesh>(null);
  const domes = useRef<InstancedMesh>(null);
  const ring = useRef<Mesh>(null);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const reach = layout.crownRadius * 0.82;
    palms.forEach((palm, index) => {
      const [cx, cy, cz] = trunkPoint(palm, 1);
      matrix.makeScale(1, palm.height, 1).setPosition(palm.x, 0, palm.z);
      posts.current?.setMatrixAt(index, matrix);
      matrix.makeScale(reach, reach * 0.5, reach).setPosition(cx, cy + reach * 0.18, cz);
      domes.current?.setMatrixAt(index, matrix);
    });
    for (const mesh of [posts.current, domes.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [palms, layout.crownRadius]);

  // A block that is redrawn has different palms: let go of the old one.
  useEffect(() => () => focusPalm(null), [layout]);

  useFrame(() => {
    if (!ring.current) return;
    const beat = 0.5 + 0.5 * Math.sin(sceneTime.value * 3.2);
    ring.current.scale.setScalar(basinRadius * (1 + 0.035 * beat));
    material.ring.opacity = 0.65 + 0.35 * beat;
  });

  const pick = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    // The nearest palm wins: the ones behind it stay out of it.
    event.stopPropagation();
    const index = event.instanceId;
    if (index === undefined) return;
    focusPalm({ index, row: Math.floor(index / perRow) + 1, place: (index % perRow) + 1 });
  };
  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      hover.onPointerOver();
      pick(event);
    },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => {
      hover.onPointerOut();
      if (focusedPalm()?.index === event.instanceId) focusPalm(null);
    },
    // A tap, for screens with no pointer to hover with.
    onClick: (event: ThreeEvent<MouseEvent>) => {
      if (event.delta <= CLICK_SLOP_PX) pick(event);
    },
  };

  const palm = focus && focus.index < count ? palms[focus.index] : undefined;
  const crown = palm ? trunkPoint(palm, 1) : null;

  return (
    // Keyed by size: instanced meshes are allocated for a fixed number of palms.
    <group key={count}>
      <instancedMesh ref={posts} args={[geometry.post, material.unseen, count]} visible={false} {...handlers} />
      <instancedMesh ref={domes} args={[geometry.dome, material.unseen, count]} visible={false} {...handlers} />

      {palm && crown && (
        <>
          <mesh
            ref={ring}
            geometry={geometry.ring}
            material={material.ring}
            position={[palm.x, RING_Y, palm.z]}
            renderOrder={5}
          />
          <Anchor id="palm" position={[crown[0], crown[1] + NOTE_LIFT_M, crown[2]]} fitAbove={NOTE_STEM_PX} />
        </>
      )}
    </group>
  );
}
