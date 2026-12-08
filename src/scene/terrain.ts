import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { FarmLayout } from './layout';

/** Works with the edges in either order. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** How far behind the farm (0 to 1) a point is, for blending sand colours. */
export function duneBlend(z: number, layout: FarmLayout): number {
  const start = -layout.halfZ - 1;
  return smoothstep(start, start - 12, z);
}

/**
 * Ground height in metres. The farmed ground is flat. Dunes rise behind it
 * and fall back to zero at the island's edge, so the terrain always meets the
 * cut face of the earth block cleanly.
 */
export function groundHeight(x: number, z: number, layout: FarmLayout): number {
  const { island } = layout;
  const rise = duneBlend(z, layout);
  if (rise === 0) return 0;

  const edge = Math.min(x - island.minX, island.maxX - x, z - island.minZ);
  const fall = smoothstep(0, 10, edge);

  const ridge = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 1.4 + 0.6);
  const swell = 0.5 + 0.5 * Math.sin(z * 0.16 + x * 0.045 + 2.1);
  const ripple = Math.sin(x * 0.31 + z * 0.27) * 0.25;

  return rise * fall * (2 + 7.5 * ridge * ridge + 4 * swell + ripple);
}

const FARM_SOIL = new Color('#c18b57');
const DUNE_SAND = new Color('#e58c3a');
const DUNE_CREST = new Color('#f2a552');

/** A height-mapped grid over the island, coloured from farm soil to dune sand. */
export function buildTerrainGeometry(layout: FarmLayout, cellM = 1): BufferGeometry {
  const { minX, maxX, minZ, maxZ } = layout.island;
  const nx = Math.ceil((maxX - minX) / cellM);
  const nz = Math.ceil((maxZ - minZ) / cellM);

  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new Color();

  for (let iz = 0; iz <= nz; iz += 1) {
    const z = minZ + ((maxZ - minZ) * iz) / nz;
    for (let ix = 0; ix <= nx; ix += 1) {
      const x = minX + ((maxX - minX) * ix) / nx;
      const y = groundHeight(x, z, layout);
      positions.push(x, y, z);

      color.copy(FARM_SOIL).lerp(DUNE_SAND, duneBlend(z, layout));
      color.lerp(DUNE_CREST, smoothstep(6, 13, y) * 0.7);
      colors.push(color.r, color.g, color.b);
    }
  }

  const row = nx + 1;
  for (let iz = 0; iz < nz; iz += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
