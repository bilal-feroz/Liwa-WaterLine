import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { FarmLayout } from './layout';
import { fbm, ridged, valueNoise } from './noise';

/** Works with the edges in either order. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Metres from the worked ground. Zero anywhere on the pad. */
export function padDistance(x: number, z: number, layout: FarmLayout): number {
  const { pad } = layout;
  const dx = Math.max(pad.minX - x, 0, x - pad.maxX);
  const dz = Math.max(pad.minZ - z, 0, z - pad.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * Ground height in metres. The worked ground is flat. Past its edge the sand
 * rises into dunes: low in front, where the cameras stand, and tall behind
 * the farm, where they close the horizon.
 */
export function groundHeight(x: number, z: number, layout: FarmLayout): number {
  const distance = padDistance(x, z, layout);
  if (distance === 0) return 0;

  const rise = smoothstep(0, 30, distance);
  const far = smoothstep(15, 220, distance);
  const behind = smoothstep(layout.pad.maxZ, layout.pad.minZ - 50, z);
  const amplitude = 2 + 14 * far + behind * (9 + 24 * far);

  const lines = ridged(x * 0.0085 + 3.1, z * 0.0135 - 1.7);
  const swell = fbm(x * 0.026 + 11.3, z * 0.031 + 5.9);
  const hummock = valueNoise(x * 0.12, z * 0.1);

  return rise * (amplitude * (0.64 * lines + 0.36 * swell) + hummock * 0.6 * rise);
}

/** Upward unit normal of the ground at a point, from the height function itself. */
export function groundNormal(x: number, z: number, layout: FarmLayout): [number, number, number] {
  const e = 0.6;
  const dx = groundHeight(x + e, z, layout) - groundHeight(x - e, z, layout);
  const dz = groundHeight(x, z + e, layout) - groundHeight(x, z - e, layout);
  const nx = -dx;
  const ny = 2 * e;
  const nz = -dz;
  const length = Math.hypot(nx, ny, nz);
  return [nx / length, ny / length, nz / length];
}

/**
 * Grid lines along one axis: close together near the farm, stretching out
 * toward the horizon where nobody can see a single cell.
 */
export function gridAxis(centre: number, inner: number, reach: number, cell = 1.25, growth = 1.13): number[] {
  const half: number[] = [];
  let x = 0;
  let step = cell;
  while (x < reach) {
    if (x >= inner) step *= growth;
    x = Math.min(reach, x + step);
    half.push(x);
  }
  return [...half.map((v) => centre - v).reverse(), centre, ...half.map((v) => centre + v)];
}

/** Soil that is watered and turned: darker and browner than anything around it. */
const SOIL = new Color('#8f6845');
/** The yard, packed pale by feet and tyres. */
const YARD = new Color('#cda672');
const SAND = new Color('#dd8d49');
const SAND_CREST = new Color('#f2ad66');
const SAND_DEEP = new Color('#c66f37');

/** 1 inside the planted block, easing to 0 across its edge. */
export function blockCover(x: number, z: number, layout: FarmLayout): number {
  const { halfX, halfZ } = layout;
  return (
    (1 - smoothstep(halfX - 1.5, halfX + 1.5, Math.abs(x))) *
    (1 - smoothstep(halfZ - 1.5, halfZ + 1.5, Math.abs(z)))
  );
}

/**
 * The desert as one height-mapped sheet, coloured from worked soil to dune
 * sand. `aSand` is 0 on the pad and 1 on open sand, for the ripple shader.
 */
export function buildTerrainGeometry(layout: FarmLayout, cell = 1.25): BufferGeometry {
  const { pad, reach } = layout;
  const centreX = (pad.minX + pad.maxX) / 2;
  const centreZ = (pad.minZ + pad.maxZ) / 2;
  const xs = gridAxis(centreX, (pad.maxX - pad.minX) / 2 + 16, reach, cell);
  const zs = gridAxis(centreZ, (pad.maxZ - pad.minZ) / 2 + 16, reach, cell);

  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const sand: number[] = [];
  const indices: number[] = [];
  const color = new Color();

  for (const z of zs) {
    for (const x of xs) {
      const y = groundHeight(x, z, layout);
      positions.push(x, y, z);
      normals.push(...groundNormal(x, z, layout));

      const open = smoothstep(0, 9, padDistance(x, z, layout));
      const tone = fbm(x * 0.045 - 3.3, z * 0.045 + 8.8);
      color.copy(YARD).lerp(SOIL, blockCover(x, z, layout)).lerp(SAND, open);
      color.lerp(SAND_DEEP, open * smoothstep(0.42, 0.72, tone) * 0.55);
      color.lerp(SAND_CREST, open * smoothstep(5, 26, y) * 0.6);
      // Worked ground is never one flat colour.
      color.offsetHSL(0, 0, (1 - open) * (valueNoise(x * 0.5, z * 0.5) - 0.5) * 0.05);
      colors.push(color.r, color.g, color.b);
      sand.push(open);
    }
  }

  const row = xs.length;
  for (let iz = 0; iz < zs.length - 1; iz += 1) {
    for (let ix = 0; ix < row - 1; ix += 1) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aSand', new Float32BufferAttribute(sand, 1));
  geometry.setIndex(indices);
  return geometry;
}
