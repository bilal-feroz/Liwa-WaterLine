import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial, Vector2, Vector4 } from 'three';
import type { FarmLayout } from './layout';
import { buildTerrainGeometry } from './terrainGeometry';

const PARS = /* glsl */ `
  varying float vSand;
  varying vec3 vWorldPos;
`;

const PARS_FRAGMENT = /* glsl */ `
  ${PARS}
  uniform vec2 uBlock;
  uniform vec4 uTrack;

  // 1 inside the planted block, 0 outside it.
  float blockCover(vec2 p) {
    return (1.0 - smoothstep(uBlock.x - 1.2, uBlock.x + 0.6, abs(p.x)))
      * (1.0 - smoothstep(uBlock.y - 1.2, uBlock.y + 0.6, abs(p.y)));
  }

  // Where tyres have packed the sand: two ruts from the yard out through the gate.
  float ruts(vec2 p) {
    float out_ = max(p.x - uTrack.x, 0.0);
    float centre = uTrack.y + sin(out_ * 0.03) * 9.0 * smoothstep(0.0, 50.0, out_);
    float across = abs(p.y - centre);
    float pair = exp(-pow((across - 0.85) / 0.26, 2.0));
    return pair * smoothstep(uTrack.z, uTrack.z + 5.0, p.x) * (1.0 - smoothstep(uTrack.w - 60.0, uTrack.w, p.x));
  }
`;

/** Furrows in the block and ruts on the track tint the ground before it is lit. */
const GROUND_COLOUR = /* glsl */ `
  {
    vec2 p = vWorldPos.xz;
    float close = 1.0 - smoothstep(22.0, 75.0, length(vViewPosition));
    float furrow = 0.5 + 0.5 * sin(p.x * 11.4);
    diffuseColor.rgb *= 1.0 - 0.12 * blockCover(p) * furrow * close;
    diffuseColor.rgb *= 1.0 - 0.2 * ruts(p);
  }
`;

/**
 * Wind ripples on open sand and furrows in the block, drawn in the shader
 * rather than the mesh. They only bend the light and fade out with distance,
 * so neither ever shimmers.
 */
const GROUND_RELIEF = /* glsl */ `
  {
    vec2 p = vWorldPos.xz;
    float bend = sin(p.x * 0.06 + sin(p.y * 0.045) * 2.0) * 2.4;
    float phase = p.x * 4.2 + p.y * 1.7 + bend;
    float fine = p.x * 9.3 - p.y * 3.1 + bend * 1.7;
    vec3 push = vec3(4.2, 0.0, 1.7) * cos(phase) * 0.016 + vec3(9.3, 0.0, -3.1) * cos(fine) * 0.004;
    float near = 1.0 - smoothstep(30.0, 120.0, length(vViewPosition));
    // Furrows are finer than ripples, so they give way sooner.
    float close = 1.0 - smoothstep(22.0, 75.0, length(vViewPosition));
    push *= vSand * (1.0 - ruts(p)) * near;
    push += vec3(cos(p.x * 11.4) * 0.3, 0.0, 0.0) * blockCover(p) * close;
    normal = normalize(normal - (viewMatrix * vec4(push, 0.0)).xyz);
  }
`;

/** The desert floor: turned soil under the palms, a packed yard, rippled sand everywhere else. */
export function Terrain({ layout }: { layout: FarmLayout }) {
  const geometry = useMemo(() => buildTerrainGeometry(layout), [layout]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(() => {
    const { halfX, halfZ, pad, yard, reach } = layout;
    const uniforms = {
      uBlock: { value: new Vector2(halfX, halfZ) },
      // Where the track starts, the line it follows, and where it fades in and out.
      uTrack: { value: new Vector4(yard.gate[0], yard.gate[2], halfX + 4, pad.maxX + reach * 0.55) },
    };
    const sand = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    sand.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float aSand;\n${PARS}`)
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvSand = aSand;\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PARS_FRAGMENT}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${GROUND_COLOUR}`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${GROUND_RELIEF}`);
    };
    return sand;
  }, [layout]);
  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
