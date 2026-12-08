import type { Block } from '../model/block';

/**
 * Where everything stands in the scene, in metres. The farm is laid out from
 * the block record, so the orchard on screen has the recorded number of palms
 * at the recorded spacing, and crowns sized to the recorded ground cover.
 */
export type Vec3 = [x: number, y: number, z: number];

export interface PalmSite {
  x: number;
  z: number;
  /** Stable per-palm seed for size and colour variation. */
  seed: number;
}

export interface FarmLayout {
  palms: PalmSite[];
  /** X position of each palm column, where the drip lines run. */
  columns: number[];
  rows: number;
  /** Half extents of the farmed ground, margin included. */
  halfX: number;
  halfZ: number;
  /** Crown radius that shades the recorded fraction of the block. */
  crownRadius: number;
  tank: Vec3;
  figure: Vec3;
  pump: Vec3;
  /** Flat, worked ground: the block and the yard beside it. Dunes start past its edge. */
  pad: Bounds;
  /** The farmyard east of the block. */
  yard: { house: Vec3; shelter: Vec3; pickup: Vec3; gate: Vec3 };
  /** How far the modelled desert runs from the middle of the pad, metres. */
  reach: number;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Enough to read as an orchard without drowning a phone. */
export const MAX_DRAWN_PALMS = 160;

const FARM_MARGIN_M = 7;
const PAD_EDGE_M = 3;
/** Room beside the block for the pump room, the shelter and the pickup. */
const YARD_WIDTH_M = 24;
const FRONT_APRON_M = 9;
const DESERT_REACH_M = 430;

type LayoutInput = Pick<Block, 'palms' | 'rowSpacingM' | 'palmSpacingM' | 'groundCover'>;

export function farmLayout({ palms, rowSpacingM, palmSpacingM, groundCover }: LayoutInput): FarmLayout {
  const count = Math.min(Math.max(1, Math.floor(palms)), MAX_DRAWN_PALMS);
  // Slightly deeper than wide, like the 4 × 5 block in the brief.
  const columnCount = Math.max(1, Math.round(Math.sqrt(count / 1.25)));
  const rows = Math.ceil(count / columnCount);

  const columns = Array.from(
    { length: columnCount },
    (_, c) => (c - (columnCount - 1) / 2) * rowSpacingM,
  );

  const sites: PalmSite[] = [];
  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / columnCount);
    const column = i % columnCount;
    sites.push({
      x: columns[column] ?? 0,
      // Fill from the front so an incomplete row ends up at the back.
      z: ((rows - 1) / 2 - row) * palmSpacingM,
      seed: i + 1,
    });
  }

  const halfX = ((columnCount - 1) / 2) * rowSpacingM + FARM_MARGIN_M;
  const halfZ = ((rows - 1) / 2) * palmSpacingM + FARM_MARGIN_M;

  const areaPerPalm = rowSpacingM * palmSpacingM;
  const shadedRadius = Math.sqrt((groundCover * areaPerPalm) / Math.PI);
  const crownRadius = Math.min(
    Math.max(shadedRadius, 1.2),
    Math.min(rowSpacingM, palmSpacingM) * 0.6,
  );

  const tank: Vec3 = [halfX - 3.5, 0, halfZ - 3.5];

  return {
    palms: sites,
    columns,
    rows,
    halfX,
    halfZ,
    crownRadius,
    tank,
    figure: [tank[0] - 1.45, 0, tank[2] + 0.15],
    // Just outside the block, where the tank shot sees it beside the glass.
    pump: [halfX + 1.6, 0, halfZ - 10.5],
    pad: {
      minX: -halfX - PAD_EDGE_M,
      maxX: halfX + YARD_WIDTH_M,
      minZ: -halfZ - PAD_EDGE_M,
      maxZ: halfZ + FRONT_APRON_M,
    },
    yard: {
      house: [halfX + 13, 0, halfZ - 26],
      shelter: [halfX + 13, 0, halfZ - 15],
      pickup: [halfX + 9, 0, halfZ - 3],
      gate: [halfX + YARD_WIDTH_M, 0, halfZ - 8],
    },
    reach: DESERT_REACH_M,
  };
}
