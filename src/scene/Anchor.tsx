import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Vector3, type Group } from 'three';
import { labelElement, type AnchorId } from './anchors';
import { fitNote } from './labelFit';
import type { Vec3 } from './layout';

interface AnchorProps {
  id: AnchorId;
  position?: Vec3;
  /**
   * For a note that stands this many pixels above its point: keep the whole
   * of it in view, sliding it in from the edges and down from the top.
   */
  fitAbove?: number;
}

/**
 * An invisible point in the scene that carries a DOM label with it.
 * Place it inside any group: it follows that group's animation.
 */
export function Anchor({ id, position, fitAbove }: AnchorProps) {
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
    let x = (point.x * 0.5 + 0.5) * size.width;
    let y = (-point.y * 0.5 + 0.5) * size.height;
    const note = fitAbove === undefined ? null : (element.firstElementChild as HTMLElement | null);
    if (note) {
      [x, y] = fitNote(x, y, { width: note.offsetWidth, height: note.offsetHeight }, size, fitAbove);
    }
    element.style.visibility = 'visible';
    element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  });

  return <group ref={node} position={position} />;
}
