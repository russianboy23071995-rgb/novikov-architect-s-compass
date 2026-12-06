import test from "node:test";
import assert from "node:assert/strict";
import {
  angleText,
  nearRightEdges,
  nearRightFindings,
  nearRightText,
  squaredOutline,
  straightenAll,
  straightenEdge,
  straightenProject,
  straightenRoom,
} from "./right-angles.ts";
import { roomSimpleSheet } from "./area-sheet.ts";
import { roomWoflvExport } from "./woflv-export.ts";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import type { Project } from "../../domain/project/schema.ts";
import type { Point2 } from "../../geometry/primitives/point.ts";

// Almost right angles (docs/WOFLV_SCHNITTSTELLE.md, W2/W3).
const rad = (deg: number) => (deg * Math.PI) / 180;
/** 5 × 4 m, the right wall drawn at `deg` to the bottom wall, the top wall level. */
const crooked = (deg: number): Point2[] => [
  { x: 0, y: 0 },
  { x: 5, y: 0 },
  { x: 5 + 4 * Math.cos(rad(deg)), y: 4 * Math.sin(rad(deg)) },
  { x: 0, y: 4 * Math.sin(rad(deg)) },
];
const turned = (points: Point2[], deg: number) =>
  points.map((p) => ({
    x: p.x * Math.cos(rad(deg)) - p.y * Math.sin(rad(deg)) + 12,
    y: p.x * Math.sin(rad(deg)) + p.y * Math.cos(rad(deg)) - 3,
  }));
const parts = (points: Point2[]) =>
  roomSimpleSheet({ points }, []).parts.map((p) => `${p.shape} ${p.a} × ${p.b}`);

test("near right: found with side, angle and offset; exact and slanting walls are not", () => {
  const [edge, ...rest] = nearRightEdges(crooked(89.99));
  assert.equal(rest.length, 0);
  assert.equal(edge!.edge, 1);
  assert.equal(edge!.side, "rechts");
  // The corner where the wall starts, at the bottom wall: 180° − 89,99°.
  assert.equal(nearRightText(edge!), "Wand rechts 90,01° (Versatz 1 mm)");
  assert.equal(
    nearRightText(nearRightEdges(crooked(90.3))[0]!),
    "Wand rechts 89,70° (Versatz 21 mm)",
  );
  assert.equal(nearRightEdges(crooked(90)).length, 0);
  assert.equal(nearRightEdges(crooked(87)).length, 0);
  assert.equal(nearRightEdges(turned(crooked(89.99), 30)).length, 1);
  assert.equal(angleText(89.996), "89,996°");
});

test("straighten: the end slides along the next wall; the room becomes right-angled", () => {
  const next = straightenEdge(crooked(89.98), 1)!;
  assert.ok(Math.abs(next[2]!.x - 5) < 1e-6);
  // The top wall keeps its direction and its height.
  assert.ok(Math.abs(next[2]!.y - crooked(89.98)[2]!.y) < 1e-6);
  assert.equal(nearRightEdges(next).length, 0);
  assert.deepEqual(parts(next), ["rect 4 × 5"]);
  assert.equal(nearRightEdges(straightenAll(turned(crooked(90.4), 30))).length, 0);
});

test("W3: 89.99° gives the same parts and area as 90°, also in a turned room", () => {
  assert.deepEqual(parts(crooked(89.99)), ["triangle 0.0007 × 4", "rect 4 × 5"]);
  for (const points of [crooked(89.99), turned(crooked(89.99), 30), crooked(89.97)]) {
    const result = squaredOutline(points);
    assert.equal(result.changed, true);
    assert.deepEqual(parts(result.points), ["rect 4 × 5"]);
  }
  assert.equal(squaredOutline(crooked(90)).changed, false);
  assert.equal(squaredOutline(crooked(87)).changed, false);
});

test("W3: a sliver under 0.05 m² is squared, a larger one stays a part", () => {
  // 0.3° on 4 m: sliver 0.042 m² → squared; the side is the mean of 5 and 4,979, on half cm.
  assert.deepEqual(parts(squaredOutline(crooked(90.3)).points), ["rect 3.9999 × 4.99"]);
  assert.deepEqual(parts(squaredOutline(crooked(90.08)).points), ["rect 4 × 4.995"]);
  // 0.4° on a 6 m wall: sliver 0.126 m² → stays.
  const long: Point2[] = [
    { x: 0, y: 0 },
    { x: 5, y: 0 },
    { x: 5 + 6 * Math.cos(rad(90.4)), y: 6 * Math.sin(rad(90.4)) },
    { x: 0, y: 6 },
  ];
  assert.deepEqual(parts(squaredOutline(long).points), ["rect 4.9581 × 6", "triangle 0.0419 × 6"]);
});

test("W2/W3 in the file: squared parts, the same area as at 90°, notes", () => {
  const room = (points: Point2[]) => {
    let p: Project = createStandardProject("p", "eg", "og");
    p = addRoom(p, { id: "kind", points, name: "Kind" });
    return roomWoflvExport(p, "simple", { exportedAt: "2026-12-06T10:00:00.000Z", appVersion: "t" })
      .rooms[0]!;
  };
  const exact = room(crooked(90)),
    almost = room(crooked(89.99));
  assert.deepEqual(almost.parts, exact.parts);
  assert.deepEqual(almost.outline, exact.outline);
  assert.equal(almost.netArea, exact.netArea);
  assert.equal(almost.result, exact.result);
  assert.deepEqual(exact.notes, []);
  assert.deepEqual(almost.notes, [
    "fast rechter Winkel: 90,01°",
    "Fast rechte Winkel sind in dieser Datei begradigt.",
    "Fläche in der Raumliste der CAD (ohne Begradigen): 20,0014 m²",
  ]);
});

test("W2 in the project: the list names the room; straighten one, then all, undoably", () => {
  let p: Project = createStandardProject("p", "eg", "og");
  p = addRoom(p, { id: "kind", points: crooked(89.98), name: "Kind", number: "R-013" } as never);
  p = addRoom(p, {
    id: "bad",
    points: turned(crooked(90.2), 15),
    name: "Bad",
    number: "R-014",
  } as never);
  p = addRoom(p, { id: "flur", points: crooked(90), name: "Flur", number: "R-015" } as never);
  const findings = nearRightFindings(p);
  assert.deepEqual(
    findings.map((f) => `${f.room}: ${f.text}`),
    [
      "R-013 Kind: Wand rechts 90,02° (Versatz 1 mm)",
      "R-014 Bad: Wand rechts 89,80° (Versatz 14 mm)",
    ],
  );
  const one = straightenRoom(p, "kind", findings[0]!.edge.edge);
  assert.deepEqual(
    nearRightFindings(one).map((f) => f.roomId),
    ["bad"],
  );
  assert.equal(straightenRoom(p, "flur", null), p);
  assert.deepEqual(nearRightFindings(straightenProject(p)), []);
  // The model before stays as it was.
  assert.equal(nearRightFindings(p).length, 2);
});
