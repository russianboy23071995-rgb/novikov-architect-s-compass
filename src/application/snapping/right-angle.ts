import type { Point2 } from "../../geometry/primitives/point.ts";
import type { SnapCandidate } from "../../constraints/snapping/engine.ts";

/**
 * Catch of almost right angles while drawing (docs/ZAHLEN_RUNDUNG.md, ZR4; WoFlV task W1): a
 * free point whose direction from the last point lies within the tolerance of 0°, 90°, 180° or
 * 270° to a reference direction (the previous wall, the first wall of the run, the plan axes)
 * is turned about the last point onto the exact angle. The length stays. A slanting wall on
 * purpose (87°) lies outside every tolerance and stays as drawn.
 */
export const RIGHT_ANGLE_TOLERANCES = [0, 0.05, 0.1, 0.5] as const;
export type RightAngleTolerance = (typeof RIGHT_ANGLE_TOLERANCES)[number];
export const RIGHT_ANGLE_TOLERANCE_LABELS: Record<RightAngleTolerance, string> = {
  0: "Aus",
  0.05: "± 0,05°",
  0.1: "± 0,1°",
  0.5: "± 0,5°",
};

const QUARTER = Math.PI / 2;
const AXIS: Point2 = { x: 1, y: 0 };

/** Signed deviation (radians) of `angle` from the nearest multiple of 90°. */
export function quarterDeviation(angle: number): number {
  return angle - Math.round(angle / QUARTER) * QUARTER;
}

/**
 * `point` turned about `origin` onto the nearest quarter of a reference direction, when it lies
 * within `toleranceDeg` and off by more than nothing; otherwise `point` itself.
 */
export function catchRightAngle(
  origin: Point2,
  point: Point2,
  references: readonly Point2[],
  toleranceDeg: number,
): Point2 {
  if (!(toleranceDeg > 0)) return point;
  const dx = point.x - origin.x,
    dy = point.y - origin.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-9) return point;
  const angle = Math.atan2(dy, dx);
  const limit = (toleranceDeg * Math.PI) / 180;
  let best: number | null = null;
  for (const ref of [...references, AXIS]) {
    if (Math.hypot(ref.x, ref.y) < 1e-12) continue;
    const off = quarterDeviation(angle - Math.atan2(ref.y, ref.x));
    if (Math.abs(off) <= limit + 1e-12 && (best === null || Math.abs(off) < Math.abs(best)))
      best = off;
  }
  if (best === null || Math.abs(best) < 1e-12) return point;
  const exact = angle - best;
  const x = origin.x + Math.cos(exact) * length,
    y = origin.y + Math.sin(exact) * length;
  // On a plan axis the point lies exactly on it.
  const onX = Math.abs(Math.sin(exact)) < 1e-12,
    onY = Math.abs(Math.cos(exact)) < 1e-12;
  return { x: onY ? origin.x : x, y: onX ? origin.y : y };
}

/** The snap result caught onto a right angle; only free points (a caught feature stays exact). */
export function catchSnapRightAngle<T extends { point: Point2; candidate: SnapCandidate | null }>(
  result: T,
  origin: Point2 | null,
  references: readonly Point2[],
  toleranceDeg: number | null | undefined,
): T {
  if (!origin || !toleranceDeg || result.candidate) return result;
  const point = catchRightAngle(origin, result.point, references, toleranceDeg);
  return point === result.point ? result : { ...result, point };
}
