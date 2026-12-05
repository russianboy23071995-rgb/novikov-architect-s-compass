import type { Point2 } from "../../geometry/primitives/point.ts";
import type { SnapCandidate, SnapReference } from "../../constraints/snapping/engine.ts";
import type { SnapSegment } from "../../constraints/snapping/segment-references.ts";

/**
 * Shift at an edge arrow (docs/KANTE_SHIFT_FANG.md): the edge moves along its normal until it runs
 * through a corner, end, middle or crossing near the pointer, or lies on a line parallel to it.
 * Off-axis sources are carried onto the axis; the edge never turns.
 */
const PARALLEL = Math.sin((1 * Math.PI) / 180);

function onAxis(anchor: Point2, normal: Point2, p: Point2): Point2 {
  const n2 = normal.x * normal.x + normal.y * normal.y;
  const k = ((p.x - anchor.x) * normal.x + (p.y - anchor.y) * normal.y) / n2;
  return { x: anchor.x + normal.x * k, y: anchor.y + normal.y * k };
}

function footOnSegment(p: Point2, a: Point2, b: Point2): Point2 {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return { x: a.x + dx * t, y: a.y + dy * t };
}

export function flushEdgeSnap(
  anchor: Point2,
  normal: Point2,
  cursor: Point2,
  points: readonly SnapReference[],
  segments: readonly SnapSegment[],
  radius: number,
): SnapCandidate | null {
  if (!(Math.hypot(normal.x, normal.y) > 0) || !(radius > 0)) return null;
  let best: { candidate: SnapCandidate; distance: number; rank: number } | null = null;
  const offer = (source: Point2, ref: SnapReference, distance: number, rank: number) => {
    if (distance > radius) return;
    if (best && (rank > best.rank || (rank === best.rank && distance >= best.distance))) return;
    const point = onAxis(anchor, normal, source);
    best = {
      distance,
      rank,
      candidate: {
        kind: "flush",
        worldPoint: point,
        guideOrigin: { ...source },
        distanceOnScreen: distance,
        // Only a direction for the edge: never a join or host target of the edited contour.
        sourceEntityId: null,
        sourceFeature: `flush:${ref.entityId}:${ref.feature}`,
        priority: 0,
      },
    };
  };
  // A point beats a line near the pointer: a corner is the more precise wish.
  for (const ref of points) {
    if (!Number.isFinite(ref.point.x) || !Number.isFinite(ref.point.y)) continue;
    offer(ref.point, ref, Math.hypot(ref.point.x - cursor.x, ref.point.y - cursor.y), 0);
  }
  const tangent = { x: -normal.y, y: normal.x };
  const tl = Math.hypot(tangent.x, tangent.y);
  for (const s of segments) {
    const dx = s.end.x - s.start.x,
      dy = s.end.y - s.start.y,
      l = Math.hypot(dx, dy);
    if (!l || Math.abs(dx * tangent.y - dy * tangent.x) / (l * tl) > PARALLEL) continue;
    const foot = footOnSegment(cursor, s.start, s.end);
    offer(foot, s.source, Math.hypot(foot.x - cursor.x, foot.y - cursor.y), 1);
  }
  return best ? (best as { candidate: SnapCandidate }).candidate : null;
}
