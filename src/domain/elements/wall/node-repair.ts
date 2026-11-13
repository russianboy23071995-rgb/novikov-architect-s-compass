import { cornerHeightRule } from "./heights.ts";
import { wallBody } from "./body.ts";
import { overlapPieces, ringArea } from "../../../geometry/polygons/overlap.ts";
import type { Point, Wall } from "../../project/schema.ts";

type End = { wallId: string; endpoint: 0 | 1 };
type Join = { first: End; second: End };
type Tee = { hostWallId: string; incoming: End };

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const sameEnd = (a: End, b: End) => a.wallId === b.wallId && a.endpoint === b.endpoint;
const endKey = (end: End) => JSON.stringify([end.wallId, end.endpoint]);

/**
 * Wall node repair (docs/WALL_JUNCTIONS.md, Mehrfachanschluss). A node is one corner or straight
 * joint plus walls that butt against it. When a wall of the pair leaves the node (deleted, moved
 * or its end dragged away), the walls that stay are connected again:
 *
 * - no pair left: two of the remaining ends form the new pair – the two whose wall bodies
 *   lie against each other most (PR-N2a: with an axis on a wall face the bodies of two walls
 *   on one line may not touch at all), a straight pair first among equals;
 * - every other end butts against the pair like a newly drawn wall.
 *
 * Only the given points are touched. `group` separates walls that must not be connected to each
 * other (moving and stationary walls of one move).
 */
export function repairWallNodes(
  part: {
    walls: readonly Wall[];
    wallJoins: readonly Join[];
    wallTJunctions: readonly Tee[];
  },
  points: readonly Point[],
  group: (wallId: string) => unknown = () => 0,
): { wallJoins: Join[]; wallTJunctions: Tee[] } {
  const walls = new Map(part.walls.map((w) => [w.id, w]));
  const joins = [...part.wallJoins];
  let tees = [...part.wallTJunctions];
  const at = (end: End) => {
    const wall = walls.get(end.wallId)!;
    return end.endpoint === 0 ? wall.start : wall.end;
  };
  const far = (end: End) => at({ wallId: end.wallId, endpoint: end.endpoint === 0 ? 1 : 0 });
  const joined = (end: End) => joins.some((j) => sameEnd(j.first, end) || sameEnd(j.second, end));
  const done = new Set<string>();
  for (const p of points) {
    const here = part.walls.flatMap((w) =>
      ([0, 1] as const)
        .filter((endpoint) => same(endpoint === 0 ? w.start : w.end, p))
        .map((endpoint) => ({ wallId: w.id, endpoint })),
    );
    for (const g of new Set(here.map((end) => group(end.wallId)))) {
      const ends = here.filter((end) => group(end.wallId) === g);
      const mark = JSON.stringify([p.x, p.y, ends.map(endKey)]);
      if (done.has(mark)) continue;
      done.add(mark);
      // A node T whose host end lost its partner is no T any more.
      tees = tees.filter((r) => {
        if (!ends.some((end) => sameEnd(end, r.incoming))) return true;
        const hostEnd = ends.find((end) => end.wallId === r.hostWallId);
        return !hostEnd || joined(hostEnd);
      });
      let free = ends.filter((end) => !joined(end) && !tees.some((r) => sameEnd(r.incoming, end)));
      /** Sine of the angle between two walls leaving the node; 0 for one line. */
      const turn = (a: End, b: End) => {
        const u = { x: far(a).x - p.x, y: far(a).y - p.y },
          v = { x: far(b).x - p.x, y: far(b).y - p.y };
        return Math.abs(u.x * v.y - u.y * v.x) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
      };
      const opposite = (a: End, b: End) =>
        (far(a).x - p.x) * (far(b).x - p.x) + (far(a).y - p.y) * (far(b).y - p.y) < 0;
      const fits = (a: End, b: End) =>
        cornerHeightRule(walls.get(a.wallId)!, walls.get(b.wallId)!) !== null;
      if (!ends.some(joined)) {
        const pairs = free
          .flatMap((a, i) => free.slice(i + 1).map((b) => [a, b] as const))
          // Two walls on one line in the same direction cannot be joined.
          .filter(([a, b]) => fits(a, b) && (turn(a, b) > 1e-6 || opposite(a, b)));
        // The body of a wall, run on past the node by the thickness of the thicker wall: two
        // walls that meet there overlap, two that only share the axis point do not.
        const reach = Math.max(0, ...free.map((end) => walls.get(end.wallId)!.thickness));
        const body = (end: End) => {
          const wall = walls.get(end.wallId)!;
          const length = Math.hypot(far(end).x - p.x, far(end).y - p.y);
          const beyond = {
            x: p.x - ((far(end).x - p.x) / length) * reach,
            y: p.y - ((far(end).y - p.y) / length) * reach,
          };
          return wallBody(
            end.endpoint === 0 ? { ...wall, start: beyond } : { ...wall, end: beyond },
          ).corners;
        };
        const contact = (a: End, b: End) =>
          overlapPieces(body(a), body(b)).reduce((sum, piece) => sum + ringArea(piece), 0);
        const ranked = pairs
          .map((pair) => ({
            pair,
            contact: contact(pair[0], pair[1]),
            straight: turn(pair[0], pair[1]) <= 1e-6,
          }))
          .sort(
            (x, y) =>
              (Math.abs(y.contact - x.contact) > 1e-9 ? y.contact - x.contact : 0) ||
              Number(y.straight) - Number(x.straight),
          );
        const pair = ranked[0]?.pair;
        if (!pair) continue;
        const sorted = [...pair].sort((a, b) => endKey(a).localeCompare(endKey(b)));
        joins.push({ first: sorted[0]!, second: sorted[1]! });
        free = free.filter((end) => !pair.includes(end));
      }
      for (const end of free) {
        const host = ends
          .filter((other) => joined(other) && fits(other, end))
          .map((other) => ({ other, turn: turn(end, other) }))
          .sort((a, b) => b.turn - a.turn)[0];
        if (host && host.turn > 1e-6) tees.push({ hostWallId: host.other.wallId, incoming: end });
      }
    }
  }
  return { wallJoins: joins, wallTJunctions: tees };
}
