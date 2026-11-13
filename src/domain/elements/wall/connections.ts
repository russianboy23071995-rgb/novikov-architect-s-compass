import { openingNoun, wallOpenings } from "./openings.ts";
import { wallBase, cornerHeightRule } from "./heights.ts";
import { storeyOf, replaceStorey } from "../../storeys/access.ts";
import type { WallGeometry } from "../../project/geometry-scope.ts";
import { tConnectionContours } from "./t-relations.ts";
import type { Project, Wall } from "../../project/schema.ts";
import { deriveWallCorner } from "./corner.ts";
import { wallBody } from "./body.ts";
import { wallContourSolid, createWallContourSolidDeriver } from "./contour-solid.ts";
import { validateSimplePolygon } from "../../../geometry/polygons/simple-polygon.ts";
import { measureHalfPlane } from "../../../geometry/projections/half-plane.ts";
import { createDerivedCache } from "../../project/derived-cache.ts";
import type { Point2 } from "../../../geometry/primitives/point.ts";

export type WallEnd = { wallId: string; endpoint: 0 | 1 };
export type WallJoin = { first: WallEnd; second: WallEnd };
const key = (end: WallEnd) => JSON.stringify([end.wallId, end.endpoint]);
const point = (wall: Wall, endpoint: 0 | 1) => (endpoint === 0 ? wall.start : wall.end);
const same = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  a.x === b.x && a.y === b.y;

/** Model endpoints must coincide exactly; the screen snap radius never creates a join. */
export function reconcileWallJoins(
  project: Project,
  changedId: string,
  previous?: Wall,
  excludedPartners: readonly string[] = [],
): Project {
  const changed = storeyOf(project).walls.find((w) => w.id === changedId)!;
  const walls = new Map(storeyOf(project).walls.map((w) => [w.id, w]));
  const joins = storeyOf(project).wallJoins.filter((join) => {
    const a = walls.get(join.first.wallId),
      b = walls.get(join.second.wallId);
    return a && b && same(point(a, join.first.endpoint), point(b, join.second.endpoint));
  });
  const tJunctions = [...storeyOf(project).wallTJunctions];
  for (const endpoint of [0, 1] as const) {
    const first = { wallId: changedId, endpoint };
    const p = point(changed, endpoint);
    if (previous && same(p, point(previous, endpoint))) continue;
    const candidates = storeyOf(project)
      .walls.filter(
        (w) =>
          w.id !== changedId &&
          !excludedPartners.includes(w.id) &&
          // Only a pair that can form a corner joins (L09 U1); partly overlapping walls stay free.
          cornerHeightRule(w, changed) !== null,
      )
      .flatMap((w) =>
        ([0, 1] as const)
          // A stored T endpoint belongs to its host, not to an automatic corner.
          .filter(
            (e) =>
              same(p, point(w, e)) &&
              !storeyOf(project).wallTJunctions.some(
                (t) => t.incoming.wallId === w.id && t.incoming.endpoint === e,
              ),
          )
          .map((e) => ({ wallId: w.id, endpoint: e })),
      );
    if (!candidates.length) continue;
    const joined = (end: WallEnd) =>
      joins.some((j) => [key(j.first), key(j.second)].includes(key(end)));
    if (joined(first)) continue;
    if (candidates.length === 1 && !joined(candidates[0]!)) {
      const ends = [first, candidates[0]!].sort((a, b) => key(a).localeCompare(key(b)));
      joins.push({ first: ends[0]!, second: ends[1]! });
      continue;
    }
    // Several free ends at one point form no pair to butt against: still ambiguous.
    if (!candidates.some(joined))
      throw new Error(
        "Mehrere Wandachsen am selben Punkt: Mehrfachanschluss noch nicht unterstützt.",
      );
    // Wall node (docs/WALL_JUNCTIONS.md, Mehrfachanschluss): the point already carries a corner
    // or a straight joint. The new end butts against the side face of the wall at the node
    // that it meets most squarely, like a T on that wall's end.
    if (tJunctions.some((r) => r.incoming.wallId === changedId && r.incoming.endpoint === endpoint))
      continue;
    const far = point(changed, endpoint === 0 ? 1 : 0);
    const turn = (end: WallEnd) => {
      const w = walls.get(end.wallId)!;
      const other = point(w, end.endpoint === 0 ? 1 : 0);
      const a = { x: far.x - p.x, y: far.y - p.y },
        b = { x: other.x - p.x, y: other.y - p.y };
      return Math.abs(a.x * b.y - a.y * b.x) / (Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y));
    };
    const host = candidates
      .filter(joined)
      .map((end) => ({ end, turn: turn(end) }))
      .sort((a, b) => b.turn - a.turn)[0]!;
    if (host.turn <= 1e-6)
      throw new Error("Wandknoten: An diesem Punkt liegt bereits eine Wand in dieser Richtung.");
    tJunctions.push({ hostWallId: host.end.wallId, incoming: first });
  }
  return {
    ...replaceStorey(project, {
      ...storeyOf(project),
      wallJoins: joins,
      wallTJunctions: tJunctions,
    }),
  };
}

