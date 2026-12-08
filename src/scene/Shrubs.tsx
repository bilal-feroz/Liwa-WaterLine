import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, ConeGeometry, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type InstancedMesh } from 'three';
import { assemble, type Part } from './assemble';
import type { FarmLayout } from './layout';
import { fbm } from './noise';
import { between, seededRandom } from './random';
import { groundHeight, padDistance } from './terrainGeometry';

/** Tufts drawn. Each is a handful of triangles, so the dunes can afford plenty. */
const TUFTS = 320;
const NEAR_M = 5;
const FAR_M = 190;

const TONES = ['#8d8a55', '#a39a62', '#77794a', '#b3a56c', '#6c7446'] as const;

/** One tuft of dune grass: stiff blades splayed from a single root. */
function tuftGeometry() {
  const random = seededRandom(90210);
  const blades: Part[] = [];
  for (let i = 0; i < 16; i += 1) {
    const turn = (i / 16) * Math.PI * 2 * 2.6 + between(random, -0.3, 0.3);
    const lean = between(random, 0.1, 0.95);
    const tall = between(random, 0.4, 0.9);
    blades.push({
      geometry: new ConeGeometry(0.05, tall, 4),
      color: '#ffffff',
      position: [Math.sin(turn) * lean * tall * 0.45, Math.cos(lean) * tall * 0.5, Math.cos(turn) * lean * tall * 0.45],
      rotation: [Math.cos(turn) * lean, 0, -Math.sin(turn) * lean],
    });
  }
  return assemble(blades);
}

/**
 * Dune grass, scattered where the sand lies low and still. Without it the
 * desert has no scale: one tuft tells the eye how far away a dune is.
 */
export function Shrubs({ layout }: { layout: FarmLayout }) {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(tuftGeometry, []);
  const material = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 1 }), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useLayoutEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const random = seededRandom(4242);
    const { pad } = layout;
    const centreX = (pad.minX + pad.maxX) / 2;
    const centreZ = (pad.minZ + pad.maxZ) / 2;
    const span = Math.max(pad.maxX - pad.minX, pad.maxZ - pad.minZ) / 2 + FAR_M;

    const matrix = new Matrix4();
    const at = new Vector3();
    const turn = new Quaternion();
    const size = new Vector3();
    const up = new Vector3(0, 1, 0);
    const tint = new Color();

    let placed = 0;
    // Bounded, so an unlucky seed can never spin forever.
    for (let tries = 0; tries < TUFTS * 40 && placed < TUFTS; tries += 1) {
      const x = centreX + between(random, -span, span);
      const z = centreZ + between(random, -span, span);
      const away = padDistance(x, z, layout);
      if (away < NEAR_M || away > FAR_M) continue;
      // Grass gathers in patches, and thins out with distance from the farm's water.
      const patch = fbm(x * 0.035 + 40, z * 0.035 - 12);
      if (patch < 0.5 + 0.2 * (away / FAR_M) || random() > 0.75) continue;

      const scale = between(random, 0.7, 1.7);
      at.set(x, groundHeight(x, z, layout) - 0.03, z);
      turn.setFromAxisAngle(up, random() * Math.PI * 2);
      matrix.compose(at, turn, size.set(scale, scale * between(random, 0.75, 1.2), scale));
      target.setMatrixAt(placed, matrix);
      tint.set(TONES[Math.floor(random() * TONES.length)] ?? TONES[0]).offsetHSL(0, 0, between(random, -0.05, 0.05));
      target.setColorAt(placed, tint);
      placed += 1;
    }

    target.count = placed;
    target.instanceMatrix.needsUpdate = true;
    if (target.instanceColor) target.instanceColor.needsUpdate = true;
    target.computeBoundingSphere();
  }, [layout]);

  // No shadows: at this sun angle a blade of grass would throw one ten times its height.
  return <instancedMesh ref={mesh} args={[geometry, material, TUFTS]} receiveShadow />;
}
