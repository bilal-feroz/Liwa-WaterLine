import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Vector3, type Group } from 'three';
import { labelElement, type AnchorId } from './anchors';
import type { Vec3 } from './layout';

/**
 * An invisible point in the scene that carries a DOM label with it.
 * Place it inside any group: it follows that group's animation.
 */
export function Anchor({ id, position }: { id: AnchorId; position?: Vec3 }) {
  const node = useRef<Group>(null);
  const point = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }) => {
    const element = labelElement(id);
    if (!element || !node.current) return;

    node.current.getWorldPosition(point).project(camera);
    // Outside the depth range means behind the camera or past the far plane.
    if (point.z < -1 || point.z > 1) {
      element.style.visibility = 'hidden';
      return;
    }
    const x = (point.x * 0.5 + 0.5) * size.width;
    const y = (-point.y * 0.5 + 0.5) * size.height;
    element.style.visibility = 'visible';
    element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  });

  return <group ref={node} position={position} />;
}
