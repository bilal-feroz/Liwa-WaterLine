import type { Block } from '../model/block';

/**
 * Block A from the concept brief. Every value here is a synthetic example for
 * the storyboard. Replace it with the pilot block's measured record before any
 * real message is sent.
 */
export const BLOCK_A: Block = {
  id: 'block-a',
  name: 'Block A',
  localName: { ar: 'القطاع أ', ur: 'بلاک اے' },
  palms: 20,
  rowSpacingM: 8,
  palmSpacingM: 8,

  flowLpm: 60,
  flowSource: 'timed-fill',
  flowCheckedOn: null,

  groundCover: 0.5,
  coverSource: 'field-sample',

  usualMinutes: 50,
  runsPerDay: 1,

  wellEcDsM: 8,
  soilEceDsM: 6,
  drainage: 'free',

  synthetic: true,
};
