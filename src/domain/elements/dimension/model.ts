import { z } from "zod";

const finite = z.number().finite();
const point = z.object({ x: finite, y: finite }).strict();

/** Dimension line terminators of building drawings; the oblique stroke is the usual one. */
export const DIMENSION_TERMINATORS = ["slash", "dot", "circle", "arrow", "cross"] as const;
export type DimensionTerminator = (typeof DIMENSION_TERMINATORS)[number];
export const DIMENSION_TERMINATOR_LABELS: Record<DimensionTerminator, string> = {
  slash: "Schrägstrich",
  dot: "Punkt",
  circle: "Kreis",
  arrow: "Pfeil",
  cross: "Kreuz",
};
/** Figures: below 1 m in cm, from 1 m in m, half cm as superscript 5 (building practice);
 * or all in m, or all in cm. */
export const DIMENSION_UNITS = ["m-cm", "m", "cm"] as const;
export type DimensionUnits = (typeof DIMENSION_UNITS)[number];
export const DIMENSION_UNIT_LABELS: Record<DimensionUnits, string> = {
  "m-cm": "m / cm (hochgestellte 5)",
  m: "Meter",
  cm: "Zentimeter",
};
/** Extension lines: a fixed length in paper millimetres on the building's side of the
 * dimension line, or "point": up to the measured point (user decision 11.11.2026). */
export const DIMENSION_EXTENSIONS = [2, 3, 4, 5, 8, "point"] as const;
export type DimensionExtension = number | "point";
export const DIMENSION_STYLE_DEFAULTS = {
  terminator: "slash",
  units: "m-cm",
  textSize: 2.5,
  extension: 4,
} as const satisfies {
  terminator: DimensionTerminator;
  units: DimensionUnits;
  textSize: number;
  extension: DimensionExtension;
};
type Point = { x: number; y: number };
export type DimensionOrientation = "horizontal" | "vertical";
type Chain = { orientation: DimensionOrientation; points: readonly Point[] };

/**
 * Dimension chain (schema 38, docs/MASSKETTE.md, L12): a 2D annotation of the plan. The user
 * picks the direction, clicks the position of the dimension line first and then the measured
 * points (snapped like every plan point). Points are stored as plain plan coordinates; the
 * chain does not follow later model edits (user decision 31.10.2026).
 * `offset`: y of a horizontal line, x of a vertical line.
 */
const dimensionObject = z
  .object({
    id: z.string().trim().min(1),
    layerId: z.string().trim().min(1),
    orientation: z.enum(["horizontal", "vertical"]),
    offset: finite,
    points: z.array(point).min(2).max(1000),
    // Display (docs/MASSKETTE.md, Darstellung): optional, absent = building drawing defaults.
    terminator: z.enum(DIMENSION_TERMINATORS).optional(),
    units: z.enum(DIMENSION_UNITS).optional(),
    /** Figure height in paper millimetres. */
    textSize: finite.min(1).max(10).optional(),
    /** Extension line length in paper millimetres, or "point"; absent = 4 mm. */
    extension: z.union([finite.min(1).max(50), z.literal("point")]).optional(),
  })
  .strict();
const measures = [
  (d: Chain) => dimensionValues(d).some((v) => v > 0),
  "Eine Maßkette braucht mindestens zwei verschiedene Punkte in ihrer Richtung.",
] as const;
/** Chains up to schema 70 and of drawings and layouts: no automatic marker. */
export const dimensionV38Schema = dimensionObject.refine(...measures);

/** Sides of the building an automatic chain measures; the plan's y axis points up. */
export const AUTO_DIMENSION_SIDES = ["bottom", "top", "left", "right"] as const;
export type AutoDimensionSide = (typeof AUTO_DIMENSION_SIDES)[number];
/** The chains of the dimensioning rule, from the building outwards (docs/AUTO_BEMASSUNG.md). */
export const AUTO_DIMENSION_CHAINS = ["projections", "openings", "walls", "overall"] as const;
export type AutoDimensionChain = (typeof AUTO_DIMENSION_CHAINS)[number];

