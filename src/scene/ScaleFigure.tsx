import { Anchor } from './Anchor';
import type { Vec3 } from './layout';

const HEIGHT_M = 1.7;
const COLOUR = '#c9c5a8';

/**
 * A 1.70 m person beside the tank. The figure is the only thing that tells
 * the eye how big 600 litres is, so its proportions add up to exactly 1.70 m.
 */
export function ScaleFigure({ position }: { position: Vec3 }) {
  const legs = 0.82;
  const torso = 0.56;
  const neck = 0.07;
  const head = HEIGHT_M - legs - torso - neck; // diameter

  return (
    <group position={position}>
      {[-0.085, 0.085].map((x) => (
        <mesh key={x} position={[x, legs / 2, 0]} castShadow>
          <boxGeometry args={[0.13, legs, 0.14]} />
          <meshBasicMaterial color={COLOUR} />
        </mesh>
      ))}
      <mesh position={[0, legs + torso / 2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, torso, 10]} />
        <meshBasicMaterial color={COLOUR} />
      </mesh>
      {[-0.25, 0.25].map((x) => (
        <mesh key={x} position={[x, legs + torso - 0.31, 0]} rotation={[0, 0, x * 0.5]} castShadow>
          <boxGeometry args={[0.085, 0.62, 0.1]} />
          <meshBasicMaterial color={COLOUR} />
        </mesh>
      ))}
      <mesh position={[0, legs + torso + neck + head / 2, 0]} castShadow>
        <sphereGeometry args={[head / 2, 14, 12]} />
        <meshBasicMaterial color={COLOUR} />
      </mesh>

      <Anchor id="figure" position={[0, -0.1, 0.25]} />
    </group>
  );
}
