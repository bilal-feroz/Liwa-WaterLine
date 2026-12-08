import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { Anchor } from './Anchor';
import { assemble } from './assemble';
import { figureParts } from './figureParts';
import type { Vec3 } from './layout';

/**
 * A 1.70 m person beside the tank, turned a little toward it. Lit like
 * everything else on the farm, so it reads as someone standing there rather
 * than a sticker on the picture.
 */
export function ScaleFigure({ position }: { position: Vec3 }) {
  const geometry = useMemo(() => assemble(figureParts()), []);
  const material = useMemo(() => new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  return (
    <group position={position}>
      <mesh geometry={geometry} material={material} rotation={[0, 0.5, 0]} castShadow receiveShadow />
      <Anchor id="figure" position={[0, -0.1, 0.25]} />
    </group>
  );
}
