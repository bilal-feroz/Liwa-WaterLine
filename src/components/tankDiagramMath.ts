import type { Waterline } from '../model/volume';

/**
 * Geometry for the flat tank diagram, in SVG units. The same rule as the 3D
 * tank: a 1 m² footprint, so one metre of height is 1,000 L.
 */
export const DIAGRAM = {
  width: 520,
  height: 400,
  /** y of the ground line. */
  ground: 350,
  /** Highest point anything is drawn at. */
  top: 46,
  /** x of the tank's centre line. */
  centre: 236,
  /** Lift of the slab above the water it was cut from. */
  slabGap: 16,
  /** Largest scale, so a short run does not fill the whole stage. */
  maxScale: 120,
} as const;

export const FIGURE_HEIGHT_M = 1.7;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TankDiagramLayout {
  /** SVG units per metre. */
  scale: number;
  tank: Box;
  water: Box | null;
  slab: Box | null;
  /** y of the plan line, when there is one. */
  planY: number | null;
  figure: Box;
  /** y of each whole 1,000 L, up to the top of the tank. */
  marks: number[];
}

export interface TankDiagramInput {
  waterline: Pick<Waterline, 'usualHeightM' | 'baseHeightM' | 'slabHeightM'>;
  /** Height of the revealed plan, metres. Null before the reveal. */
  planHeightM: number | null;
  /** False while a run plays: water past the usual run sits on the column instead of lifting. */
  lifted?: boolean;
  /** A height to leave room for, metres, so the drawing keeps its scale while a run fills it. */
  reserveHeightM?: number;
}

export function tankDiagramLayout({
  waterline,
  planHeightM,
  lifted = true,
  reserveHeightM = 0,
}: TankDiagramInput): TankDiagramLayout {
  const { usualHeightM, baseHeightM, slabHeightM } = waterline;
  const hasSlab = slabHeightM > 0;
  const gap = hasSlab && lifted ? DIAGRAM.slabGap : 0;

  // Everything that has to fit between the ground and the top of the drawing.
  const tallestM = Math.max(
    usualHeightM,
    baseHeightM + slabHeightM,
    planHeightM ?? 0,
    FIGURE_HEIGHT_M,
    reserveHeightM,
  );
  // Room for the lift is kept whether or not there is a slab, so the drawing
  // does not change size the moment the dial leaves the usual run.
  const room = DIAGRAM.ground - DIAGRAM.top - DIAGRAM.slabGap;
  const scale = Math.min(DIAGRAM.maxScale, room / tallestM);

  const width = scale; // one metre wide
  const x = DIAGRAM.centre - width / 2;
  const up = (metres: number) => DIAGRAM.ground - metres * scale;

  const tank: Box = { x, y: up(usualHeightM), width, height: usualHeightM * scale };

  const water: Box | null =
    baseHeightM > 0 ? { x, y: up(baseHeightM), width, height: baseHeightM * scale } : null;

  const slab: Box | null = hasSlab
    ? { x, y: up(baseHeightM + slabHeightM) - gap, width, height: slabHeightM * scale }
    : null;

  const figureHeight = FIGURE_HEIGHT_M * scale;
  const figureWidth = 0.4 * scale;
  const figure: Box = {
    x: x - 0.55 * scale - figureWidth,
    y: DIAGRAM.ground - figureHeight,
    width: figureWidth,
    height: figureHeight,
  };

  const marks: number[] = [];
  for (let metres = 1; metres < usualHeightM; metres += 1) marks.push(up(metres));

  return {
    scale,
    tank,
    water,
    slab,
    planY: planHeightM === null ? null : up(planHeightM),
    figure,
    marks,
  };
}