const unique = (list: readonly string[]) => new Set(list).size === list.length;
/**
 * Dimensioning rule of a project (schema 72, docs/AUTO_BEMASSUNG.md, Bemaßungsvorlage): which
 * chains in which order from the building outwards, on which sides, how far apart on paper,
 * and how the automatic chains look. Absent display values mean the chain defaults.
 */
export const autoDimensionRuleSchema = z
  .object({
    chains: z.array(z.enum(AUTO_DIMENSION_CHAINS)).min(1).max(AUTO_DIMENSION_CHAINS.length),
    sides: z.array(z.enum(AUTO_DIMENSION_SIDES)).min(1).max(AUTO_DIMENSION_SIDES.length),
    /** Distance of the first chain from the outermost wall face, in paper millimetres. */
    firstOffsetMm: finite.min(5).max(100),
    /** Distance between chains, in paper millimetres. */
    spacingMm: finite.min(3).max(50),
    terminator: z.enum(DIMENSION_TERMINATORS).optional(),
    units: z.enum(DIMENSION_UNITS).optional(),
    textSize: finite.min(1).max(10).optional(),
    extension: z.union([finite.min(1).max(50), z.literal("point")]).optional(),
  })
  .strict()
  .refine((r) => unique(r.chains) && unique(r.sides), "Jede Kette und jede Seite nur einmal.");
export type AutoDimensionRule = z.infer<typeof autoDimensionRuleSchema>;
/** The rule of a project without its own: all four chains on all four sides. */
export const AUTO_DIMENSION_RULE: AutoDimensionRule = {
  chains: [...AUTO_DIMENSION_CHAINS],
  sides: [...AUTO_DIMENSION_SIDES],
  firstOffsetMm: 15,
  spacingMm: 8,
};

/**
 * Schema 73 (docs/AUTO_BEMASSUNG.md, PR-D1): the user's correction of the Kubatur of one storey.
 * `excluded` walls do not count as the building's hull; of `included` walls the face on the
 * given side is dimensioned in addition. Ids of walls that no longer exist are ignored.
 */
export const dimensionWallsSchema = z
  .object({
    excluded: z.array(z.string().min(1)).min(1).max(5000).optional(),
    included: z
      .array(z.object({ wallId: z.string().min(1), side: z.enum(AUTO_DIMENSION_SIDES) }).strict())
      .min(1)
      .max(5000)
      .optional(),
  })
  .strict();
export type DimensionWalls = z.infer<typeof dimensionWallsSchema>;

/**
 * Schema 71 (docs/AUTO_BEMASSUNG.md): a chain made by "Gebäude bemaßen" carries `auto` with its
 * side and its place in the rule. Dimensioning again replaces exactly the chains that carry
 * it; a chain the user edits by hand loses it and is kept from then on.
 */
export const dimensionSchema = dimensionObject
  .extend({
    auto: z
      .object({ side: z.enum(AUTO_DIMENSION_SIDES), chain: z.enum(AUTO_DIMENSION_CHAINS) })
      .strict()
      .optional(),
  })
  .refine(...measures);
export type Dimension = z.infer<typeof dimensionSchema>;

/** Position of a point along the chain (x for horizontal, y for vertical). */
function along(orientation: DimensionOrientation, p: Point): number {
  return orientation === "horizontal" ? p.x : p.y;
}

/** Sorted distinct positions along the chain; points at the same position count once. */
export function dimensionStations(d: Chain): number[] {
  const sorted = d.points.map((p) => along(d.orientation, p)).sort((a, b) => a - b);
  return sorted.filter((v, i) => i === 0 || v - sorted[i - 1]! > 1e-9);
}

/** The measured lengths between neighbouring stations, in metres. */
export function dimensionValues(d: Chain): number[] {
  const stations = dimensionStations(d);
  return stations.slice(1).map((v, i) => v - stations[i]!);
}

/**
 * Plan geometry of a chain: the dimension line over all stations, one extension line from each
 * measured point to the line, a tick at every station and the value text in the middle of
 * each segment. Pure geometry; the renderer chooses sizes and styles.
 */
