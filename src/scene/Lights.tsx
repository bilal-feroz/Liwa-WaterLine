import type { FarmLayout } from './layout';

/** Low, warm sun with soft sky fill, as in the brief's cover illustration. */
export function Lights({ layout }: { layout: FarmLayout }) {
  const reach = Math.max(layout.halfX, layout.halfZ) + 30;

  return (
    <>
      {/* Bright sand throws a lot of light back up under the crowns. */}
      <hemisphereLight args={['#ffe9c7', '#a8683a', 1.15]} />
      <directionalLight
        color="#ffd6a0"
        intensity={2.6}
        position={[-34, 40, 30]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      >
        <orthographicCamera attach="shadow-camera" args={[-reach, reach, reach, -reach, 1, 200]} />
      </directionalLight>
    </>
  );
}
