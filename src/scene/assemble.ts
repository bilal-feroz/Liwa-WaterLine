import { BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Vec3 } from './layout';

/** One primitive shape of a prop: where it sits and what colour it is. */
export interface Part {
  geometry: BufferGeometry;
  color: string;
  position?: Vec3;
  /** Euler angles in radians, applied in XYZ order. */
  rotation?: Vec3;
  scale?: Vec3 | number;
}

/**
 * Bake a list of primitive shapes into one mesh with a colour per vertex.
 * A pump or a pickup is a few dozen boxes and cylinders; drawn this way each
 * costs the renderer a single call. The shapes passed in are disposed.
 */
export function assemble(parts: readonly Part[]): BufferGeometry {
  const matrix = new Matrix4();
  const at = new Vector3();
  const turn = new Quaternion();
  const euler = new Euler();
  const size = new Vector3();
  const tint = new Color();

  const baked = parts.map(({ geometry, color, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();

    if (typeof scale === 'number') size.setScalar(scale);
    else size.set(...scale);
    matrix.compose(at.set(...position), turn.setFromEuler(euler.set(...rotation)), size);
    shape.applyMatrix4(matrix);

    tint.set(color);
    const count = shape.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) tint.toArray(colors, i * 3);
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3));

    // Only what every shape has can be merged.
    for (const name of Object.keys(shape.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'color') shape.deleteAttribute(name);
    }
    return shape;
  });

  if (baked.length === 0) return new BufferGeometry();
  const merged = mergeGeometries(baked, false) ?? new BufferGeometry();
  for (const shape of baked) shape.dispose();
  return merged;
}
