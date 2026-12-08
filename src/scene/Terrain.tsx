import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import type { FarmLayout } from './layout';
import { buildTerrainGeometry } from './terrainGeometry';

/**
 * Wind ripples, drawn in the shader rather than the mesh. They only bend the
 * light, fade out with distance so they never shimmer, and stay off the
 * worked ground.
 */
const RIPPLES = /* glsl */ `
  {
    vec2 p = vWorldPos.xz;
    float bend = sin(p.x * 0.06 + sin(p.y * 0.045) * 2.0) * 2.4;
    float phase = p.x * 4.2 + p.y * 1.7 + bend;
    float fine = p.x * 9.3 - p.y * 3.1 + bend * 1.7;
    vec3 push = vec3(4.2, 0.0, 1.7) * cos(phase) * 0.016 + vec3(9.3, 0.0, -3.1) * cos(fine) * 0.004;
    float near = 1.0 - smoothstep(30.0, 120.0, length(vViewPosition));
    normal = normalize(normal - (viewMatrix * vec4(push, 0.0)).xyz * vSand * near);
  }
`;

/** The desert floor: worked soil under the palms, rippled sand everywhere else. */
export function Terrain({ layout }: { layout: FarmLayout }) {
  const geometry = useMemo(() => buildTerrainGeometry(layout), [layout]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(() => {
    const sand = new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    sand.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aSand;\nvarying float vSand;\nvarying vec3 vWorldPos;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvSand = aSand;\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vSand;\nvarying vec3 vWorldPos;')
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n${RIPPLES}`);
    };
    return sand;
  }, []);
  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} receiveShadow />;
}