export function dimensionLayout(d: Chain & { offset: number }) {
  const stations = dimensionStations(d);
  const at = (s: number): Point =>
    d.orientation === "horizontal" ? { x: s, y: d.offset } : { x: d.offset, y: s };
  return {
    line: { start: at(stations[0]!), end: at(stations.at(-1)!) },
    extensions: d.points.map((p) => ({ start: { ...p }, end: at(along(d.orientation, p)) })),
    ticks: stations.map(at),
    segments: stations.slice(1).map((s, i) => ({
      value: s - stations[i]!,
      centre: at((s + stations[i]!) / 2),
    })),
  };
}

/**
 * Where an extension line starts (docs/MASSKETTE.md, Hilfslinie): `length` metres before the
 * dimension line on the side of the measured point, so stacked chains do not run through each
 * other; at the measured point itself when that is nearer, or with `length` null.
 */
export function dimensionExtensionStart(
  extension: { start: Point; end: Point },
  length: number | null,
): Point {
  const dx = extension.start.x - extension.end.x,
    dy = extension.start.y - extension.end.y;
  const distance = Math.hypot(dx, dy);
  if (length === null || distance <= length) return { ...extension.start };
  return {
    x: extension.end.x + (dx / distance) * length,
    y: extension.end.y + (dy / distance) * length,
  };
}

/**
 * Dimension figure split into main part and superscript (building drawing practice): with
 * "m-cm" below 1 m in centimetres (36⁵ = 36,5 cm), from 1 m in metres with two decimals
 * (2,01⁵ = 2,015 m); values are rounded to half centimetres. "m" gives metres with three
 * decimals where needed, "cm" centimetres with the superscript 5.
 */
export function dimensionFigure(
  metres: number,
  units: DimensionUnits = "m-cm",
): { main: string; sup: string } {
  const de = (value: number, digits: number) =>
    value.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (units === "m") {
    const mm = Math.round(metres * 1000);
    return { main: de(mm / 1000, mm % 10 === 0 ? 2 : 3), sup: "" };
  }
  const halfCm = Math.round(metres * 200);
  const half = halfCm % 2 === 1 ? "5" : "";
  const cm = Math.floor(halfCm / 2);
  if (units === "cm" || metres < 1) return { main: de(cm, 0), sup: half };
  return { main: de(cm / 100, 2), sup: half };
}

/**
 * Whether a figure has room over its segment (docs/AUTO_BEMASSUNG.md, PR-M3): a character is
 * about 0,6 of the figure height wide, the small superscript less, plus a little air. A figure without room is written on the other side of the dimension line, so
 * the figures of short measures (thin walls, narrow piers) do not run into their neighbours.
 */
export function dimensionFigureFits(
  length: number,
  figure: { main: string; sup: string },
  textHeight: number,
): boolean {
  const characters = figure.main.length + figure.sup.length * 0.6 + 0.3;
  return length >= characters * 0.6 * textHeight;
}

/** Plain text of a figure (menus, lists): superscript 5 as the character ⁵. */
export function formatDimension(metres: number, units: DimensionUnits = "m-cm"): string {
  const { main, sup } = dimensionFigure(metres, units);
  return main + (sup ? "⁵" : "");
}

/**
 * Index of the measured point a click means (docs/MASSKETTE.md, M3): nearest to the click, at
 * the point itself or at the end of its extension line on the dimension line. Null when none
 * lies within `tolerance` metres.
 */
export function dimensionPointAt(
  d: Chain & { offset: number },
  click: Point,
  tolerance: number,
): number | null {
  let best: { index: number; distance: number } | null = null;
  d.points.forEach((p, index) => {
    const foot = d.orientation === "horizontal" ? { x: p.x, y: d.offset } : { x: d.offset, y: p.y };
    const distance = Math.min(
      Math.hypot(click.x - p.x, click.y - p.y),
      Math.hypot(click.x - foot.x, click.y - foot.y),
    );
    if (distance <= tolerance && (!best || distance < best.distance)) best = { index, distance };
  });
  return best === null ? null : (best as { index: number }).index;
}
