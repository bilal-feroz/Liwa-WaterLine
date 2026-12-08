import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
} from 'three';
import { createFrondGeometry } from './frondGeometry';
import type { FarmLayout } from './layout';
import { between, seededRandom } from './random';

const FRONDS_PER_PALM = 28;
const CLUSTERS_PER_PALM = 4;

/** Three tiers of fronds: upright in the centre, drooping at the skirt. */
const TIERS = [
  { count: 8, pitch: [0.8, 1.15], length: 0.78 },
  { count: 11, pitch: [0.25, 0.55], length: 1.0 },
  { count: 9, pitch: [-0.4, -0.05], length: 0.94 },
] as const;

const UP = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/**
 * Every palm in the block, drawn as four instanced meshes: trunks, fronds,
 * date clusters and the irrigation basins at their feet.
 */
export function Palms({ layout }: { layout: FarmLayout }) {
  const trunks = useRef<InstancedMesh>(null);
  const fronds = useRef<InstancedMesh>(null);
  const clusters = useRef<InstancedMesh>(null);
  const basins = useRef<InstancedMesh>(null);

  const geometry = useMemo(() => {
    const trunk = new CylinderGeometry(0.2, 0.34, 1, 7);
    trunk.translate(0, 0.5, 0);
    const basin = new CircleGeometry(1, 24);
    basin.rotateX(-Math.PI / 2);
    return {
      trunk,
      frond: createFrondGeometry(),
      cluster: new SphereGeometry(0.17, 6, 5),
      basin,
    };
  }, []);

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry],
  );

  const count = layout.palms.length;

  useLayoutEffect(() => {
    const trunkMesh = trunks.current;
    const frondMesh = fronds.current;
    const clusterMesh = clusters.current;
    const basinMesh = basins.current;
    if (!trunkMesh || !frondMesh || !clusterMesh || !basinMesh) return;

    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const yaw = new Quaternion();
    const pitch = new Quaternion();
    const identity = new Quaternion();
    const color = new Color();

    // The frond's own curve reaches about 0.9 of its length horizontally.
    const frondLength = layout.crownRadius * 1.12;

    layout.palms.forEach((palm, p) => {
      const random = seededRandom(palm.seed * 7919);
      const height = between(random, 4.4, 5.8);
      const girth = between(random, 0.9, 1.15);

      matrix.compose(position.set(palm.x, 0, palm.z), identity, scale.set(girth, height, girth));
      trunkMesh.setMatrixAt(p, matrix);
      trunkMesh.setColorAt(p, color.set('#7b5a3c').offsetHSL(0, 0, between(random, -0.04, 0.04)));

      matrix.compose(
        position.set(palm.x, 0.03, palm.z),
        identity,
        scale.setScalar(between(random, 1.45, 1.75)),
      );
      basinMesh.setMatrixAt(p, matrix);

      let f = 0;
      for (const tier of TIERS) {
        const offset = random() * Math.PI * 2;
        for (let i = 0; i < tier.count; i += 1) {
          const angle = offset + (i / tier.count) * Math.PI * 2 + between(random, -0.2, 0.2);
          yaw.setFromAxisAngle(UP, angle);
          pitch.setFromAxisAngle(Z_AXIS, between(random, tier.pitch[0], tier.pitch[1]));
          rotation.copy(yaw).multiply(pitch);
          const length = frondLength * tier.length * between(random, 0.9, 1.08);
          matrix.compose(
            position.set(palm.x, height - 0.1, palm.z),
            rotation,
            scale.set(length, length, length),
          );
          const index = p * FRONDS_PER_PALM + f;
          frondMesh.setMatrixAt(index, matrix);
          frondMesh.setColorAt(
            index,
            color.set('#6f9f48').offsetHSL(between(random, -0.02, 0.03), 0, between(random, -0.07, 0.06)),
          );
          f += 1;
        }
      }

      for (let c = 0; c < CLUSTERS_PER_PALM; c += 1) {
        const angle = random() * Math.PI * 2;
        matrix.compose(
          position.set(
            palm.x + Math.cos(angle) * 0.42,
            height - between(random, 0.75, 1.05),
            palm.z + Math.sin(angle) * 0.42,
          ),
          identity,
          scale.set(1, 1.7, 1),
        );
        clusterMesh.setMatrixAt(p * CLUSTERS_PER_PALM + c, matrix);
      }
    });

    for (const mesh of [trunkMesh, frondMesh, clusterMesh, basinMesh]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [layout]);

  return (
    // Keyed by count: instanced meshes are allocated for a fixed number of palms.
    <group key={count}>
      <instancedMesh ref={trunks} args={[geometry.trunk, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial roughness={1} flatShading />
      </instancedMesh>
      <instancedMesh
        ref={fronds}
        args={[geometry.frond, undefined, count * FRONDS_PER_PALM]}
        castShadow
      >
        <meshStandardMaterial roughness={0.9} side={DoubleSide} flatShading />
      </instancedMesh>
      <instancedMesh
        ref={clusters}
        args={[geometry.cluster, undefined, count * CLUSTERS_PER_PALM]}
        castShadow
      >
        <meshStandardMaterial color="#c8772a" roughness={0.8} flatShading />
      </instancedMesh>
      <instancedMesh ref={basins} args={[geometry.basin, undefined, count]} receiveShadow>
        <meshStandardMaterial color="#95643c" roughness={1} />
      </instancedMesh>
    </group>
  );
}
