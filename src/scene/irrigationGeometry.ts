import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute } from 'three';
import { assemble } from './assemble';
import type { FarmLayout } from './layout';
import { pipeLength, type Network } from './network';
import { valueNoise } from './noise';
import { seededRandom } from './random';

/** The flat floor of a basin stops this far inside the crest of its bank. */
export const BASIN_FLOOR_INSET_M = 0.3;
/** Height of the bank at its crest, before the unevenness of hand-shaped earth. */
export const BANK_HEIGHT_M = 0.17;

/**
 * Every pipe as one mesh of round tubes. `aAlong` carries each vertex's
 * distance from the pump along the pipe, which is what lets the shader send
 * water down it in the right direction.
 */
export function buildPipesGeometry(network: Network, sides = 8): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const along: number[] = [];
  const indices: number[] = [];

  for (const pipe of network.pipes) {
    const length = pipeLength(pipe);
    if (length === 0) continue;
    const [fx, fy, fz] = pipe.from;
    const [tx, ty, tz] = pipe.to;
    const dx = (tx - fx) / length;
    const dy = (ty - fy) / length;
    const dz = (tz - fz) / length;

    // Two directions across the pipe: one level with the ground, one square to both.
    let sx = -dz;
    let sz = dx;
    const flat = Math.hypot(sx, sz);
    if (flat < 1e-6) {
      sx = 1;
      sz = 0;
    } else {
      sx /= flat;
      sz /= flat;
    }
    const ux = -sz * dy;
    const uy = sz * dx - sx * dz;
    const uz = sx * dy;

    const base = positions.length / 3;
    for (let end = 0; end < 2; end += 1) {
      const cx = end === 0 ? fx : tx;
      const cy = end === 0 ? fy : ty;
      const cz = end === 0 ? fz : tz;
      for (let side = 0; side <= sides; side += 1) {
        const angle = (side / sides) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = sx * cos + ux * sin;
        const ny = uy * sin;
        const nz = sz * cos + uz * sin;
        positions.push(cx + nx * pipe.radius, cy + ny * pipe.radius, cz + nz * pipe.radius);
        normals.push(nx, ny, nz);
        along.push(pipe.start + end * length);
      }
    }
    const ring = sides + 1;
    for (let side = 0; side < sides; side += 1) {
      const a = base + side;
      const b = a + 1;
      const c = a + ring;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }

    // Plug the far end, so a lateral does not finish as an open tube.
    const cap = positions.length / 3;
    positions.push(tx, ty, tz);
    normals.push(dx, dy, dz);
    along.push(pipe.start + length);
    for (let side = 0; side <= sides; side += 1) {
      const from = base + ring + side;
      positions.push(positions[from * 3]!, positions[from * 3 + 1]!, positions[from * 3 + 2]!);
      normals.push(dx, dy, dz);
      along.push(pipe.start + length);
    }
    for (let side = 0; side < sides; side += 1) {
      indices.push(cap, cap + 2 + side, cap + 1 + side);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('aAlong', new Float32BufferAttribute(along, 1));
  geometry.setIndex(indices);
  return geometry;
}

/** Across a bank, from the basin floor over the crest to the open ground: [metres from the crest, height]. */
const BANK_PROFILE = [
  [-0.36, 0],
  [-0.15, 0.7],
  [0, 1],
  [0.19, 0.66],
  [0.48, 0],
] as const;

const BANK_FOOT = new Color('#8a6341');
const BANK_CREST = new Color('#c19263');
const BANK_FLOOR = new Color('#6f4e33');

/**
 * The low earth banks that hold water around each palm, as one mesh. They are
 * shaped by hand on a real farm, so no two are quite round or quite level.
 */
export function buildBanksGeometry(layout: FarmLayout, radius: number, segments = 30): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new Color();
  const across = BANK_PROFILE.length;

  for (const site of layout.palms) {
    const random = seededRandom(site.seed * 2741);
    const offset = random() * 50;
    const base = positions.length / 3;

    for (let segment = 0; segment < segments; segment += 1) {
      const angle = (segment / segments) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const wander = valueNoise(cos * 1.6 + offset, sin * 1.6 + offset);
      const lift = valueNoise(cos * 2.4 + offset + 17, sin * 2.4 + offset + 17);
      const crest = radius * (0.955 + 0.09 * wander);
      const height = BANK_HEIGHT_M * (0.72 + 0.56 * lift);

      BANK_PROFILE.forEach(([out, up], k) => {
        const r = crest + out;
        positions.push(site.x + cos * r, up * height, site.z + sin * r);
        if (k === 0) color.copy(BANK_FLOOR);
        else color.copy(BANK_FOOT).lerp(BANK_CREST, up);
        // The side away from the basin dries paler.
        if (out > 0) color.lerp(BANK_CREST, 0.25);
        colors.push(color.r, color.g, color.b);
      });
    }

    for (let segment = 0; segment < segments; segment += 1) {
      const next = (segment + 1) % segments;
      for (let k = 0; k < across - 1; k += 1) {
        const a = base + segment * across + k;
        const b = a + 1;
        const c = base + next * across + k;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Height of the bubbler's outlet above the ground, metres. */
export const BUBBLER_HEIGHT_M = 0.3;

/** A bubbler: a short riser off the spur with a wide cap that spills water downward. */
export function buildBubblerGeometry(): BufferGeometry {
  return assemble([
    { geometry: new CylinderGeometry(0.03, 0.034, BUBBLER_HEIGHT_M, 8), color: '#232c2b', position: [0, BUBBLER_HEIGHT_M / 2, 0] },
    { geometry: new CylinderGeometry(0.075, 0.05, 0.05, 10), color: '#1b2221', position: [0, BUBBLER_HEIGHT_M, 0] },
    { geometry: new CylinderGeometry(0.055, 0.055, 0.035, 10), color: '#2f6e68', position: [0, BUBBLER_HEIGHT_M + 0.04, 0] },
  ]);
}
