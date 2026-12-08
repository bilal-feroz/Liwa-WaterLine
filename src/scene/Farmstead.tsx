import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshStandardMaterial, PlaneGeometry } from 'three';
import { assemble, tube } from './assemble';
import { sceneTime, sceneWind } from './clock';
import { fenceParts, houseParts, pickupParts, shelterParts } from './farmsteadParts';
import type { FarmLayout } from './layout';

const FLAG_WIDTH_M = 1.8;
const FLAG_HEIGHT_M = 0.9;
const POLE_HEIGHT_M = 6.4;
/** How far inside the edge of the worked ground the windbreak stands. */
const FENCE_INSET_M = 1.2;

/** Cloth pinned along the pole and free at the fly, where the wind has most of it. */
const FLAG_WAVE = /* glsl */ `
  {
    float free = uv.x;
    float gust = sin(uv.x * 7.0 - uTime * 5.2) * 0.6 + sin(uv.x * 13.0 - uTime * 8.1 + uv.y * 3.0) * 0.4;
    transformed.z += gust * 0.16 * free * uWind;
    transformed.y += (sin(uv.x * 5.0 - uTime * 4.0) * 0.05 - free * free * 0.12) * uWind;
    vFlag = uv;
  }
`;

/** Red at the hoist, then green, white and black bands. */
const FLAG_COLOURS = /* glsl */ `
  {
    vec3 band = vFlag.y > 0.6667 ? vec3(0.0, 0.3, 0.07) : (vFlag.y > 0.3333 ? vec3(0.9) : vec3(0.012));
    diffuseColor.rgb = vFlag.x < 0.25 ? vec3(0.75, 0.02, 0.03) : band;
  }
`;

/**
 * Everything around the block that says people work here: the store, an
 * arish to sit under, the pickup, a flag, and a frond windbreak on the two
 * sides the sand blows in from.
 */
export function Farmstead({ layout }: { layout: FarmLayout }) {
  const { pad, yard } = layout;

  const geometry = useMemo(() => {
    const corner: [number, number, number] = [pad.minX + FENCE_INSET_M, 0, pad.minZ + FENCE_INSET_M];
    const flag = new PlaneGeometry(FLAG_WIDTH_M, FLAG_HEIGHT_M, 16, 6);
    // Hang it from its left edge.
    flag.translate(FLAG_WIDTH_M / 2, 0, 0);
    return {
      house: assemble(houseParts()),
      shelter: assemble(shelterParts()),
      pickup: assemble(pickupParts()),
      fence: assemble([
        ...fenceParts(corner, [pad.maxX - FENCE_INSET_M, 0, pad.minZ + FENCE_INSET_M], 501),
        ...fenceParts(corner, [pad.minX + FENCE_INSET_M, 0, pad.maxZ - 3], 502),
      ]),
      pole: assemble([
        tube([0.03, 0.045], POLE_HEIGHT_M, '#8f9698', [0, POLE_HEIGHT_M / 2, 0], undefined, 8),
        tube(0.06, 0.06, '#d9a441', [0, POLE_HEIGHT_M + 0.03, 0], undefined, 8),
      ]),
      flag,
    };
  }, [pad]);

  const material = useMemo(() => {
    const flag = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.85 });
    flag.customProgramCacheKey = () => 'flag';
    flag.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = sceneTime;
      shader.uniforms.uWind = sceneWind;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nvarying vec2 vFlag;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${FLAG_WAVE}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vFlag;')
        .replace('#include <color_fragment>', `#include <color_fragment>\n${FLAG_COLOURS}`);
    };
    return {
      built: new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
      paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 }),
      flag,
    };
  }, []);

  useEffect(
    () => () => {
      for (const item of Object.values(geometry)) item.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      for (const item of Object.values(material)) item.dispose();
    },
    [material],
  );

  const [hx, , hz] = yard.house;

  return (
    <group>
      <mesh geometry={geometry.fence} material={material.built} castShadow receiveShadow />
      <mesh geometry={geometry.house} material={material.built} position={yard.house} rotation={[0, -0.14, 0]} castShadow receiveShadow />
      <mesh geometry={geometry.shelter} material={material.built} position={yard.shelter} rotation={[0, 0.1, 0]} castShadow receiveShadow />
      <mesh geometry={geometry.pickup} material={material.paint} position={yard.pickup} rotation={[0, 2.25, 0]} castShadow receiveShadow />

      <group position={[hx - 4.6, 0, hz + 2.6]}>
        <mesh geometry={geometry.pole} material={material.built} castShadow />
        <mesh
          geometry={geometry.flag}
          material={material.flag}
          position={[0.05, POLE_HEIGHT_M - FLAG_HEIGHT_M / 2 - 0.1, 0]}
          castShadow
        />
      </group>
    </group>
  );
}
