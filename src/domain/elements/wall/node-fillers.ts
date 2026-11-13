import { storeyOf } from "../../storeys/access.ts";
import type { WallGeometry } from "../../project/geometry-scope.ts";
import { createDerivedCache } from "../../project/derived-cache.ts";
import type { Point2 } from "../../../geometry/primitives/point.ts";
import { overlapPieces, ringArea } from "../../../geometry/polygons/overlap.ts";
import { connectedWallContours } from "./connections.ts";
import { wallBody } from "./body.ts";
import { maxOf } from "../../../geometry/primitives/extent.ts";

/**
 * Filler pieces at wall nodes (docs/WALL_JUNCTIONS.md, Füllstück, PR-F1). A wall is a
 * quadrilateral: its end is one straight cut. At an oblique node the wall that butts against
 * the pair cannot meet both neighbours with one cut, so a small triangle between two wall
 * faces stays empty. That triangle is the filler. It is derived, never stored, and belongs to
 * one wall: the wall the butting wall butts against.
 *
 * Right-angled nodes need none: there the straight cut lies fully against the pair.
 */
export type WallNodeFiller = {
  /** The wall the piece counts to: its layer, material, height and renovation status. */
  wallId: string;
  /** The node the piece lies at. */
  node: Point2;
  /** A triangle, counterclockwise. */
  points: [Point2, Point2, Point2];
};

const same = (a: Point2, b: Point2) => a.x === b.x && a.y === b.y;
const near = (a: Point2, b: Point2) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-7;
const MIN_AREA = 1e-8;

const cache = createDerivedCache<WallGeometry, readonly WallNodeFiller[]>();

/** The filler pieces of the working storey or scope; callers only read them. */
export function wallNodeFillers(project: WallGeometry): readonly WallNodeFiller[] {
  let fillers = cache.get(project);
  if (!fillers) cache.set(project, (fillers = deriveWallNodeFillers(project)));
  return fillers;
}

function deriveWallNodeFillers(project: WallGeometry): WallNodeFiller[] {
  const storey = storeyOf(project);
  const walls = new Map(storey.walls.map((w) => [w.id, w]));
  const point = (wallId: string, endpoint: number) => {
    const wall = walls.get(wallId)!;
    return endpoint === 0 ? wall.start : wall.end;
  };
  // Nodes: a wall butts against the END of its host (docs/WALL_JUNCTIONS.md, Wandknoten).
  const nodes: Point2[] = [];
  for (const tee of storey.wallTJunctions) {
    const host = walls.get(tee.hostWallId);
    if (!host || !walls.has(tee.incoming.wallId)) continue;
    const at = point(tee.incoming.wallId, tee.incoming.endpoint);
    if ((same(at, host.start) || same(at, host.end)) && !nodes.some((n) => same(n, at)))
      nodes.push(at);
  }
  if (!nodes.length) return [];
  const contours = connectedWallContours(project);
  const ringOf = (id: string) => contours.get(id) ?? wallBody(walls.get(id)!).corners;
  const fillers: WallNodeFiller[] = [];
  for (const node of nodes) {
    // The connected wall ends at the node, counterclockwise by the direction they leave it.
    const connected = (wallId: string, endpoint: number) =>
      storey.wallJoins.some((j) =>
        [j.first, j.second].some((e) => e.wallId === wallId && e.endpoint === endpoint),
      ) ||
      storey.wallTJunctions.some(
        (t) => t.incoming.wallId === wallId && t.incoming.endpoint === endpoint,
      );
    const ends = storey.walls
      .flatMap((w) => ([0, 1] as const).map((endpoint) => ({ wall: w, endpoint })))
      .filter((e) => same(point(e.wall.id, e.endpoint), node) && connected(e.wall.id, e.endpoint))
      .map((e) => {
        const far = point(e.wall.id, e.endpoint === 0 ? 1 : 0);
        const length = Math.hypot(far.x - node.x, far.y - node.y);
        const ring = ringOf(e.wall.id);
        // Ring corners 0 and 3 lie at the start, 1 and 2 at the end; 3 and 2 on the left of
        // start → end. Seen from the node the left face is the +1 side at the start, the −1
        // side at the end.
        return {
          wall: e.wall,
          ring,
          direction: { x: (far.x - node.x) / length, y: (far.y - node.y) / length },
          angle: Math.atan2(far.y - node.y, far.x - node.x),
          left: e.endpoint === 0 ? ring[3]! : ring[1]!,
          right: e.endpoint === 0 ? ring[0]! : ring[2]!,
          host:
            storey.wallTJunctions.find(
              (t) => t.incoming.wallId === e.wall.id && t.incoming.endpoint === e.endpoint,
            )?.hostWallId ?? null,
        };
      })
      .sort((a, b) => a.angle - b.angle || a.wall.id.localeCompare(b.wall.id));
    if (ends.length < 3) continue;
    const reach = 4 * maxOf(ends.map((e) => e.wall.thickness));
    ends.forEach((first, index) => {
      // The sector between a wall and the next one counterclockwise: the left face of the
      // first and the right face of the second face each other.
      const second = ends[(index + 1) % ends.length]!;
      const a = first.left,
        b = second.right;
      if (near(a, b)) return;
      const u = first.direction,
        v = second.direction;
      const cross = u.x * v.y - u.y * v.x;
      if (Math.abs(cross) < 1e-9) return;
      // Where the two face lines meet: the corner the node would have with pointed ends.
      const s = ((b.x - a.x) * v.y - (b.y - a.y) * v.x) / cross;
      const corner = { x: a.x + u.x * s, y: a.y + u.y * s };
      if (Math.hypot(corner.x - node.x, corner.y - node.y) > reach) return;
      const turn = (b.x - a.x) * (corner.y - a.y) - (b.y - a.y) * (corner.x - a.x);
      const points: [Point2, Point2, Point2] = turn > 0 ? [a, b, corner] : [a, corner, b];
      if (ringArea(points) < MIN_AREA) return;
      // A filler fills air only: where a wall already is, there is no gap.
      const covered = ends.some(
        (e) => overlapPieces(points, e.ring).reduce((sum, p) => sum + ringArea(p), 0) > MIN_AREA,
      );
      if (covered) return;
      fillers.push({
        wallId: first.host ?? second.host ?? first.wall.id,
        node,
        points: points.map((p) => ({ x: p.x, y: p.y })) as [Point2, Point2, Point2],
      });
    });
  }
  return fillers;
}

type Vertex3 = [number, number, number];

/**
 * The filler as a body (F2): a prism from the foot of its wall to the wall's height, with the
 * faces counted to that wall. Local heights like the wall bodies; the caller adds the foot.
 */
export function wallNodeFillerBody(filler: WallNodeFiller, height: number) {
  const ring = filler.points;
  const at = (p: Point2, z: number): Vertex3 => [p.x, p.y, z];
  const faces: { wallId: string; vertices: Vertex3[]; normal: Vertex3 }[] = [
    {
      wallId: filler.wallId,
      vertices: [...ring].reverse().map((p) => at(p, 0)),
      normal: [0, 0, -1],
    },
    { wallId: filler.wallId, vertices: ring.map((p) => at(p, height)), normal: [0, 0, 1] },
    ...ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      return {
        wallId: filler.wallId,
        vertices: [at(p, 0), at(q, 0), at(q, height), at(p, height)],
        // The ring runs counterclockwise: outside is to the right of each edge.
        normal: [(q.y - p.y) / length, -(q.x - p.x) / length, 0] as Vertex3,
      };
    }),
  ];
  return { faces, volume: ringArea(ring) * height };
}
