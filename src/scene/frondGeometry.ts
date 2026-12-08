import { BufferGeometry, Float32BufferAttribute } from 'three';

/**
 * One palm frond as a folded, arching strip, one unit long along +X.
 * It rises out of the crown, droops toward the tip and tapers at both ends.
 * Instances scale it to the crown radius.
 */
export function createFrondGeometry(segments = 8): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const y = 0.2 * Math.sin(Math.PI * t) - 0.5 * t * t;
    const halfWidth = 0.105 * Math.sin(Math.PI * (0.05 + 0.95 * t)) ** 0.75;
    const fold = halfWidth * 0.45;
    // left edge, midrib, right edge
    positions.push(t, y - fold, -halfWidth, t, y, 0, t, y - fold, halfWidth);
  }

  for (let i = 0; i < segments; i += 1) {
    const a = i * 3;
    const b = a + 3;
    indices.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
