import { useLayoutEffect, useRef } from 'react';
import type { DirectionalLight } from 'three';
import type { Atmosphere } from './atmosphere';
import type { FarmLayout } from './layout';

const SUN_DISTANCE_M = 160;

/**
 * A low sun with long shadows, sky light from above, warm sand light from
 * below, and haze that swallows the far dunes.
 */
export function Lights({ layout, atmosphere }: { layout: FarmLayout; atmosphere: Atmosphere }) {
  const sun = useRef<DirectionalLight>(null);
  const { pad } = layout;
  const centreX = (pad.minX + pad.maxX) / 2;
  const centreZ = (pad.minZ + pad.maxZ) / 2;
  // Wide enough for the whole pad plus the shadows a low sun throws off it.
  const reach = Math.hypot(pad.maxX - pad.minX, pad.maxZ - pad.minZ) / 2 + 14;
  const [sx, sy, sz] = atmosphere.sun;

  useLayoutEffect(() => {
    const light = sun.current;
    if (!light) return;
    light.target.position.set(centreX, 0, centreZ);
    light.target.updateMatrixWorld();
  }, [centreX, centreZ]);

  return (
    <>
      <fogExp2 attach="fog" args={[atmosphere.haze, atmosphere.hazeDensity]} />
      <hemisphereLight
        args={[atmosphere.skyLight.sky, atmosphere.skyLight.ground, atmosphere.skyLight.intensity]}
      />
      <directionalLight
        ref={sun}
        color={atmosphere.sunLight.color}
        intensity={atmosphere.sunLight.intensity}
        position={[centreX + sx * SUN_DISTANCE_M, sy * SUN_DISTANCE_M, centreZ + sz * SUN_DISTANCE_M]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-reach, reach, reach, -reach, 1, SUN_DISTANCE_M * 2]}
        />
      </directionalLight>
      <directionalLight
        color={atmosphere.fillLight.color}
        intensity={atmosphere.fillLight.intensity}
        position={[-sx * 60, 30, -sz * 60]}
      />
    </>
  );
}
