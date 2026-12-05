import { storeyOf } from "../../domain/storeys/access.ts";
import { flushEdgeSnap } from "./flush-snap.ts";
import { tAxisReference, queryTAxisSnap } from "../walls/t-axis-snap.ts";
import { offsetDirection } from "./offset.ts";
import { closedContour, boundedEdgeTarget } from "./contour.ts";
import { contourEdge } from "../../geometry/polygons/edit-edge.ts";
import type { EditSession } from "./session.ts";
import { editablePoints, hostedOpening } from "./transforms.ts";
import type { SnapContext, SnapReference } from "../../constraints/snapping/engine.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";
import { projectDirection } from "../../geometry/projections/direction.ts";
import { pointsCompatible } from "../../geometry/tolerances/model.ts";

/** Exclude the original entity for this transaction; previews never supply snap sources.
 * A moving opening also excludes its host, whose ends/corners are not independent targets.
 */
export function editSnapReferences(
  session: EditSession,
  references: readonly SnapReference[],
): SnapReference[] {
  const { kind, id } = session.target;
  const host =
    kind === "window"
      ? storeyOf(session.base).windows.find((w) => w.id === id)?.wallId
      : kind === "door"
        ? storeyOf(session.base).doors?.find((d) => d.id === id)?.wallId
        : null;
  // Openings of an edited wall move with it: their jamb points are no targets either.
  const hosted = new Set(
    kind === "wall"
      ? [...storeyOf(session.base).windows, ...(storeyOf(session.base).doors ?? [])]
          .filter((o) => o.wallId === id)
          .map((o) => o.id)
      : [],
  );
  return references.filter((r) =>
    [r, ...(r.dependencies ?? [])].every(
      (source) =>
        source.entityId !== session.target.id &&
        source.entityId !== host &&
        !hosted.has(source.entityId),
    ),
  );
}

export function editDirection(session: EditSession): Point2 | null {
  if (session.action === "offset") return offsetDirection(session);
  const { kind, id } = session.target;
  if (kind === "window" || kind === "door") {
    const { wall } = hostedOpening(session.base, { kind, id });
    return { x: wall.end.x - wall.start.x, y: wall.end.y - wall.start.y };
  }
  if (session.action === "edge") {
    const ring = closedContour(session.base, { kind, id });
    if (!ring || session.index === null) throw new Error("Keine Konturkante gewählt.");
    return contourEdge(ring, session.index).normal;
  }
  if (session.action === "x") return { x: 1, y: 0 };
  if (session.action === "y") return { x: 0, y: 1 };
  if (session.action !== "axis" && session.action !== "stretch") return null;
  const points = editablePoints(session.base, { kind, id });
  const i = session.index ?? 0;
  const neighbour = points[i === 0 ? 1 : i - 1]!;
  return { x: points[i]!.x - neighbour.x, y: points[i]!.y - neighbour.y };
}

/** Session-only construction origin; excluded model geometry is never reintroduced. */
export function editOriginReference(session: EditSession): SnapReference {
  // Every movement owns the same pinned origin. Element adapters supply only directions.
  const fixedDirection = editDirection(session);
  let direction = fixedDirection;
  const { kind, id } = session.target;
  if (!direction && kind !== "window" && kind !== "door") {
    const points = editablePoints(session.base, { kind, id });
    const i = session.index ?? 0;
    const neighbour = points[i === 0 ? 1 : i - 1]!;
    direction = { x: points[i]!.x - neighbour.x, y: points[i]!.y - neighbour.y };
  }
  return {
    entityId: "@edit-origin",
    feature: JSON.stringify([
      session.target.kind,
      session.target.id,
      session.action,
      session.index,
    ]),
    point: { ...session.anchor },
    directions: direction ? [direction] : [],
  };
}

function flushEdgeCandidate(
  session: EditSession,
  normal: Point2,
  cursor: Point2,
  context: SnapContext,
) {
  const local = context.sourceQuery?.nearPrimitives?.(
    cursor,
    context.pixelsPerMetre,
    context.endpointRadiusPx,
  );
  const points = editSnapReferences(
    session,
    local ? [...local.references, ...context.references] : context.references,
  );
  const segments = (local?.segments ?? []).filter(
    (s) => editSnapReferences(session, [s.source]).length > 0,
  );
  return flushEdgeSnap(
    session.anchor,
    normal,
    cursor,
    points,
    segments,
    context.endpointRadiusPx / context.pixelsPerMetre,
  );
}

/** Shared resolver for preview and commit. Explicit edit axes win over Shift/Ortho.
 * Do not label a projected off-axis source as an exact endpoint or intersection.
 */
export function resolveEditSnap(session: EditSession, cursor: Point2, context: SnapContext) {
  const direction = editDirection(session);
  // Shift at an edge arrow: flush to a corner or a parallel line nearby (docs/KANTE_SHIFT_FANG.md).
  if (session.action === "edge" && direction && context.angleOrigin && context.enabled) {
    const flush = flushEdgeCandidate(session, direction, cursor, context);
    if (flush) {
      const point = boundedEdgeTarget(session, flush.worldPoint);
      if (pointsCompatible(point, flush.worldPoint)) return { point, candidate: flush };
    }
  }
  const project = (p: Point2) => (direction ? projectDirection(p, session.anchor, direction)! : p);
  const references = editSnapReferences(session, context.references);
  const tReference = tAxisReference(session, cursor, context);
  const result = queryTAxisSnap(
    cursor,
    {
      ...context,
      references,
      fixedAxis: direction ? { origin: session.anchor, direction } : null,
      orthoOrigin: direction ? null : context.orthoOrigin,
      angleOrigin: direction ? null : (context.angleOrigin ?? null),
    },
    tReference,
  );
  const point = boundedEdgeTarget(session, project(result.point));
  return pointsCompatible(result.point, point) ? result : { point, candidate: null };
}
