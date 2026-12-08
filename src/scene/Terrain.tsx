import { useEffect, useMemo } from 'react';
import type { FarmLayout } from './layout';
import { buildTerrainGeometry } from './terrainGeometry';

const SOIL_DEPTH_M = 5;

/** The cut block of earth: sand and dunes on top, darker soil on its faces. */
export function Terrain({ layout }: { layout: FarmLayout }) {
  const geometry = useMemo(() => buildTerrainGeometry(layout), [layout]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const { minX, maxX, minZ, maxZ } = layout.island;

  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} metalness={0} />
      </mesh>
      <mesh position={[(minX + maxX) / 2, -SOIL_DEPTH_M / 2 - 0.01, (minZ + maxZ) / 2]}>
        <boxGeometry args={[maxX - minX, SOIL_DEPTH_M, maxZ - minZ]} />
        <meshStandardMaterial color="#7a4a2b" roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}
