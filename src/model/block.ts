/**
 * One valve-controlled block, mapped with the owner at the farm gate.
 * Everything downstream (plan, message, tank, receipt, log) reads this record.
 */
import type { Lang } from '../i18n/lang';

/** How the block's flow was established. */
export type FlowSource = 'meter' | 'timed-fill' | 'estimate';

/** Where the ground-cover fraction came from. */
export type CoverSource = 'field-sample' | 'high-res-imagery' | 'sentinel-2-cue';

export type Drainage = 'free' | 'slow' | 'unknown';

export interface Block {
  id: string;
  name: string;
  /** The block's name as the operator would read it, per message language. */
  localName?: Partial<Record<Lang, string>>;
  /** Palms watered by this valve. */
  palms: number;
  rowSpacingM: number;
  palmSpacingM: number;

  /** Flow with the usual valve settings, L/min. */
  flowLpm: number;
  flowSource: FlowSource;
  /** ISO date of the last flow check, or null if never checked. */
  flowCheckedOn: string | null;

  /** Fraction of the block shaded by palm crowns, 0 to 1. */
  groundCover: number;
  coverSource: CoverSource;

  /** The run the operator does today, before any advice. */
  usualMinutes: number;
  runsPerDay: number;

  /** Well-water salinity (ECw), dS/m. Null when no reading exists. */
  wellEcDsM: number | null;
  /** Soil saturation-extract salinity (ECe), dS/m. A different measurement from ECw. */
  soilEceDsM: number | null;
  drainage: Drainage;

  /** True for storyboard values that were not measured on a farm. */
  synthetic: boolean;
}

export function areaPerPalmM2(block: Pick<Block, 'rowSpacingM' | 'palmSpacingM'>): number {
  return block.rowSpacingM * block.palmSpacingM;
}
