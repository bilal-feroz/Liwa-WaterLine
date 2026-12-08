import { TorusGeometry } from 'three';
import { ALONG_X, ALONG_Z, ball, box, tube, type Part } from './assemble';
import type { Vec3 } from './layout';
import { DISCHARGE_M, PIPE } from './network';

/**
 * The pump station, in metres from the middle of its pad: a borehole with a
 * vertical motor standing on it, and a discharge line that runs through a
 * check valve, a meter and a gate valve before it goes underground.
 */
const CONCRETE = '#b6ab95';
const STEEL = '#5b686c';
const TEAL = '#2a8a80';
const TEAL_DARK = '#1f6a63';
const DARK = '#232c2b';
const RED = '#c2412d';
const CABINET = '#d8d2c2';
const DIAL = '#efe9da';

/** Height of the discharge pipe's centre line. */
export const DISCHARGE_Y = 0.92;
/** The borehole sits behind the middle of the pad. */
export const WELL_Z = -0.45;
/** Where the motor's feet stand, on top of the open frame over the pump head. */
export const MOTOR_BASE: Vec3 = [0, 1.43, WELL_Z];
export const COUPLING_AT: Vec3 = [0, 1.3, WELL_Z];
export const CABINET_AT: Vec3 = [1.05, 1.5, -0.7];
export const LAMP_AT: Vec3 = [1.05, 1.96, -0.66];
/** Total height of the station, for the box that catches clicks. */
export const STATION_HEIGHT_M = 2.45;

/** Everything bolted down: pad, wellhead, discharge line and control cabinet. */
export function stationParts(): Part[] {
  const y = DISCHARGE_Y;
  const posts: Part[] = [];
  for (const dx of [-0.17, 0.17]) {
    for (const dz of [-0.17, 0.17]) posts.push(box([0.04, 0.28, 0.04], DARK, [dx, 1.29, WELL_Z + dz]));
  }

  return [
    box([2.9, 0.18, 2.5], CONCRETE, [0.15, 0.09, 0.05]),

    // Borehole and pump head
    tube(0.17, 0.52, STEEL, [0, 0.44, WELL_Z], undefined, 16),
    tube(0.27, 0.06, DARK, [0, 0.7, WELL_Z], undefined, 16),
    box([0.52, 0.42, 0.52], TEAL, [0, y, WELL_Z]),
    tube(0.3, 0.05, DARK, [0, 1.155, WELL_Z], undefined, 16),
    ...posts,
    tube(0.3, 0.04, DARK, [0, 1.43, WELL_Z], undefined, 16),

    // Discharge line, front of the head to the edge of the pad
    tube(PIPE.main, DISCHARGE_M - WELL_Z - 0.26, STEEL, [0, y, (DISCHARGE_M + WELL_Z + 0.26) / 2], ALONG_Z),
    tube(0.12, 0.2, TEAL_DARK, [0, y, 0], ALONG_Z, 14),
    tube(0.145, 0.03, DARK, [0, y, -0.115], ALONG_Z, 14),
    tube(0.145, 0.03, DARK, [0, y, 0.115], ALONG_Z, 14),

    // Flow meter with its dial facing up
    box([0.24, 0.22, 0.26], '#2b4f6a', [0, y + 0.02, 0.36]),
    tube(0.085, 0.03, DIAL, [0, y + 0.145, 0.36], undefined, 16),
    tube(0.095, 0.02, DARK, [0, y + 0.13, 0.36], undefined, 16),

    // Gate valve and its handwheel
    tube(0.11, 0.18, TEAL_DARK, [0, y, 0.72], ALONG_Z, 14),
    tube(0.022, 0.34, STEEL, [0, y + 0.24, 0.72], undefined, 8),
    { geometry: new TorusGeometry(0.125, 0.018, 8, 22), color: RED, position: [0, y + 0.4, 0.72], rotation: [Math.PI / 2, 0, 0] },
    box([0.25, 0.016, 0.022], RED, [0, y + 0.4, 0.72]),
    box([0.022, 0.016, 0.25], RED, [0, y + 0.4, 0.72]),

    // Pressure gauge
    tube(0.012, 0.17, STEEL, [0, y + 0.15, 0.2], undefined, 6),
    tube(0.078, 0.04, DARK, [0, y + 0.3, 0.2], ALONG_X, 16),
    tube(0.066, 0.046, DIAL, [0, y + 0.3, 0.2], ALONG_X, 16),

    // Down into the ground
    ball(0.1, STEEL, [0, y, DISCHARGE_M]),
    tube(PIPE.main, y, STEEL, [0, y / 2, DISCHARGE_M]),

    // Control cabinet on its post, with a hood against the sun
    box([0.07, 1.25, 0.07], STEEL, [CABINET_AT[0], 0.8, CABINET_AT[2]]),
    box([0.52, 0.66, 0.22], CABINET, CABINET_AT),
    box([0.44, 0.56, 0.012], '#c4bead', [CABINET_AT[0], CABINET_AT[1], CABINET_AT[2] + 0.112]),
    box([0.05, 0.12, 0.02], DARK, [CABINET_AT[0] + 0.15, CABINET_AT[1], CABINET_AT[2] + 0.125]),
    box([0.64, 0.04, 0.36], STEEL, [CABINET_AT[0], 1.87, CABINET_AT[2] + 0.04]),
    tube(0.045, 0.05, DARK, [LAMP_AT[0], 1.915, LAMP_AT[2]], undefined, 10),
    // Cable from the cabinet to the motor
    box([0.03, 0.03, 0.3], DARK, [CABINET_AT[0], 1.2, CABINET_AT[2] + 0.1]),
  ];
}

/** The motor, built around its own base so it can be shaken as one piece. */
export function motorParts(): Part[] {
  const fins: Part[] = [];
  for (let i = 0; i < 6; i += 1) fins.push(tube(0.288, 0.026, TEAL_DARK, [0, 0.1 + i * 0.1, 0], undefined, 18));

  return [
    tube(0.26, 0.7, TEAL, [0, 0.35, 0], undefined, 18),
    ...fins,
    tube([0.2, 0.275], 0.15, DARK, [0, 0.775, 0], undefined, 18),
    box([0.2, 0.2, 0.14], DARK, [0.31, 0.4, 0]),
    box([0.17, 0.09, 0.012], CABINET, [0, 0.46, 0.262]),
    { geometry: new TorusGeometry(0.05, 0.012, 6, 12), color: STEEL, position: [0, 0.89, 0] },
  ];
}

/** The shaft coupling between motor and pump: six-sided, with a key, so its spin shows. */
export function couplingParts(): Part[] {
  return [
    tube(0.075, 0.2, STEEL, [0, 0, 0], undefined, 6),
    box([0.05, 0.05, 0.06], '#d9a441', [0.075, 0, 0]),
  ];
}
