import type { CoverSource, Drainage, FlowSource } from './block';
import type { RunStatus, VolumeSource } from './pumpLog';
import type { CheckId } from './review';

/** Plain-language names for the record's coded values. */
export const FLOW_SOURCE_LABEL: Record<FlowSource, string> = {
  meter: 'meter reading',
  'timed-fill': 'timed fill at the valve',
  estimate: 'estimate, not yet checked',
};

export const COVER_SOURCE_LABEL: Record<CoverSource, string> = {
  'field-sample': 'field sample',
  'high-res-imagery': 'dated high-resolution imagery',
  'sentinel-2-cue': 'Sentinel-2 cue, not yet checked',
};

export const DRAINAGE_LABEL: Record<Drainage, string> = {
  free: 'drains freely',
  slow: 'drains slowly',
  unknown: 'not yet checked',
};

export const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  logged: 'Logged',
  'as-planned': 'Ran as planned',
  changed: 'Changed',
  missed: 'No run',
};

export const VOLUME_SOURCE_LABEL: Record<VolumeSource, string> = {
  meter: 'meter',
  'runtime-x-flow': 'runtime × flow (estimate)',
};

export const CHECK_LABEL: Record<CheckId, { title: string; detail: string }> = {
  'well-reading': {
    title: 'Well reading missing',
    detail: 'Take a dated salinity reading of the well water (ECw) before any cut.',
  },
  drainage: {
    title: 'Drainage not checked',
    detail: 'Check how the block drains. Salt needs somewhere to go before water is reduced.',
  },
  coverage: {
    title: 'Dry palms reported',
    detail: 'On the last run the operator said the water did not reach every palm. Check the basins and the valve before any cut.',
  },
  'soil-reading': {
    title: 'No soil reading',
    detail: 'A well reading is not a soil reading. Take a soil salinity sample (ECe) when possible.',
  },
  flow: {
    title: 'Flow is an estimate',
    detail: 'Measure the block’s flow under its usual valve settings and repeat the check.',
  },
};
