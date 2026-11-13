import test from "node:test";
import assert from "node:assert/strict";
import { storeyOf } from "../../domain/storeys/access.ts";
import { serializeProject, deserializeProject } from "../../lib/bim/model.ts";
import { createProject } from "../projects/create.ts";
import { validateProject, type Project } from "../../domain/project/schema.ts";
import { addWall, updateWall } from "./actions.ts";
import { createHistory } from "../history/project-history.ts";
import {
  connectedWallContours,
  connectedWallSolids,
} from "../../domain/elements/wall/connections.ts";
import { previewDeleteSelection } from "../elements/delete.ts";
import { beginSelectionMove, previewSelectionMove } from "../selection/move.ts";

// Wall nodes (docs/WALL_JUNCTIONS.md, Mehrfachanschluss): a corner or straight joint plus walls
// that butt against it.
const wall = (id: string, a: [number, number], b: [number, number], thickness = 0.3) => ({
  id,
  start: { x: a[0], y: a[1] },
  end: { x: b[0], y: b[1] },
  thickness,
  height: 2.8,
});
const A = wall("a", [0, 0], [4, 0]);
const B = wall("b", [4, 0], [4, 3]);
const C = wall("c", [4, 0], [8, 0]);
const D = wall("d", [4, 0], [4, -3]);
const build = (...walls: ReturnType<typeof wall>[]) =>
  walls.reduce((p, w) => addWall(p, w), createProject("p", "s"));
/** Relations in short: joins as "ab", Ts as "c>b" (incoming > host). */
const relations = (p: Project) => {
  const s = storeyOf(p);
  return {
    joins: s.wallJoins.map((j) => j.first.wallId + j.second.wallId).sort(),
    tees: s.wallTJunctions.map((r) => r.incoming.wallId + ">" + r.hostWallId).sort(),
  };
};
const valid = (p: Project) => validateProject(JSON.parse(JSON.stringify(p)));
const targets = (ids: string[]) => ids.map((id) => ({ kind: "wall" as const, id }));
const remove = (p: Project, ids: string[]) =>
  previewDeleteSelection(p, targets(ids), undefined).result;
const move = (source: Project, ids: string[], dx: number, dy: number) => {
  const p = createHistory(source).present;
  const session = beginSelectionMove(p, targets(ids), { x: 0, y: 0 });
  return previewSelectionMove(session, p, targets(ids), { x: dx, y: dy });
};

test("a third wall at an L corner butts against the wall it meets squarely", () => {
  const east = build(A, B, C);
  assert.deepEqual(relations(east), { joins: ["ab"], tees: ["c>b"] });
  // The new wall starts at the outer face of B; the corner of A and B keeps its mitre.
  const contours = connectedWallContours(east);
  assert.deepEqual(
    contours.get("c")!.map((p) => [p.x, p.y]),
    [
      [4.15, -0.15],
      [8, -0.15],
      [8, 0.15],
      [4.15, 0.15],
    ],
  );
  assert.deepEqual(
    contours.get("a")!.map((p) => [p.x, p.y]),
    connectedWallContours(build(A, B))
      .get("a")!
      .map((p) => [p.x, p.y]),
  );
  assert.deepEqual(relations(build(A, B, D)), { joins: ["ab"], tees: ["d>a"] });
  valid(east);
});

test("four walls form a cross; every wall gets its solid", () => {
  const cross = build(A, B, C, D);
  assert.deepEqual(relations(cross), { joins: ["ab"], tees: ["c>b", "d>a"] });
  assert.equal(connectedWallSolids(cross).length, 4);
  valid(cross);
});

test("a wall meets a straight joint of two walls", () => {
  const p = build(A, C, B);
  assert.deepEqual(relations(p), { joins: ["ac"], tees: ["b>a"] });
  assert.equal(connectedWallContours(p).get("b")![0]!.y, 0.15);
});

