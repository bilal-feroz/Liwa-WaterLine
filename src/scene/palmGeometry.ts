import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry } from 'three';
import type { PalmSite, Vec3 } from './layout';
import { between, seededRandom } from './random';

/**
 * Date palms, built from numbers rather than loaded from a file: a ringed
 * trunk that leans a little, a crown of feathered fronds in four ages, and
 * bunches of dates under it. Everything is seeded per palm, so the orchard
 * is the same on every screen.
 */

/** How far each frond shape bends, radians at the tip: spear, upper, middle, skirt. */
export const FROND_DROOPS = [0.25, 0.7, 1.15, 1.7] as const;
export type FrondVariant = 0 | 1 | 2 | 3;

export interface FrondSpec {
  variant: FrondVariant;
  /** Compass direction the frond leaves the crown, radians. */
  yaw: number;
  /** Angle above the horizon where it leaves the crown, radians. */
  pitch: number;
  roll: number;
  /** Length in metres. */
  length: number;
  /** 1 for a fresh spear, -1 for an old skirt frond. Drives the colour. */
  age: number;
  /** A dry frond hanging against the trunk. */
  dead: boolean;
}

export interface BunchSpec {
  yaw: number;
  /** How far below the crown it hangs, metres. */
  drop: number;
  scale: number;
}

export interface PalmSpec {
  x: number;
  z: number;
  height: number;
  /** Trunk radius at chest height, metres. */
  girth: number;
  /** How far the crown stands off the foot, metres. */
  leanX: number;
  leanZ: number;
  fronds: FrondSpec[];
  bunches: BunchSpec[];
}

export type PalmDetail = 'full' | 'light';

const GOLDEN_ANGLE = 2.399963;

const TIERS = [
  { variant: 0, full: 4, light: 2, pitch: [1.08, 1.43], length: [0.55, 0.72], age: 1 },
  { variant: 1, full: 9, light: 5, pitch: [0.63, 0.98], length: [0.88, 1.0], age: 0.55 },
  { variant: 2, full: 11, light: 7, pitch: [0.2, 0.56], length: [0.96, 1.06], age: 0.05 },
  { variant: 3, full: 8, light: 5, pitch: [-0.25, 0.14], length: [0.9, 1.0], age: -0.55 },
] as const;

const DEAD = { full: 3, light: 1, pitch: [-1.1, -0.75], length: [0.72, 0.88] } as const;

/** Fronds drawn per palm at each level of detail. */
export function frondsPerPalm(detail: PalmDetail): number {
  return TIERS.reduce((sum, tier) => sum + tier[detail], 0) + DEAD[detail];
}

export function bunchesPerPalm(detail: PalmDetail): number {
  return detail === 'full' ? 5 : 3;
}

/** Everything that makes one palm itself, from its seed. */
export function palmSpec(site: PalmSite, crownRadius: number, detail: PalmDetail = 'full'): PalmSpec {
  const random = seededRandom(site.seed * 7919);
  const height = between(random, 4.6, 6.2);
  const girth = between(random, 0.24, 0.31);
  const leanDirection = random() * Math.PI * 2;
  const lean = between(random, 0.05, 0.55);
  const reach = crownRadius * 1.18;

  const fronds: FrondSpec[] = [];
  let turn = random() * Math.PI * 2;
  for (const tier of TIERS) {
    for (let i = 0; i < tier[detail]; i += 1) {
      turn += GOLDEN_ANGLE;
      fronds.push({
        variant: tier.variant,
        yaw: turn + between(random, -0.18, 0.18),
        pitch: between(random, tier.pitch[0], tier.pitch[1]),
        roll: between(random, -0.3, 0.3),
        length: reach * between(random, tier.length[0], tier.length[1]),
        age: tier.age + between(random, -0.25, 0.25),
        dead: false,
      });
    }
  }
  for (let i = 0; i < DEAD[detail]; i += 1) {
    turn += GOLDEN_ANGLE;
    fronds.push({
      variant: 3,
      yaw: turn + between(random, -0.3, 0.3),
      pitch: between(random, DEAD.pitch[0], DEAD.pitch[1]),
      roll: between(random, -0.5, 0.5),
      length: reach * between(random, DEAD.length[0], DEAD.length[1]),
      age: -1,
      dead: true,
    });
  }

  const bunches: BunchSpec[] = [];
  const bunchCount = bunchesPerPalm(detail);
  const firstBunch = random() * Math.PI * 2;
  for (let i = 0; i < bunchCount; i += 1) {
    bunches.push({
      yaw: firstBunch + (i / bunchCount) * Math.PI * 2 + between(random, -0.35, 0.35),
      drop: between(random, 0.55, 0.95),
      scale: between(random, 0.85, 1.2),
    });
  }

  return {
    x: site.x,
    z: site.z,
    height,
    girth,
    leanX: Math.cos(leanDirection) * lean,
    leanZ: Math.sin(leanDirection) * lean,
    fronds,
    bunches,
  };
}

