import { describe, expect, it } from 'vitest';
import { assemble } from './assemble';
import { DISCHARGE_M, PIPE } from './network';
import {
  CABINET_AT,
  couplingParts,
  DISCHARGE_Y,
  LAMP_AT,
  MOTOR_BASE,
  motorParts,
  STATION_HEIGHT_M,
  stationParts,
} from './pumpParts';

const bounds = (geometry: ReturnType<typeof assemble>) => {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
};

describe('the pump station', () => {
  const station = bounds(assemble(stationParts()));
  const motor = bounds(assemble(motorParts()));

  it('stands on the ground', () => {
    expect(station.min.y).toBeCloseTo(0, 6);
  });

  it('sends its discharge into the ground where the buried pipe starts', () => {
    // The drop pipe is the part of the station farthest forward, bar the pad.
    expect(station.max.z).toBeGreaterThanOrEqual(DISCHARGE_M + PIPE.main - 1e-6);
    expect(DISCHARGE_Y).toBeGreaterThan(0.5);
  });

  it('seats the motor on the frame above the pump head', () => {
    expect(motor.min.y).toBeCloseTo(0, 6);
    expect(MOTOR_BASE[1]).toBeGreaterThan(DISCHARGE_Y);
  });

  it('fits inside the height its click target allows', () => {
    expect(MOTOR_BASE[1] + motor.max.y).toBeLessThanOrEqual(STATION_HEIGHT_M);
    expect(LAMP_AT[1]).toBeLessThan(STATION_HEIGHT_M);
  });

  it('puts the lamp on top of the cabinet, where it can be seen from the dunes', () => {
    expect(LAMP_AT[1]).toBeGreaterThan(CABINET_AT[1] + 0.33);
    expect(Math.abs(LAMP_AT[0] - CABINET_AT[0])).toBeLessThan(0.3);
  });

  it('gives the shaft coupling a key so its spin shows', () => {
    const coupling = bounds(assemble(couplingParts()));
    expect(coupling.max.x).toBeGreaterThan(-coupling.min.x);
  });
});
