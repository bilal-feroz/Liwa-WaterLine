import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  Matrix4,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Quaternion,
  RGBADepthPacking,
  Vector3,
  type InstancedMesh,
  type Material,
} from 'three';
import type { Atmosphere } from './atmosphere';
import { sceneTime, sceneWind } from './clock';
import type { FarmLayout } from './layout';
import {
  buildBunchGeometry,
  buildFrondGeometry,
  buildTrunksGeometry,
  bunchesPerPalm,
  FROND_DROOPS,
  palmSpec,
  trunkPoint,
  trunkRadius,
  type PalmDetail,
} from './palmGeometry';
import { between, seededRandom } from './random';

/** Past this many palms the crowns are drawn with fewer fronds. */
const FULL_DETAIL_LIMIT = 60;

const UP = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);
const X_AXIS = new Vector3(1, 0, 0);

const WIND_PARS = /* glsl */ `
  attribute vec2 aFrond;
  attribute float aPhase;
  uniform float uTime;
  uniform float uWind;
`;

/** Fronds sway from the root and their leaflets flutter. Tips move most. */
const WIND = /* glsl */ `
  {
    float along = aFrond.x * aFrond.x;
    float sway = sin(uTime * 1.15 + aPhase) * 0.6 + sin(uTime * 2.6 + aPhase * 1.7) * 0.4;
    float flutter = sin(uTime * 6.0 + aPhase * 3.1 + aFrond.x * 11.0) * aFrond.y;
    transformed.y += (sway * 0.05 * along + flutter * 0.012) * uWind;
    transformed.z += sway * 0.03 * along * uWind * cos(aPhase * 2.0);
  }
`;

const GLOW_PARS = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uSunGlow;
`;

/** Leaves seen against the sun light up from behind. */
const GLOW = /* glsl */ `
  {
    vec3 toSun = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
    float through = pow(clamp(dot(-normalize(vViewPosition), toSun), 0.0, 1.0), 2.5);
    totalEmissiveRadiance += diffuseColor.rgb * uSunGlow * through * 0.85;
  }