// Contours of one snapshot or scope, shared by snapping, selection shapes, plan outline and
// wall solids (docs/performance/EDIT_CYCLE.md, Teil B). Callers only read them.
const contourCache = createDerivedCache<WallGeometry, ReadonlyMap<string, Point2[]>>();

/** Authoritative disposable contours from persisted endpoint relationships. No schema recursion. */
export function connectedWallContours(project: WallGeometry): ReadonlyMap<string, Point2[]> {
  let contours = contourCache.get(project);
  if (!contours) contourCache.set(project, (contours = deriveConnectedWallContours(project)));
  return contours;
}

function deriveConnectedWallContours(project: WallGeometry) {
  const walls = new Map(storeyOf(project).walls.map((w) => [w.id, w]));
  // Ends that butt against a wall node as a T are not part of the corner at that point.
  const cornered = new Set(
    storeyOf(project).wallJoins.flatMap((j) => [key(j.first), key(j.second)]),
  );
  const butting = new Set(
    storeyOf(project)
      .wallTJunctions.map((r) => key(r.incoming as WallEnd))
      // An end in a corner and in a T is refused as such below, not hidden here.
      .filter((k) => !cornered.has(k)),
  );
  const counts = new Map<string, number>();
  for (const wall of walls.values())
    for (const endpoint of [0, 1] as const) {
      if (butting.has(key({ wallId: wall.id, endpoint }))) continue;
      const p = point(wall, endpoint);
      const k = JSON.stringify([p.x, p.y, wallBase(wall)]);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  const contours = new Map<string, ReturnType<typeof wallBody>["corners"]>();
  const occupied = new Set<string>();
  for (const join of storeyOf(project).wallJoins) {
    const a = walls.get(join.first.wallId),
      b = walls.get(join.second.wallId);
    if (!a || !b || a.id === b.id) throw new Error("Ungültige Wandverbindung.");
    const node = point(a, join.first.endpoint);
    if (!same(point(a, join.first.endpoint), point(b, join.second.endpoint)))
      throw new Error("Verbundene Achsenden müssen übereinstimmen.");
    // Ends at one point and foot height form a node; a join may link two feet (L09 U1).
    const nodeKeys = new Set([a, b].map((w) => JSON.stringify([node.x, node.y, wallBase(w)])));
    if ([...nodeKeys].reduce((n, k) => n + (counts.get(k) ?? 0), 0) !== 2)
      throw new Error("Mehrfachanschluss noch nicht unterstützt.");
    for (const end of [join.first, join.second]) {
      if (occupied.has(key(end))) throw new Error("Ein Achsende darf nur einmal verbunden sein.");
      occupied.add(key(end));
    }
    const result = deriveWallCorner(
      { wall: a, endpoint: join.first.endpoint },
      { wall: b, endpoint: join.second.endpoint },
    );
    for (const contour of result.walls) {
      const ring = contours.get(contour.wallId) ?? wallBody(walls.get(contour.wallId)!).corners;
      if (contour.endpoint === 0) {
        ring[0] = contour.points[0]!;
        ring[3] = contour.points[3]!;
      } else {
        ring[1] = contour.points[3]!;
        ring[2] = contour.points[0]!;
      }
      contours.set(contour.wallId, ring);
    }
  }
  for (const [id, ring] of contours) {
    const check = validateSimplePolygon(ring);
    if (!check.valid || check.signedArea <= 0)
      throw new Error("Wand zwischen Anschlüssen zu kurz.");
    const wall = walls.get(id)!;
    const length = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    for (const opening of wallOpenings(storeyOf(project), id)) {
      const at = (d: number) => ({
        x: wall.start.x + ((wall.end.x - wall.start.x) * d) / length,
        y: wall.start.y + ((wall.end.y - wall.start.y) * d) / length,
      });
      const centre = opening.position * length;
      const footprint = wallBody({
        ...wall,
        start: at(centre - opening.width / 2),
        end: at(centre + opening.width / 2),
      }).corners;
      for (let i = 0; i < 4; i++) {
        const relation = measureHalfPlane(footprint, ring[i]!, ring[(i + 1) % 4]!).relation;
        if (
          relation === "outside" ||
          (((i === 1 && occupied.has(key({ wallId: id, endpoint: 1 }))) ||
            (i === 3 && occupied.has(key({ wallId: id, endpoint: 0 })))) &&
            relation === "touching")
        )
          throw new Error(
            `${openingNoun(storeyOf(project), opening.id)} darf einen Wandabschluss weder berühren noch überschreiten.`,
          );
      }
    }
  }
  for (const [id, ring] of tConnectionContours(project, contours)) contours.set(id, ring);
  return contours;
}

const solidCache = createDerivedCache<WallGeometry, ReturnType<typeof wallContourSolid>[]>();
function deriveConnectedWallSolids(project: WallGeometry, deriveSolid: typeof wallContourSolid) {
  const cached = solidCache.get(project);
  if (cached) return cached;
  const contours = connectedWallContours(project);
  const storey = storeyOf(project);
  // Walls in a T junction, looked up once instead of scanning all junctions per wall (L1).
  const inT = new Set<string>();
  for (const t of storey.wallTJunctions) inT.add(t.hostWallId).add(t.incoming.wallId);
  const result = storey.walls
    .filter((w) => contours.has(w.id))
    .map((w) => deriveSolid(w, contours.get(w.id)!, wallOpenings(storey, w.id), inT.has(w.id)));
  solidCache.set(project, result);
  return result;
}

const reuseDerivers = new WeakMap<object, typeof wallContourSolid>();
declare const reuseBrand: unique symbol;
export type WallSolidReuse = { readonly [reuseBrand]: true };
/** Session-owned capability: no caller-supplied validator/geometry callback. */
export function createWallSolidReuse(ids: readonly string[]): WallSolidReuse {
  const token = Object.freeze({}) as WallSolidReuse;
  reuseDerivers.set(token, createWallContourSolidDeriver(ids));
  return token;
}
export function connectedWallSolids(project: WallGeometry, reuse?: WallSolidReuse) {
  return deriveConnectedWallSolids(
    project,
    (reuse && reuseDerivers.get(reuse)) || wallContourSolid,
  );
}

/** Prepared translation owns this bounded local-extrusion reuse lifetime. */
export function createPreparedWallSolids(wallIds: readonly string[]) {
  const derive = createWallContourSolidDeriver(wallIds);
  return (project: WallGeometry) => deriveConnectedWallSolids(project, derive);
}

/** Internal prepared-translation reuse: stationary scope excludes a detached free end wall.
 * The caller owns immutable geometry and checks moving endpoints against fixed joined nodes.
 * Only the stationary scope contains joins; free walls have no connected solid here.
 */
export function prepareDetachedEndSolids(stationary: WallGeometry) {
  const solids = connectedWallSolids(stationary);
  return (geometry: WallGeometry) => {
    solidCache.set(geometry, solids);
    return solids;
  };
}