/** A point on the trunk's centre line, from the foot (0) to the crown (1). */
export function trunkPoint(palm: PalmSpec, u: number): Vec3 {
  const sway = u ** 1.8;
  return [palm.x + palm.leanX * sway, palm.height * u, palm.z + palm.leanZ * sway];
}

/** Trunk radius at a height fraction: a flared foot, a taper, a swollen crown shaft. */
export function trunkRadius(palm: PalmSpec, u: number): number {
  const foot = 1 + 0.4 * Math.exp(-u * palm.height * 2.4);
  const taper = 1 - 0.2 * u;
  const t = Math.min(1, Math.max(0, (u - 0.84) / 0.13));
  const shaft = 1 + 0.5 * t * t * (3 - 2 * t);
  return palm.girth * foot * taper * shaft;
}

const BARK_DARK = new Color('#5d4a3a');
const BARK_LIGHT = new Color('#8b7256');
const BARK_BOOT = new Color('#93602f');

/**
 * All the trunks as one mesh. Each is a stack of short cups, wider at the
 * top than the bottom: the scars left where old fronds were cut.
 */
export function buildTrunksGeometry(palms: readonly PalmSpec[], sides = 10, ringM = 0.24): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new Color();

  for (const [index, palm] of palms.entries()) {
    const random = seededRandom((index + 1) * 104729);
    const rings = Math.max(6, Math.round(palm.height / ringM));
    const tone = between(random, -0.03, 0.03);

    for (let ring = 0; ring < rings; ring += 1) {
      const u0 = ring / rings;
      const u1 = (ring + 1) / rings;
      const [x0, y0, z0] = trunkPoint(palm, u0);
      const [x1, y1, z1] = trunkPoint(palm, u1);
      const r0 = trunkRadius(palm, u0) * 0.9;
      const r1 = trunkRadius(palm, u1) * 1.07;
      // A cone widening upward faces out and slightly down.
      const tilt = (r1 - r0) / (y1 - y0);
      const base = positions.length / 3;

      color.copy(BARK_DARK).lerp(BARK_LIGHT, ring % 2 === 0 ? 0.35 : 0.8);
      color.lerp(BARK_BOOT, Math.min(1, Math.max(0, (u1 - 0.8) / 0.2)) * 0.75);
      color.offsetHSL(0, 0, tone - 0.06 * Math.exp(-u0 * 8));

      for (let side = 0; side <= sides; side += 1) {
        const angle = (side / sides) * Math.PI * 2;
        const cx = Math.cos(angle);
        const cz = Math.sin(angle);
        const length = Math.hypot(1, tilt);
        positions.push(x0 + cx * r0, y0, z0 + cz * r0, x1 + cx * r1, y1, z1 + cz * r1);
        for (let k = 0; k < 2; k += 1) {
          normals.push(cx / length, -tilt / length, cz / length);
          // The lip of each cup catches the light; its foot sits in shadow.
          const shade = k === 0 ? 0.78 : 1.08;
          colors.push(color.r * shade, color.g * shade, color.b * shade);
        }
      }
      for (let side = 0; side < sides; side += 1) {
        const a = base + side * 2;
        indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }

    // Close the top, under the fronds.
    const [tx, ty, tz] = trunkPoint(palm, 1);
    const top = positions.length / 3;
    const radius = trunkRadius(palm, 1) * 1.07;
    positions.push(tx, ty + 0.28, tz);
    normals.push(0, 1, 0);
    colors.push(BARK_BOOT.r, BARK_BOOT.g, BARK_BOOT.b);
    for (let side = 0; side <= sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      positions.push(tx + Math.cos(angle) * radius, ty, tz + Math.sin(angle) * radius);
      normals.push(Math.cos(angle) * 0.6, 0.8, Math.sin(angle) * 0.6);
      colors.push(BARK_BOOT.r * 0.9, BARK_BOOT.g * 0.9, BARK_BOOT.b * 0.9);
    }
    for (let side = 0; side < sides; side += 1) indices.push(top, top + side + 2, top + side + 1);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

const LEAF_BASE = new Color('#3d6a2c');
const LEAF_TIP = new Color('#86a94c');
const RACHIS = new Color('#a3a85a');

/**
 * One feathered frond, one unit long, leaving the origin along +X with +Y up.
 * `droop` is how far the midrib bends toward the ground by its tip. Leaflets
 * run down both sides in a shallow V.
 *
 * `aFrond` holds (distance along the midrib, distance along the leaflet),
 * both 0 to 1: the wind shader moves tips more than roots.
 */
export function buildFrondGeometry(droop: number, pairs = 20): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const frond: number[] = [];
  const indices: number[] = [];
  const color = new Color();

  const step = 1 / pairs;
  let px = 0;
  let py = 0;

  for (let i = 0; i <= pairs; i += 1) {
    const t = i / pairs;
    const angle = -droop * t ** 1.5;
    const tx = Math.cos(angle);
    const ty = Math.sin(angle);
    // In the frond's own plane the normal is the tangent turned a quarter left.
    const nx = -ty;
    const ny = tx;

    // Midrib: a ribbon two vertices wide.
    const half = 0.013 * (1 - 0.78 * t) + 0.002;
    const rib = positions.length / 3;
    positions.push(px, py, -half, px, py, half);
    normals.push(nx, ny, 0, nx, ny, 0);
    colors.push(RACHIS.r, RACHIS.g, RACHIS.b, RACHIS.r, RACHIS.g, RACHIS.b);
    frond.push(t, 0, t, 0);
    if (i < pairs) indices.push(rib, rib + 1, rib + 2, rib + 1, rib + 3, rib + 2);

    // The first tenth of a date frond carries spines, not leaflets.
    if (t >= 0.1) {
      const sweep = 1.15 - 0.55 * t;
      const lift = 0.5 - 0.25 * t - droop * 0.1;
      const profile = Math.max(0.24, Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * t)) ** 0.5 * (1 - 0.35 * t));
      const length = 0.27 * profile;
      const root = 0.021 * (1 - 0.4 * t);
      const tip = root * 0.2;

      for (const side of [-1, 1] as const) {
        const out = Math.sin(sweep);
        const along = Math.cos(sweep);
        // Direction of the leaflet: forward along the midrib, out to one side, up a little.
        const lx = tx * along + nx * Math.sin(lift) * out;
        const ly = ty * along + ny * Math.sin(lift) * out;
        const lz = side * Math.cos(lift) * out;
        // Its far end sags under its own weight.
        const ex = px + lx * length - nx * length * 0.22;
        const ey = py + ly * length - ny * length * 0.22;
        const ez = lz * length;

        // Face normal (midrib direction crossed with the leaflet), blended
        // toward the frond's own up so a crown shades as one soft mass.
        const fx = ty * ez;
        const fy = -tx * ez;
        const fz = tx * (ey - py) - ty * (ex - px);
        const flip = fx * nx + fy * ny < 0 ? -1 : 1;
        const fl = Math.hypot(fx, fy, fz) || 1;
        const sx = (fx / fl) * flip * 0.6 + nx * 0.4;
        const sy = (fy / fl) * flip * 0.6 + ny * 0.4;
        const sz = (fz / fl) * flip * 0.6;
        const sl = Math.hypot(sx, sy, sz);

        const base = positions.length / 3;
        positions.push(
          px - tx * root, py - ty * root, 0,
          px + tx * root, py + ty * root, 0,
          ex + tx * tip, ey + ty * tip, ez,
          ex - tx * tip, ey - ty * tip, ez,
        );
        for (let k = 0; k < 4; k += 1) normals.push(sx / sl, sy / sl, sz / sl);
        color.copy(LEAF_BASE).lerp(LEAF_TIP, 0.15 + 0.3 * t);
        colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
        color.copy(LEAF_BASE).lerp(LEAF_TIP, 0.75 + 0.25 * t);
        colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
        frond.push(t, 0, t, 0, t, 1, t, 1);
        // Wound so the upper face is the front on both sides of the midrib.
        if (side === 1) indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
        else indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }

    px += tx * step;
    py += ty * step;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('aFrond', new Float32BufferAttribute(frond, 2));
  geometry.setIndex(indices);
  return geometry;
}

const DATE_COLOURS = ['#d98a2b', '#c9722a', '#a8501f', '#e0aa48'] as const;
const STALK = new Color('#dba640');

/**
 * A bunch of dates on its stalk. The stalk leaves the origin; the fruit hangs
 * below it as a teardrop of small spheres.
 */
export function buildBunchGeometry(fruit = 13): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const random = seededRandom(4421);
  const color = new Color();
  const sphere = new IcosahedronGeometry(1, 0).toNonIndexed();
  const spherePosition = sphere.getAttribute('position');
  const sphereNormal = sphere.getAttribute('normal');

  // The stalk: a thin four-sided rod arching out and down from the crown.
  const stalk: Vec3[] = [
    [0, 0, 0],
    [0.22, 0.02, 0],
    [0.4, -0.12, 0],
    [0.46, -0.3, 0],
  ];
  for (let i = 0; i < stalk.length - 1; i += 1) {
    const [ax, ay, az] = stalk[i]!;
    const [bx, by, bz] = stalk[i + 1]!;
    const w = 0.022;
    const base = positions.length / 3;
    positions.push(ax, ay, az - w, ax, ay, az + w, bx, by, bz + w, bx, by, bz - w);
    positions.push(ax, ay - w, az, ax, ay + w, az, bx, by + w, bz, bx, by - w, bz);
    for (let k = 0; k < 4; k += 1) normals.push(0, 1, 0);
    for (let k = 0; k < 4; k += 1) normals.push(0, 0, 1);
    for (let k = 0; k < 8; k += 1) colors.push(STALK.r, STALK.g, STALK.b);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    indices.push(base + 4, base + 5, base + 6, base + 4, base + 6, base + 7);
  }

  for (let i = 0; i < fruit; i += 1) {
    const v = (i + 0.5) / fruit;
    const spread = 0.15 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) ** 0.7;
    const angle = i * GOLDEN_ANGLE;
    const cx = 0.46 + Math.cos(angle) * spread;
    const cy = -0.3 - v * 0.52;
    const cz = Math.sin(angle) * spread;
    const radius = between(random, 0.07, 0.095);
    color.set(DATE_COLOURS[Math.floor(random() * DATE_COLOURS.length)] ?? DATE_COLOURS[0]);

    const base = positions.length / 3;
    for (let k = 0; k < spherePosition.count; k += 1) {
      positions.push(
        cx + spherePosition.getX(k) * radius,
        cy + spherePosition.getY(k) * radius * 1.25,
        cz + spherePosition.getZ(k) * radius,
      );
      normals.push(sphereNormal.getX(k), sphereNormal.getY(k), sphereNormal.getZ(k));
      colors.push(color.r, color.g, color.b);
      indices.push(base + k);
    }
  }
  sphere.dispose();

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}
