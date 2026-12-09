import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  ShaderMaterial,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import type { Atmosphere } from './atmosphere';
import { prefersReducedMotion, sceneTime, sceneWind } from './clock';
import { DUST_BOX_M, moteSeeds, pixelsPerMetre } from './dustMath';

/** Few enough to be air, not weather. */
const MOTES = 620;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uWind;
  // Pixels one metre covers at one metre away.
  uniform float uPx;
  uniform vec3 uSun;
  // A place in the box, and a number of the mote's own.
  attribute vec4 aMote;
  varying float vGlow;

  const vec3 BOX = vec3(${DUST_BOX_M.map((v) => v.toFixed(1)).join(', ')});
  // The way the flag flies: in over the windbreak, out across the yard.
  const vec2 WIND = vec2(0.91, 0.41);

  void main() {
    float own = aMote.w;
    vec2 adrift = aMote.xz * BOX.xz + WIND * uTime * (1.1 + own * 2.0) * uWind;
    adrift += vec2(sin(uTime * 0.6 + own * 31.0), cos(uTime * 0.5 + own * 17.0)) * 0.4;

    // The same motes are met again every box-width, so the air goes wherever the camera does.
    vec2 cell = fract((adrift - cameraPosition.xz) / BOX.xz + 0.5) - 0.5;
    vec3 world = vec3(
      cameraPosition.x + cell.x * BOX.x,
      0.35 + aMote.y * aMote.y * BOX.y + sin(uTime * (0.4 + own) + own * 50.0) * 0.25,
      cameraPosition.z + cell.y * BOX.z
    );

    vec4 mvPosition = viewMatrix * vec4(world, 1.0);
    float depth = -mvPosition.z;
    float size = uPx * (0.012 + 0.02 * own) / max(depth, 0.1);
    gl_PointSize = clamp(size, 1.0, 4.5);
    gl_Position = projectionMatrix * mvPosition;

    // Dust shows where the light comes through it: toward the sun, and hardly at all away from it.
    vec3 toMote = normalize(world - cameraPosition);
    float against = pow(max(dot(toMote, uSun), 0.0), 2.4);
    // Seen against the open sky a mote would pass for a star, so it gives way up there.
    float low = 1.0 - smoothstep(0.1, 0.32, toMote.y);
    // Gone before the edge of the box, and never in the lens.
    float reach = 1.0 - smoothstep(18.0, 30.0, length(world.xz - cameraPosition.xz));
    float near = smoothstep(1.2, 4.0, depth);
    float flicker = 0.6 + 0.4 * sin(uTime * (1.3 + own * 2.6) + own * 90.0);
    vGlow = (0.03 + 0.97 * against) * low * reach * near * flicker * clamp(size, 0.3, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uGlint;
  varying float vGlow;

  void main() {
    float soft = 1.0 - smoothstep(0.05, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(uGlint, soft * vGlow * 0.8);
    #include <colorspace_fragment>
  }
`;

/**
 * Dust hanging in the late light. A few hundred points ride the wind in a
 * box that follows the camera, and they catch the sun when it is behind them.
 */
export function Dust({ atmosphere }: { atmosphere: Atmosphere }) {
  const geometry = useMemo(() => {
    const built = new BufferGeometry();
    built.setAttribute('aMote', new Float32BufferAttribute(moteSeeds(MOTES), 4));
    // Points need a position to be drawn at all; the shader places them itself.
    built.setAttribute('position', new Float32BufferAttribute(new Float32Array(MOTES * 3), 3));
    return built;
  }, []);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
        fog: false,
        uniforms: {
          uTime: sceneTime,
          uWind: sceneWind,
          uPx: { value: 1000 },
          uSun: { value: new Vector3(...atmosphere.sun) },
          uGlint: { value: new Color(atmosphere.sky.cloudLit) },
        },
      }),
    [atmosphere],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ gl, camera }) => {
    const uniform = material.uniforms.uPx;
    if (uniform) uniform.value = pixelsPerMetre(gl.domElement.height, (camera as PerspectiveCamera).fov);
  });

  // Motes that hang still read as dirt on the lens, so less motion means none.
  if (prefersReducedMotion()) return null;

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
