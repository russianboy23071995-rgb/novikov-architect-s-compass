import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../projects/create.ts";
import { addWall } from "./actions.ts";
import { createHistory } from "../history/project-history.ts";
import { enclosedRoomOutline } from "../rooms/enclosure.ts";
import { connectedWallSolids } from "../../domain/elements/wall/connections.ts";
import { wallNodeFillers } from "../../domain/elements/wall/node-fillers.ts";
import { wallPlanOutlines } from "../../rendering/viewport/wall-plan-outline.ts";
import { buildSolid } from "../../rendering/viewport/storey-solid.ts";
import { derivePlanScene } from "../../rendering/viewport/plan-scene.ts";
import { ringArea } from "../../geometry/polygons/overlap.ts";
import type { Point, Project } from "../../domain/project/schema.ts";

// Füllstück am Wandknoten in use (docs/WALL_JUNCTIONS.md, PR-F2): rooms, plan strokes and the
// body read the filler as part of its wall.
const wall = (id: string, a: [number, number], b: [number, number]) => ({
  id,
  start: { x: a[0], y: a[1] },
  end: { x: b[0], y: b[1] },
  thickness: 0.3,
  height: 2.8,
});
/** A Y node at (4, 0): A to the west, B up to the right, C down to the right; D and E close
 * the room between A and C. */
const yRoom = () =>
  [
    wall("a", [4, 0], [0, 0]),
    wall("b", [4, 0], [6, 3.464]),
    wall("c", [4, 0], [6, -3.464]),
    wall("d", [0, 0], [0, -3.464]),
    wall("e", [0, -3.464], [6, -3.464]),
  ].reduce((p: Project, w) => addWall(p, w), createProject("p", "s"));
const near = (p: Point, x: number, y: number) => Math.hypot(p.x - x, p.y - y) < 0.005;
const has = (points: readonly Point[], x: number, y: number) => points.some((p) => near(p, x, y));

test("a room at an oblique node ends at the filler, not in the gap", () => {
  const p = yRoom();
  const [filler] = wallNodeFillers(p);
  assert.ok(filler);
  const outline = enclosedRoomOutline(p, { x: 2, y: -1.5 });
  // The corner of the room is where the faces of A and C meet …
  assert.ok(has(outline, 3.913, -0.15));
  // … not the two corners of the gap the straight cut of C leaves.
  assert.ok(!has(outline, 4.087, -0.15));
  assert.ok(!has(outline, 4, -0.3));
  // The room is a plain quadrilateral between four wall faces.
  assert.equal(outline.length, 4);
  // Its area is the area between the faces: smaller by the gap than the walls alone give.
  const inner: Point[] = [
    { x: 0.15, y: -0.15 },
    { x: 3.913, y: -0.15 },
    { x: 3.913 + 3.164 / Math.sqrt(3), y: -3.314 },
    { x: 0.15, y: -3.314 },
  ];
  assert.ok(Math.abs(ringArea(outline) - ringArea(inner)) < 0.002);
});

test("the plan draws wall and filler as one body: no seam, one new outer stroke", () => {
  const p = yRoom();
  const outlines = wallPlanOutlines(p, new Set(["a", "b", "c", "d", "e"]));
  const strokes = [...outlines.values()].flat();
  const stroke = (x1: number, y1: number, x2: number, y2: number) =>
    strokes.some(
      (s) =>
        (near(s.start, x1, y1) && near(s.end, x2, y2)) ||
        (near(s.start, x2, y2) && near(s.end, x1, y1)),
    );
  // The filler closes the face of C up to the face of A: that stroke is drawn, for wall B.
  assert.ok(stroke(4, -0.3, 3.913, -0.15));
  assert.ok(outlines.get("b")!.some((s) => near(s.start, 4, -0.3) || near(s.end, 4, -0.3)));
  // No stroke between filler and wall: along the cut of C and along the face of A.
  assert.ok(!stroke(4.087, -0.15, 4, -0.3));
  assert.ok(!strokes.some((s) => near(s.start, 4.087, -0.15) && near(s.end, 3.913, -0.15)));
  assert.ok(!strokes.some((s) => near(s.end, 4.087, -0.15) && near(s.start, 3.913, -0.15)));
  // The face of A ends where the filler begins.
  assert.ok(
    outlines.get("a")!.some((s) => near(s.start, 3.913, -0.15) || near(s.end, 3.913, -0.15)),
  );
  // With wall B hidden its filler is not drawn.
  const hidden = wallPlanOutlines(p, new Set(["a", "c", "d", "e"]));
  assert.ok(
    ![...hidden.values()].flat().some((s) => near(s.start, 4, -0.3) && near(s.end, 3.913, -0.15)),
  );
  // The plan scene hands the filler to the wall it counts to.
  const scene = derivePlanScene(p, () => true);
  assert.equal(scene.fillers.get("b")!.length, 1);
  assert.equal(scene.fillers.get("a"), undefined);
});

test("the body in 3D and in sections contains the filler as part of its wall", () => {
  const p = yRoom();
  const [filler] = wallNodeFillers(p);
  const solid = buildSolid(createHistory(p).present);
  const walls = connectedWallSolids(p);
  const wallVolume = walls.reduce((sum, w) => sum + w.volume, 0);
  const fillerVolume = ringArea(filler!.points) * 2.8;
  assert.ok(Math.abs(solid.volume - wallVolume - fillerVolume) < 1e-9);
  assert.ok(Math.abs(fillerVolume - 0.0364) < 0.0005);
  // Five more faces for wall B: bottom, top and three sides, from the floor to the wall top.
  const before = walls.find((w) => w.wallId === "b")!.faces.length;
  const faces = solid.faces.filter((f) => f.wallId === "b");
  assert.equal(faces.length, before + 5);
  const extra = faces.slice(-5);
  assert.deepEqual(extra[0]!.normal, [0, 0, -1]);
  assert.deepEqual(extra[1]!.normal, [0, 0, 1]);
  assert.ok(extra[1]!.vertices.every((v) => v[2] === 2.8));
  for (const side of extra.slice(2)) {
    assert.equal(side.vertices.length, 4);
    assert.equal(side.normal[2], 0);
    assert.ok(Math.abs(Math.hypot(side.normal[0], side.normal[1]) - 1) < 1e-12);
  }
  // A right-angled node changes nothing in the body.
  const square = [
    wall("a", [4, 0], [0, 0]),
    wall("b", [4, 0], [4, 3]),
    wall("c", [4, 0], [8, 0]),
  ].reduce((q: Project, w) => addWall(q, w), createProject("p", "s"));
  assert.ok(
    Math.abs(
      buildSolid(createHistory(square).present).volume -
        connectedWallSolids(square).reduce((sum, w) => sum + w.volume, 0),
    ) < 1e-9,
  );
});
