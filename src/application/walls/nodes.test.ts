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

// PR-N2a (docs/WALL_JUNCTIONS.md): the node cases worked through on 13.11.2026, kept as they are.
const NODE: [number, number] = [4, 0];
/** A wall from the node in a direction (degrees, counterclockwise from east), 4 m long. */
const ray = (id: string, degrees: number, thickness = 0.3, bodyOffset?: number) => {
  const end: [number, number] = [
    Math.round((4 + 4 * Math.cos((degrees * Math.PI) / 180)) * 1000) / 1000,
    Math.round(4 * Math.sin((degrees * Math.PI) / 180) * 1000) / 1000,
  ];
  return { ...wall(id, NODE, end, thickness), ...(bodyOffset !== undefined ? { bodyOffset } : {}) };
};
const outer = (id: string, a: [number, number], b: [number, number]) => ({
  ...wall(id, a, b, 0.36),
  bodyOffset: 0.18,
});

test("oblique and eccentric nodes that work: one pair, the others butt against it", () => {
  const cases: [string, ReturnType<typeof wall>[], string[]][] = [
    ["Y 120°", [ray("a", 180), ray("b", 60), ray("c", -60)], ["c>b"]],
    ["Y 90/135/135", [ray("a", 180), ray("b", 45), ray("c", -45)], ["c>b"]],
    ["L + 45° nach außen", [ray("a", 180), ray("b", 90), ray("c", -45)], ["c>b"]],
    ["L + 30° nach außen", [ray("a", 180), ray("b", 90), ray("c", 30)], ["c>b"]],
    ["gerade + 45°", [ray("a", 180), ray("c", 0), ray("b", 45)], ["b>a"]],
    ["gerade + 30°", [ray("a", 180), ray("c", 0), ray("b", 30)], ["b>a"]],
    ["schräge Ecke 60° + dritte", [ray("a", 180), ray("b", 120), ray("c", 0)], ["c>b"]],
    ["schräges Kreuz", [ray("a", 180), ray("b", 60), ray("c", 0), ray("d", -120)], ["c>b", "d>a"]],
    [
      "dicke Wand an dünner Ecke",
      [ray("a", 180, 0.2), ray("b", 90, 0.2), ray("c", 0, 0.5)],
      ["c>b"],
    ],
    [
      "Achse außen: L + Außenwand",
      [outer("a", [0, 0], [4, 0]), outer("b", [4, 0], [4, 3]), outer("c", [4, 0], [8, 0])],
      ["c>b"],
    ],
    [
      "Achse außen: L + Innenwand",
      [outer("a", [0, 0], [4, 0]), outer("b", [4, 0], [4, 3]), wall("c", [4, 0], [4, -3], 0.115)],
      ["c>a"],
    ],
    [
      "Achse außen: gerade + Innenwand innen",
      [outer("a", [0, 0], [4, 0]), outer("c", [4, 0], [8, 0]), wall("b", [4, 0], [4, 3], 0.115)],
      ["b>a"],
    ],
    [
      "Achse außen: gerade + Innenwand außen",
      [outer("a", [0, 0], [4, 0]), outer("c", [4, 0], [8, 0]), wall("b", [4, 0], [4, -3], 0.115)],
      ["b>a"],
    ],
  ];
  for (const [name, walls, tees] of cases) {
    const p = build(...walls);
    assert.equal(storeyOf(p).wallJoins.length, 1, name);
    assert.deepEqual(relations(p).tees, tees, name);
    assert.equal(connectedWallSolids(p).length, walls.length, name);
    valid(p);
  }
});

test("what a node cannot take is refused in plain words; the model stays", () => {
  // A wall into the inside angle of a corner.
  const corner = build(ray("a", 180), ray("b", 90));
  assert.throws(
    () => addWall(corner, ray("c", 135)),
    /Wandknoten: Die neue Wand läge auf einer Wand des Knotens oder liefe in den Innenwinkel/,
  );
  // A wall along a wall of the node.
  assert.throws(() => addWall(corner, wall("c", NODE, [4, 2])), /Wandknoten: Die neue Wand läge/);
  assert.deepEqual(relations(corner), { joins: ["ab"], tees: [] });
  // A fifth wall.
  const cross = build(ray("a", 180), ray("b", 90), ray("c", 0), ray("d", -90));
  assert.throws(
    () => addWall(cross, ray("e", 45)),
    /Wandknoten: An dieser Wandfläche stößt am Knoten schon eine Wand an.*Mehr als vier Wände/,
  );
  assert.equal(storeyOf(cross).walls.length, 4);
});

test("axis on the wall face: after a wall leaves, the walls whose bodies touch form the pair", () => {
  // Bodies: a above its axis to the west, b east of its axis going down, c above its axis to
  // the east, d west of its axis going up. b and d share the axis line but touch in one point.
  const a = outer("a", [0, 0], [4, 0]);
  const b = outer("b", [4, 0], [4, -3]);
  const c = outer("c", [4, 0], [8, 0]);
  const d = outer("d", [4, 0], [4, 3]);
  const node = build(a, b, c, d);
  valid(node);
  const left = remove(node, ["a"]);
  valid(left);
  const { joins, tees } = relations(left);
  assert.equal(joins.length, 1);
  assert.notDeepEqual(joins, ["bd"]);
  assert.equal(tees.length, 1);
  assert.equal(connectedWallSolids(left).length, 3);
  // With centred axes the straight pair still wins (unchanged from PR-N1).
  assert.deepEqual(relations(remove(build(A, B, C, D), ["a"])), { joins: ["bd"], tees: ["c>b"] });
});
