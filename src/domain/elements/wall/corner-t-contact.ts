import { storeyOf } from "../../storeys/access.ts";
import type { WallGeometry } from "../../project/geometry-scope.ts";
import type { Point, Wall } from "../../project/schema.ts";
import { wallBody } from "./body.ts";
import { pointsCompatible, coordinatesCompatible } from "../../../geometry/tolerances/model.ts";
import { measureHalfPlane } from "../../../geometry/projections/half-plane.ts";

/** Corners at either host end, right-angled or oblique (user decision 26.10.2026,
 * docs/OBLIQUE_T_JUNCTIONS.md): the contact lies on an untouched side of the composed corner
 * ring, and the incoming wall stays clear of every corner partner. Corner and T rings are
 * convex quadrilaterals for any mitre angle.
 */
export function validateCornerTContact(
  project: WallGeometry,
  host: Wall,
  incomingRing: Point[],
  contact: Point[],
  corners: ReadonlyMap<string, Point[]>,
  /** Wall node: the T sits on the host end, so it meets the corner and may touch the partner
   * (docs/WALL_JUNCTIONS.md, Mehrfachanschluss); overlapping stays forbidden. */
  atEnd = false,
) {
  const joins = storeyOf(project).wallJoins.filter(
    (j) => j.first.wallId === host.id || j.second.wallId === host.id,
  );
  if (!joins.length) return;
  const partners = joins.map((join) => {
    const partnerId = join.first.wallId === host.id ? join.second.wallId : join.first.wallId;
    const partner = storeyOf(project).walls.find((w) => w.id === partnerId)!;
    return partner;
  });
  const ring = corners.get(host.id);
  if (!ring) throw new Error("Eckkontur der T-Hauptwand fehlt.");
  // Indices 0 and 2 are the preserved longitudinal sides of the composed corner ring.
  const onSide = [0, 2].some((i) => {
    const a = ring[i]!,
      b = ring[(i + 1) % 4]!;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy);
    return contact.every((p) => {
      const distance = ((p.x - a.x) * dx + (p.y - a.y) * dy) / length;
      const projected = { x: a.x + (distance * dx) / length, y: a.y + (distance * dy) / length };
      return (
        pointsCompatible(p, projected) &&
        distance > 0 &&
        distance < length &&
        !coordinatesCompatible(distance, 0) &&
        !coordinatesCompatible(distance, length)
      );
    });
  });
  if (!onSide && !atEnd) throw new Error("T-Kontakt beruehrt den Eckbereich der Hauptwand.");

  // Both profiles are convex quadrilaterals. A strict separating edge excludes corner contact too.
  const separated = (a: Point[], b: Point[]) =>
    a.some((p, i) => {
      const relation = measureHalfPlane(b, a[(i + 1) % a.length]!, p).relation;
      return relation === "inside" || (atEnd && relation === "touching");
    });
  for (const partner of partners) {
    const partnerRing = corners.get(partner.id) ?? wallBody(partner).corners;
    if (!separated(incomingRing, partnerRing) && !separated(partnerRing, incomingRing))
      throw new Error(
        atEnd
          ? // At a wall node the reason can be said plainly (docs/WALL_JUNCTIONS.md, PR-N2a).
            "Wandknoten: Die neue Wand läge auf einer Wand des Knotens oder liefe in den Innenwinkel der Ecke. Das ist noch nicht möglich. Die Wand in eine andere Richtung führen oder kurz vor dem Knoten enden lassen."
          : "T-Nebenwand beruehrt oder ueberlappt den Eckpartner.",
      );
  }
}
