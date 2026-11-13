import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../projects/create.ts";
import { addWall, updateWall } from "./actions.ts";
import { previewDeleteSelection } from "../elements/delete.ts";
import { connectedWallContours } from "../../domain/elements/wall/connections.ts";
import { wallNodeFillers } from "../../domain/elements/wall/node-fillers.ts";
import { overlapPieces, ringArea } from "../../geometry/polygons/overlap.ts";
import type { Point, Project } from "../../domain/project/schema.ts";

// Füllstück am Wandknoten (docs/WALL_JUNCTIONS.md, PR-F1): the triangle a butting wall leaves
// open at an oblique node. Proof per case: walls plus fillers give exactly the area of the node
// with pointed wall ends, and nothing overlaps.
const NODE = { x: 4, y: 0 };
const LENGTH = 4;
type Ray = { id: string; degrees: number; thickness: number };
const ray = (id: string, degrees: number, thickness = 0.3): Ray => ({ id, degrees, thickness });
const wallOf = (r: Ray) => ({
  id: r.id,
  start: NODE,
  end: {
    x: Math.round((NODE.x + LENGTH * Math.cos((r.degrees * Math.PI) / 180)) * 1000) / 1000,
    y: Math.round(LENGTH * Math.sin((r.degrees * Math.PI) / 180) * 1000) / 1000,
  },
  thickness: r.thickness,
  height: 2.8,
});
const build = (rays: Ray[]) =>
  rays.reduce((p: Project, r) => addWall(p, wallOf(r)), createProject("p", "s"));
const area = (pieces: readonly (readonly Point[])[]) =>
  pieces.reduce((sum, piece) => sum + ringArea(piece), 0);

/** Area of the node drawn with pointed ends: every wall cut where its faces meet the faces of
 * its neighbours. Independent of the contours the program derives. */
function pointedArea(rays: Ray[]): number {
  const walls = rays
    .map((r) => {
      const end = wallOf(r).end;
      const d = Math.hypot(end.x - NODE.x, end.y - NODE.y);
      const u = { x: (end.x - NODE.x) / d, y: (end.y - NODE.y) / d };
      return { u, n: { x: -u.y, y: u.x }, h: r.thickness / 2, d, angle: Math.atan2(u.y, u.x) };
    })
    .sort((a, b) => a.angle - b.angle);
  const outline: Point[] = [];
  walls.forEach((a, i) => {
    const b = walls[(i + 1) % walls.length]!;
    const at = (w: typeof a, along: number, side: number) => ({
      x: NODE.x + w.u.x * along + w.n.x * w.h * side,
      y: NODE.y + w.u.y * along + w.n.y * w.h * side,
    });
    outline.push(at(a, a.d, -1), at(a, a.d, 1));
    const left = at(a, 0, 1),
      right = at(b, 0, -1);
    const cross = a.u.x * b.u.y - a.u.y * b.u.x;
    if (Math.abs(cross) < 1e-9) {
      outline.push(left);
      return;
    }
    const s = ((right.x - left.x) * b.u.y - (right.y - left.y) * b.u.x) / cross;
    outline.push({ x: left.x + a.u.x * s, y: left.y + a.u.y * s });
  });
  return ringArea(outline);
}

const measure = (p: Project, ids: string[]) => {
  const contours = connectedWallContours(p);
  const rings = ids.map((id) => contours.get(id)!);
  const fillers = wallNodeFillers(p);
  let overlap = 0;
  rings.forEach((ring, i) => {
    for (const other of rings.slice(i + 1)) overlap += area(overlapPieces(ring, other));
    for (const filler of fillers) overlap += area(overlapPieces(filler.points, ring));
  });
  fillers.forEach((filler, i) => {
    for (const other of fillers.slice(i + 1))
      overlap += area(overlapPieces(filler.points, other.points));
  });
  const walls = area(rings);
  return { fillers, walls, filled: walls + area(fillers.map((f) => f.points)), overlap };
};
const ids = (rays: Ray[]) => rays.map((r) => r.id);

test("right-angled nodes need no filler: the straight cut lies fully against the pair", () => {
  for (const rays of [
    [ray("a", 180), ray("b", 90), ray("c", 0)],
    [ray("a", 180), ray("b", 90), ray("c", 0), ray("d", -90)],
    [ray("a", 180), ray("c", 0), ray("b", 90)],
  ]) {
    const m = measure(build(rays), ids(rays));
    assert.deepEqual(m.fillers, []);
    assert.ok(Math.abs(m.walls - pointedArea(rays)) < 1e-9);
    assert.ok(m.overlap < 1e-9);
  }
  // No node at all: a plain corner.
  assert.deepEqual(wallNodeFillers(build([ray("a", 180), ray("b", 90)])), []);
});