test("thin, thick and oblique walls fit at a node", () => {
  for (const third of [
    wall("c", [4, 0], [8, 0], 0.12),
    wall("c", [4, 0], [8, 0], 0.5),
    wall("c", [4, 0], [7, -3]),
  ]) {
    const p = build(A, B, third);
    assert.equal(storeyOf(p).wallTJunctions.length, 1);
    valid(p);
  }
});

test("a wall along a wall of the node is refused; the model stays", () => {
  const corner = build(A, B);
  assert.throws(() => addWall(corner, wall("e", [4, 0], [4, 5])), /Eckpartner|Richtung|Knoten/);
  assert.deepEqual(relations(corner), { joins: ["ab"], tees: [] });
});

test("thickness changes keep the node", () => {
  const node = build(A, B, C);
  for (const id of ["a", "b", "c"]) {
    const p = updateWall(node, id, { thickness: 0.2 });
    assert.deepEqual(relations(p), { joins: ["ab"], tees: ["c>b"] });
    valid(p);
  }
});

test("the node survives saving and loading", () => {
  const cross = build(A, B, C, D);
  const loaded = deserializeProject(serializeProject(cross));
  assert.deepEqual(relations(loaded), relations(cross));
  assert.deepEqual([...connectedWallContours(loaded)], [...connectedWallContours(cross)]);
});

test("deleting a wall of the node connects the walls that stay", () => {
  const cross = build(A, B, C, D);
  // Without A: B and D form a straight joint, C butts against it.
  assert.deepEqual(relations(remove(cross, ["a"])), { joins: ["bd"], tees: ["c>b"] });
  assert.deepEqual(relations(remove(cross, ["b"])), { joins: ["ac"], tees: ["d>a"] });
  assert.deepEqual(relations(remove(cross, ["c"])), { joins: ["ab"], tees: ["d>a"] });
  assert.deepEqual(relations(remove(cross, ["d"])), { joins: ["ab"], tees: ["c>b"] });
  // Two walls stay: they form a corner.
  assert.deepEqual(relations(remove(build(A, B, C), ["a"])), { joins: ["bc"], tees: [] });
  assert.deepEqual(relations(remove(cross, ["a", "c"])), { joins: ["bd"], tees: [] });
  for (const id of ["a", "b", "c", "d"]) valid(remove(cross, [id]));
});

test("moving walls of the node: both sides are connected again", () => {
  const cross = build(A, B, C, D);
  assert.deepEqual(relations(move(cross, ["a"], 1, 2)), { joins: ["bd"], tees: ["c>b"] });
  assert.deepEqual(relations(move(cross, ["c"], 1, 2)), { joins: ["ab"], tees: ["d>a"] });
  assert.deepEqual(relations(move(cross, ["d"], 1, 2)), { joins: ["ab"], tees: ["c>b"] });
  // Two walls leave together: each pair forms its own corner.
  assert.deepEqual(relations(move(cross, ["c", "d"], 1, 2)), { joins: ["ab", "cd"], tees: [] });
  // The whole node moves unchanged.
  const all = move(cross, ["a", "b", "c", "d"], 1, 2);
  assert.deepEqual(relations(all), relations(cross));
  assert.deepEqual(storeyOf(all).walls.find((w) => w.id === "d")!.start, { x: 5, y: 2 });
  for (const ids of [["a"], ["b"], ["c"], ["d"], ["a", "b"], ["a", "b", "c", "d"]])
    valid(move(cross, ids, 1, 2));
});

test("dragging an end away from the node", () => {
  const node = build(A, B, C);
  // The butting wall leaves: the corner stays.
  assert.deepEqual(relations(updateWall(node, "c", { start: { x: 5, y: 1 } })), {
    joins: ["ab"],
    tees: [],
  });
  // A wall of the corner leaves: the two that stay form the corner.
  const left = updateWall(node, "a", { end: { x: 3, y: -1 } });
  assert.deepEqual(relations(left), { joins: ["bc"], tees: [] });
  valid(left);
});
