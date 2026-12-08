import { TorusGeometry } from 'three';
import { ball, box, tube, type Part } from './assemble';

/** Standing height of the figure beside the tank, metres. */
export const FIGURE_HEIGHT_M = 1.7;

const ROBE = '#f1ece1';
const ROBE_SHADE = '#ddd5c5';
const SKIN = '#b8845a';

/**
 * A farm worker in a kandura, standing exactly 1.70 m tall. The figure is the
 * only thing that tells the eye how big 600 litres is, so the parts are sized
 * from the top down and must add up.
 */
export function figureParts(): Part[] {
  const headRadius = 0.105;
  const clothRadius = 0.118;
  const clothSquash = 0.84;
  // The headcloth is the top of the figure: work down from 1.70 m.
  const clothY = FIGURE_HEIGHT_M - clothRadius * clothSquash;
  const headY = clothY - 0.03;
  const shoulderY = headY - headRadius - 0.075;

  return [
    // Sandals
    box([0.09, 0.03, 0.24], '#4a3524', [-0.08, 0.015, 0.03]),
    box([0.09, 0.03, 0.24], '#4a3524', [0.08, 0.015, 0.03]),

    // The robe, a little wider at the hem, and its shoulders
    tube([0.155, 0.2], shoulderY - 0.05, ROBE, [0, (shoulderY + 0.05) / 2, 0], undefined, 14),
    ball(0.17, ROBE, [0, shoulderY - 0.02, 0], [1.3, 0.42, 0.8]),
    box([0.012, 0.3, 0.012], ROBE_SHADE, [0, shoulderY - 0.2, 0.158]),

    // Arms at the sides
    tube([0.05, 0.043], 0.62, ROBE, [-0.232, shoulderY - 0.34, 0], [0, 0, -0.09], 8),
    tube([0.05, 0.043], 0.62, ROBE, [0.232, shoulderY - 0.34, 0], [0, 0, 0.09], 8),
    ball(0.045, SKIN, [-0.262, shoulderY - 0.68, 0]),
    ball(0.045, SKIN, [0.262, shoulderY - 0.68, 0]),

    // Neck and head
    tube(0.05, 0.09, SKIN, [0, shoulderY + 0.035, 0], undefined, 8),
    ball(headRadius, SKIN, [0, headY, 0.012]),

    // Headcloth, held by its cord and falling to the shoulders behind
    ball(clothRadius, ROBE, [0, clothY, 0], [1, clothSquash, 1]),
    box([0.25, 0.3, 0.05], ROBE, [0, headY - 0.13, -0.085], [0.12, 0, 0]),
    { geometry: new TorusGeometry(0.098, 0.013, 6, 18), color: '#1c1c1c', position: [0, clothY + 0.045, 0], rotation: [Math.PI / 2, 0, 0] },
  ];
}