`;

function addWind(material: Material, glow?: { sun: Vector3; color: Color }): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sceneTime;
    shader.uniforms.uWind = sceneWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WIND}`);
    if (glow) {
      shader.uniforms.uSunDir = { value: glow.sun };
      shader.uniforms.uSunGlow = { value: glow.color };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${GLOW_PARS}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLOW}`);
    }
  };
}

/**
 * Every palm in the block. Trunks are one mesh. Fronds are instanced in four
 * shapes, from upright spears to the hanging skirt, and move with the wind.
 */
export function Palms({ layout, atmosphere }: { layout: FarmLayout; atmosphere: Atmosphere }) {
  const count = layout.palms.length;
  const detail: PalmDetail = count > FULL_DETAIL_LIMIT ? 'light' : 'full';

  const palms = useMemo(
    () => layout.palms.map((site) => palmSpec(site, layout.crownRadius, detail)),
    [layout, detail],
  );

  /** How many fronds of each shape the block needs. */
  const frondCounts = useMemo(() => {
    const totals = [0, 0, 0, 0];
    for (const palm of palms) for (const frond of palm.fronds) totals[frond.variant]! += 1;
    return totals;
  }, [palms]);

  const geometry = useMemo(
    () => ({
      trunks: buildTrunksGeometry(palms),
      fronds: FROND_DROOPS.map((droop) => buildFrondGeometry(droop, detail === 'full' ? 20 : 14)),
      bunch: buildBunchGeometry(detail === 'full' ? 13 : 8),
    }),
    [palms, detail],
  );

  const material = useMemo(() => {
    const leaf = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.72 });
    addWind(leaf, {
      sun: new Vector3(...atmosphere.sun),
      color: new Color(atmosphere.sunLight.color),
    });
    // Shadows have to sway with the fronds that throw them.
    const leafDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    addWind(leafDepth);
    return {
      leaf,
      leafDepth,
      bark: new MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
      fruit: new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.55 }),
    };
  }, [atmosphere]);

  useEffect(
    () => () => {
      geometry.trunks.dispose();
      geometry.bunch.dispose();
      for (const frond of geometry.fronds) frond.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      for (const item of Object.values(material)) item.dispose();
    },
    [material],
  );

  const frondMeshes = useRef<(InstancedMesh | null)[]>([]);
  const bunches = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    const turn = new Quaternion();
    const color = new Color();
    const cursor = [0, 0, 0, 0];
    const phases = frondCounts.map((total) => new Float32Array(total));

    palms.forEach((palm, p) => {
      const random = seededRandom((p + 1) * 15485863);
      const [cx, cy, cz] = trunkPoint(palm, 1);
      const palmTint = between(random, 0.92, 1.06);
      const palmPhase = random() * Math.PI * 2;

      for (const frond of palm.fronds) {
        const mesh = frondMeshes.current[frond.variant];
        if (!mesh) continue;
        const index = cursor[frond.variant]!;
        cursor[frond.variant] = index + 1;

        rotation.setFromAxisAngle(UP, frond.yaw);
        rotation.multiply(turn.setFromAxisAngle(Z_AXIS, frond.pitch));
        rotation.multiply(turn.setFromAxisAngle(X_AXIS, frond.roll));
        // Fronds leave the crown shaft from just below its top.
        position.set(cx, cy + (frond.dead ? -0.35 : 0.05), cz);
        matrix.compose(position, rotation, scale.setScalar(frond.length));
        mesh.setMatrixAt(index, matrix);

        if (frond.dead) {
          color.setRGB(1.75, 0.92, 0.7);
        } else if (frond.age >= 0) {
          color.setRGB(1 + 0.16 * frond.age, 1 + 0.14 * frond.age, 1 - 0.2 * frond.age);
        } else {
          color.setRGB(1 - 0.3 * frond.age, 1 + 0.02 * frond.age, 1 + 0.42 * frond.age);
        }
        mesh.setColorAt(index, color.multiplyScalar(palmTint * between(random, 0.93, 1.05)));
        // Neighbouring fronds on one palm move almost together.
        phases[frond.variant]![index] = palmPhase + between(random, -0.9, 0.9);
      }

      const bunchMesh = bunches.current;
      if (bunchMesh) {
        const shaft = trunkRadius(palm, 0.97) * 0.8;
        palm.bunches.forEach((bunch, b) => {
          rotation.setFromAxisAngle(UP, bunch.yaw);
          position.set(cx + Math.cos(bunch.yaw) * shaft, cy - 0.22, cz - Math.sin(bunch.yaw) * shaft);
          matrix.compose(position, rotation, scale.set(bunch.scale, bunch.scale * (0.85 + bunch.drop * 0.4), bunch.scale));
          bunchMesh.setMatrixAt(p * palm.bunches.length + b, matrix);
        });
      }
    });

    frondMeshes.current.forEach((mesh, variant) => {
      if (!mesh) return;
      mesh.geometry.setAttribute('aPhase', new InstancedBufferAttribute(phases[variant]!, 1));
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
    if (bunches.current) {
      bunches.current.instanceMatrix.needsUpdate = true;
      bunches.current.computeBoundingSphere();
    }
  }, [palms, frondCounts]);

  return (
    // Keyed by size: instanced meshes are allocated for a fixed number of palms.
    <group key={`${count}-${detail}`}>
      <mesh geometry={geometry.trunks} material={material.bark} castShadow receiveShadow />
      {geometry.fronds.map((frond, variant) => (
        <instancedMesh
          key={variant}
          ref={(mesh) => {
            frondMeshes.current[variant] = mesh;
          }}
          args={[frond, material.leaf, frondCounts[variant] ?? 0]}
          customDepthMaterial={material.leafDepth}
          castShadow
          receiveShadow
        />
      ))}
      <instancedMesh
        ref={bunches}
        args={[geometry.bunch, material.fruit, count * bunchesPerPalm(detail)]}
        castShadow
      />
    </group>
  );
}