test("an oblique node gets its filler: walls plus filler are the node without gap or overlap", () => {
  const cases: [string, Ray[], number, string][] = [
    ["Y 120°", [ray("a", 180), ray("b", 60), ray("c", -60)], 0.013, "b"],
    ["Y 90/135/135", [ray("a", 180), ray("b", 45), ray("c", -45)], 0.0039, "b"],
    ["L + 45° nach außen", [ray("a", 180), ray("b", 90), ray("c", -45)], 0.0225, "b"],
  ];
  for (const [name, rays, size, owner] of cases) {
    const m = measure(build(rays), ids(rays));
    assert.equal(m.fillers.length, 1, name);
    const filler = m.fillers[0]!;
    // It belongs to the wall the third wall butts against, lies at the node, counterclockwise.
    assert.equal(filler.wallId, owner, name);
    assert.deepEqual(filler.node, NODE, name);
    const [a, b, c] = filler.points;
    assert.ok((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0, name);
    assert.ok(Math.abs(ringArea(filler.points) - size) < 5e-5, name);
    // Before: a gap of exactly that size. After: the node with pointed ends, nothing twice.
    assert.ok(Math.abs(pointedArea(rays) - m.walls - ringArea(filler.points)) < 1e-9, name);
    assert.ok(Math.abs(m.filled - pointedArea(rays)) < 1e-9, name);
    assert.ok(m.overlap < 1e-9, name);
  }
});

test("oblique nodes whose straight cuts already close: no filler, no gap", () => {
  for (const rays of [
    [ray("a", 180), ray("c", 0), ray("b", 45)],
    [ray("a", 180), ray("c", 0), ray("b", 30)],
    [ray("a", 180), ray("b", 120), ray("c", 0)],
    [ray("a", 180), ray("b", 60), ray("c", 0), ray("d", -120)],
  ]) {
    const m = measure(build(rays), ids(rays));
    assert.deepEqual(m.fillers, []);
    assert.ok(Math.abs(m.walls - pointedArea(rays)) < 1e-9);
    assert.ok(m.overlap < 1e-9);
  }
});

test("a step is no gap: a thick wall at a thin corner and a wall that ends on one face", () => {
  // The end of the thick wall stands 15 cm proud of the thin wall: real geometry, not a gap.
  assert.deepEqual(
    wallNodeFillers(build([ray("a", 180, 0.2), ray("b", 90, 0.2), ray("c", 0, 0.5)])),
    [],
  );
  // The oblique wall ends fully on the face of B.
  assert.deepEqual(wallNodeFillers(build([ray("a", 180), ray("b", 90), ray("c", 30)])), []);
  // Axis on the wall face (Achslage „Außen“): four walls at one point, no filler made up.
  const outer = (id: string, from: [number, number], to: [number, number]) => ({
    id,
    start: { x: from[0], y: from[1] },
    end: { x: to[0], y: to[1] },
    thickness: 0.36,
    height: 2.8,
    bodyOffset: 0.18,
  });
  let p = createProject("p", "s");
  for (const w of [
    outer("a", [0, 0], [4, 0]),
    outer("b", [4, 0], [4, -3]),
    outer("c", [4, 0], [8, 0]),
    outer("d", [4, 0], [4, 3]),
  ])
    p = addWall(p, w);
  assert.deepEqual(wallNodeFillers(p), []);
});

test("the filler follows the model and is derived, never stored", () => {
  const rays = [ray("a", 180), ray("b", 60), ray("c", -60)];
  const p = build(rays);
  assert.equal(wallNodeFillers(p), wallNodeFillers(p));
  assert.equal(JSON.stringify(p).includes("filler"), false);
  // A thicker butting wall: a larger gap, still closed exactly.
  const thicker = updateWall(p, "c", { thickness: 0.5 });
  const changed = [rays[0]!, rays[1]!, { ...rays[2]!, thickness: 0.5 }];
  const m = measure(thicker, ["a", "b", "c"]);
  assert.equal(m.fillers.length, 1);
  assert.ok(ringArea(m.fillers[0]!.points) > 0.013);
  assert.ok(Math.abs(m.filled - pointedArea(changed)) < 1e-9);
  // The node dissolves: two walls form a corner, no filler is left.
  const corner = previewDeleteSelection(p, [{ kind: "wall", id: "c" }], undefined).result;
  assert.deepEqual(wallNodeFillers(corner), []);
});
