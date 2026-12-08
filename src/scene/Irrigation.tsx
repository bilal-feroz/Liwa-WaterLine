import type { FarmLayout } from './layout';

const PIPE = '#2a3b3a';
const LATERAL_OFFSET_M = 0.9;

/**
 * The block's plumbing: a pump on its pad, a header pipe across the front and
 * one drip lateral along each palm column.
 */
export function Irrigation({ layout }: { layout: FarmLayout }) {
  const { columns, halfZ, pump } = layout;
  // The header runs between the tank and the first row of palms.
  const headerZ = halfZ - 5.6;
  const lateralLength = halfZ * 2 - 9;
  const firstColumn = (columns[0] ?? 0) + LATERAL_OFFSET_M;
  const headerEnd = pump[0];
  const headerLength = headerEnd - firstColumn;

  return (
    <group>
      {columns.map((x) => (
        <mesh key={x} position={[x + LATERAL_OFFSET_M, 0.05, headerZ - lateralLength / 2]} castShadow>
          <boxGeometry args={[0.07, 0.07, lateralLength]} />
          <meshStandardMaterial color={PIPE} roughness={0.7} />
        </mesh>
      ))}

      <mesh position={[firstColumn + headerLength / 2, 0.07, headerZ]} castShadow>
        <boxGeometry args={[headerLength, 0.11, 0.11]} />
        <meshStandardMaterial color={PIPE} roughness={0.7} />
      </mesh>

      {/* Riser from the pump down to the header */}
      <mesh position={[pump[0], 0.07, (pump[2] + headerZ) / 2]} castShadow>
        <boxGeometry args={[0.11, 0.11, Math.abs(headerZ - pump[2])]} />
        <meshStandardMaterial color={PIPE} roughness={0.7} />
      </mesh>

      <group position={pump}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.24, 1.5]} />
          <meshStandardMaterial color="#b9ab97" roughness={1} />
        </mesh>
        {/* Motor */}
        <mesh position={[-0.35, 0.56, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.9, 12]} />
          <meshStandardMaterial color="#1f5a55" roughness={0.6} metalness={0.2} />
        </mesh>
        {/* Pressure vessel */}
        <mesh position={[0.55, 0.84, -0.1]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 1.1, 14]} />
          <meshStandardMaterial color="#d8c9ae" roughness={0.8} />
        </mesh>
        <mesh position={[0.55, 1.44, -0.1]} castShadow>
          <sphereGeometry args={[0.34, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#d8c9ae" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
