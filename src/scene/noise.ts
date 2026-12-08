/**
 * Deterministic noise for the desert. Nothing here uses Math.random(): the
 * dunes must be the same on the judge's phone and on the projector.
 */
function hash2(ix: number, iz: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t: number) => t * t * (3 - 2 * t);

/** Smooth noise between 0 and 1. */
export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fz = fade(z - iz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

/** Layered noise between 0 and 1: broad shapes with finer ones on top. */
export function fbm(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amplitude = 0.5;
  let total = 0;
  let px = x;
  let pz = z;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise(px, pz) * amplitude;
    total += amplitude;
    px = px * 2.03 + 17.1;
    pz = pz * 2.03 - 9.4;
    amplitude *= 0.5;
  }
  return sum / total;
}

/** Sharp crests and soft troughs between 0 and 1: the profile of a dune line. */
export function ridged(x: number, z: number, octaves = 3): number {
  let sum = 0;
  let amplitude = 0.5;
  let total = 0;
  let px = x;
  let pz = z;
  for (let i = 0; i < octaves; i += 1) {
    const crest = 1 - Math.abs(valueNoise(px, pz) * 2 - 1);
    sum += crest * crest * amplitude;
    total += amplitude;
    px = px * 2.11 - 4.7;
    pz = pz * 2.11 + 13.2;
    amplitude *= 0.5;
  }
  return sum / total;
}
