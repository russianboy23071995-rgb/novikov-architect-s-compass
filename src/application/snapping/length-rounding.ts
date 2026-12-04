import type { Point2 } from "../../geometry/primitives/point.ts";
import type { SnapCandidate } from "../../constraints/snapping/engine.ts";

/**
 * Rounding of drawn lengths (docs/ZAHLEN_RUNDUNG.md, ZR1): the distance from the last placed
 * point is rounded to the step, the direction stays. 0.005 is the architect's 5 mm step
 * (3,885 instead of 3,8837).
 */
export const LENGTH_STEPS = [0, 0.001, 0.005, 0.01] as const;
export type LengthStep = (typeof LENGTH_STEPS)[number];
export const LENGTH_STEP_LABELS: Record<LengthStep, string> = {
  0: "Aus",
  0.001: "1 mm",
  0.005: "5 mm (Architektur)",
  0.01: "1 cm",
};

/** Guides whose line runs through the origin: rounding along it keeps the point on the guide. */
const GUIDES = new Set<SnapCandidate["kind"]>([
  "horizontal",
  "vertical",
  "parallel",
  "extension",
  "perpendicular",
  "angle",
]);

const near = (a: Point2, b: Point2) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;

/**
 * Whether a snapped point may be rounded: a free point, or one on a guide through the origin.
 * A corner, end, middle, intersection or grid point stays exact.
 */
export function lengthRoundable(candidate: SnapCandidate | null, origin: Point2): boolean {
  if (!candidate) return true;
  if (!GUIDES.has(candidate.kind)) return false;
  return !candidate.guideOrigin || near(candidate.guideOrigin, origin);
}

/** `point` moved along origin→point so that its distance from `origin` is a multiple of `step`. */
export function roundLengthFrom(origin: Point2, point: Point2, step: number): Point2 {
  if (!(step > 0)) return point;
  const dx = point.x - origin.x,
    dy = point.y - origin.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-12) return point;
  // toFixed: 0.005 × 777 must give 3.885, not 3.8850000000000002.
  const rounded = Number((Math.round(length / step) * step).toFixed(9));
  if (rounded <= 0) return point;
  const k = rounded / length;
  const x = origin.x + dx * k,
    y = origin.y + dy * k;
  // An axis-parallel direction stays exactly on its axis.
  return { x: dx === 0 ? origin.x : x, y: dy === 0 ? origin.y : y };
}

/** The snap result with its length rounded, where `lengthRoundable` allows it. */
export function roundSnapLength<T extends { point: Point2; candidate: SnapCandidate | null }>(
  result: T,
  origin: Point2 | null,
  step: number | null | undefined,
): T {
  if (!origin || !step || !lengthRoundable(result.candidate, origin)) return result;
  const point = roundLengthFrom(origin, result.point, step);
  if (point === result.point) return result;
  return {
    ...result,
    point,
    candidate: result.candidate ? { ...result.candidate, worldPoint: point } : null,
  };
}
