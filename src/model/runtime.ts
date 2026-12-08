/**
 * How long the valve must stay open to deliver a per-palm volume to a block.
 */
export interface RuntimeInput {
  litresPerPalm: number;
  palms: number;
  /** Flow through the block's valve with its usual settings, L/min. */
  flowLpm: number;
}

export function valveRuntimeMinutes({ litresPerPalm, palms, flowLpm }: RuntimeInput): number {
  if (palms <= 0 || !Number.isInteger(palms)) {
    throw new RangeError(`Palm count must be a positive whole number, got ${palms}`);
  }
  if (flowLpm <= 0) {
    throw new RangeError(`Flow must be positive, got ${flowLpm} L/min`);
  }
  if (litresPerPalm < 0) {
    throw new RangeError(`Litres per palm cannot be negative, got ${litresPerPalm}`);
  }
  return (litresPerPalm * palms) / flowLpm;
}

/** The worker gets whole minutes. */
export const RUNTIME_STEP_MIN = 1;

export function roundRuntime(minutes: number, stepMin: number = RUNTIME_STEP_MIN): number {
  if (stepMin <= 0) throw new RangeError(`Rounding step must be positive, got ${stepMin}`);
  return Math.round(minutes / stepMin) * stepMin;
}
