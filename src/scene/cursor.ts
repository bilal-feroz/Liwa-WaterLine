import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';

/**
 * Handlers that turn the cursor into a pointing hand over something in the
 * scene that can be pressed. Away from those the canvas shows its own cursor,
 * the hand that grabs the view.
 */
export function useHoverCursor() {
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(
    () => () => {
      canvas.style.cursor = '';
    },
    [canvas],
  );

  return useMemo(
    () => ({
      onPointerOver: () => {
        canvas.style.cursor = 'pointer';
      },
      onPointerOut: () => {
        canvas.style.cursor = '';
      },
    }),
    [canvas],
  );
}

/** A press that moved this far, in pixels, was a drag of the view and not a click. */
export const CLICK_SLOP_PX = 5;
