import { assertWallsOverlapVertically } from "./heights.ts";
import type { CornerEnd } from "./corner.ts";
import type { Point2 } from "../../../geometry/primitives/point.ts";
import { wallBody } from "./body.ts";
import { intersectLines } from "../../../geometry/intersections/lines.ts";
import { validateSimplePolygon } from "../../../geometry/polygons/simple-polygon.ts";
import { coordinatesCompatible, pointsCompatible } from "../../../geometry/tolerances/model.ts";

/** Only parallel axes cannot form a T; every other angle is allowed (user decision 26.10.2026,
 * docs/OBLIQUE_T_JUNCTIONS.md). A very acute angle gives a long contact on the host face, which
 * the contact checks below still bound by the host ends.
 */
export const PARALLEL_T_MESSAGE = "Parallele Wände können keinen T-Anschluss bilden.";
const CONTACT_T_MESSAGE = "Kontaktbreite berührt oder überschreitet das Hauptwandende.";
const SHORT_T_MESSAGE = "Ankommende Wand für den T-Anschluss zu kurz.";
/** The wall lies too flat or ends too short for a T: while drawing that means no T, no error. */
export const isTShapeRefusal = (error: unknown) =>
  error instanceof Error &&
  [PARALLEL_T_MESSAGE, CONTACT_T_MESSAGE, SHORT_T_MESSAGE].includes(error.message);

/**
 * Wall node (docs/WALL_JUNCTIONS.md, Mehrfachanschluss): the incoming axis end lies on an END of
 * the host axis, where the host already meets another wall. The incoming wall then butts
 * against the side face of the host like any T; its contact may reach past the host end onto
 * the corner or onto the wall that continues the host.
 */
export function isNodeT(host: CornerEnd["wall"], incoming: CornerEnd): boolean {
  const node = incoming.endpoint === 0 ? incoming.wall.start : incoming.wall.end;
  return pointsCompatible(node, host.start) || pointsCompatible(node, host.end);
}

/** Gross geometry for an explicit, isolated T pair, perpendicular or oblique.
 * No project lookup, opening validation, other joins, persistence or mutation.
 * Callers must verify those project-level preconditions before using this result.
 */
export function deriveTJunction(
  host: CornerEnd["wall"],
  incoming: CornerEnd,
  /** The host end at the incoming axis end is joined to another wall (a wall node). */
  hostEndJoined = false,
) {
  if (!host.id.trim() || !incoming.wall.id.trim() || host.id === incoming.wall.id)
    throw new Error("Zwei unterschiedliche Wand-IDs erforderlich.");
  if (incoming.endpoint !== 0 && incoming.endpoint !== 1)
    throw new Error("Ungültiger Wandendpunkt.");
  for (const wall of [host, incoming.wall]) {
    if (
      ![
        wall.start.x,
        wall.start.y,
        wall.end.x,
        wall.end.y,
        wall.thickness,
        wall.height,
        wall.bodyOffset,
      ].every(Number.isFinite) ||
      wall.thickness <= 0 ||
      wall.height <= 0 ||
      Math.abs(wall.bodyOffset) > wall.thickness / 2 ||
      pointsCompatible(wall.start, wall.end)
    )
      throw new Error("Ungültige Wandmaße für den T-Anschluss.");
  }
  assertWallsOverlapVertically(host, incoming.wall);
  // Thickness and height may differ (user decision 26.10.2026): the incoming wall ends at the
  // host side face and each wall keeps its own height (docs/WALL_JUNCTIONS.md).

  const local = (p: Point2) => ({ x: p.x - host.start.x, y: p.y - host.start.y });
  const world = (p: Point2) => ({ x: p.x + host.start.x, y: p.y + host.start.y });
  const h = { ...host, start: local(host.start), end: local(host.end) };
  const w = { ...incoming.wall, start: local(incoming.wall.start), end: local(incoming.wall.end) };
  const hb = wallBody(h),
    wb = wallBody(w);
  const hostLength = Math.hypot(h.end.x, h.end.y);
  const u = { x: h.end.x / hostLength, y: h.end.y / hostLength };
  const node = incoming.endpoint === 0 ? w.start : w.end;
  const far = incoming.endpoint === 0 ? w.end : w.start;
  const length = Math.hypot(far.x - node.x, far.y - node.y);
  const away = { x: (far.x - node.x) / length, y: (far.y - node.y) / length };
  // The incoming wall may meet the host obliquely: its near corners are cut along its own axis
  // on the host face, so the end becomes a slanted cap.
  if (Math.abs(u.x * away.y - u.y * away.x) <= 1e-9) throw new Error(PARALLEL_T_MESSAGE);
  const along = (p: Point2) => p.x * u.x + p.y * u.y;
  const position = along(node);
  const projected = world({ x: u.x * position, y: u.y * position });
  if (
    !pointsCompatible(projected, incoming.endpoint === 0 ? incoming.wall.start : incoming.wall.end)
  )
    throw new Error("Das Achsende liegt nicht auf der Hauptwandachse.");
  const interior = (distance: number) =>
    Number.isFinite(distance) &&
    distance > 0 &&
    distance < hostLength &&
    !coordinatesCompatible(distance, 0) &&
    !coordinatesCompatible(distance, hostLength);
  // At a wall node the T sits on the host end; whether it fits there is checked against the
  // other walls of the node (t-relations.ts).
  const atEnd = hostEndJoined && isNodeT(host, incoming);
  if (!atEnd && !interior(position))
    throw new Error("T-Anschluss muss im Inneren der Hauptwand liegen.");

  const side = away.x * hb.normal.x + away.y * hb.normal.y > 0 ? 1 : -1;
  const sideStart = hb.corner(0, side);
  const nearIndices = incoming.endpoint === 0 ? [0, 3] : [1, 2];
  const contour = wb.corners.map((p) => ({ ...p }));
  const contact = nearIndices.map((index) => {
    const p = intersectLines(contour[index]!, away, sideStart, u);
    if (!p || (!atEnd && !interior(along(p)))) throw new Error(CONTACT_T_MESSAGE);
    // A negative trim extends the edge back to the host face: at an oblique angle a body offset
    // can put the near corner in front of the face (26.10.2026).
    const trim = (p.x - node.x) * away.x + (p.y - node.y) * away.y;
    if (!Number.isFinite(trim) || trim >= length || coordinatesCompatible(trim, length))
      throw new Error(SHORT_T_MESSAGE);
    contour[index] = p;
    return world(p);
  });
  const result = (wallId: string, points: Point2[]) => {
    const checked = validateSimplePolygon(points);
    const mapped = points.map(world);
    const representable = validateSimplePolygon(mapped);
    if (
      !checked.valid ||
      checked.signedArea <= 0 ||
      !representable.valid ||
      representable.signedArea <= 0
    )
      throw new Error("Ungültige T-Anschlusskontur.");
    return { wallId, points: mapped, area: checked.signedArea };
  };
  return {
    host: result(host.id, hb.corners),
    incoming: result(w.id, contour),
    contact,
    atEnd,
  };
}
