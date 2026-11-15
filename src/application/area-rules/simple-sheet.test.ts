import test from "node:test";
import assert from "node:assert/strict";
import { roomSimpleSheet } from "./area-sheet.ts";
import { roomAreaTable } from "./area-table.ts";
import { lineValue, readAreaRows } from "./area-table-reader.ts";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import { createDrawing } from "../drawing/actions.ts";
import { previewHatch } from "../hatches/actions.ts";
import { pickupToolDefaults } from "../tools/pickup.ts";
import { selectWorkingStorey } from "../storeys/working-storey.ts";
import { createLayerVisibilityPolicy, ALL_LAYERS_VISIBLE } from "../layers/visibility.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { overlapPieces, ringArea, subtractPieces } from "../../geometry/polygons/overlap.ts";
import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import type { Project } from "../../domain/project/schema.ts";

// The simplified room list (docs/RAUMLISTE.md, R6): deductions come from marked hatches only.
const rect = (x: number, y: number, w: number, h: number) => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
const room = { points: rect(0, 0, 4, 5) };
const fill = { color: "#888888", opacity: 0.4 };
const hatch = (p: Project, id: string, points: { x: number; y: number }[], percent?: number) =>
  createDrawing(p, p, id, {
    kind: "hatch",
    points,
    fill,
    ...(percent === undefined ? {} : { areaDeduction: { percent } }),
  });
const area = (pieces: readonly (readonly { x: number; y: number }[])[]) =>
  pieces.reduce((sum, piece) => sum + ringArea(piece), 0);

test("what is left of pieces outside other pieces adds up", () => {
  const whole = overlapPieces(rect(0, 0, 4, 4), rect(0, 0, 4, 4));
  const corner = overlapPieces(rect(0, 0, 4, 4), rect(2, 2, 5, 5));
  assert.ok(Math.abs(area(subtractPieces(whole, corner)) - 12) < 1e-9);
  // Nothing to take away, everything taken away, a piece in the middle.
  assert.ok(Math.abs(area(subtractPieces(whole, [])) - 16) < 1e-9);
  assert.equal(subtractPieces(corner, whole).length, 0);
  const middle = overlapPieces(rect(0, 0, 4, 4), rect(1, 1, 2, 2));
  assert.ok(Math.abs(area(subtractPieces(whole, middle)) - 12) < 1e-9);
  // A sloping cut.
  const slope = overlapPieces(rect(0, 0, 4, 4), [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 0, y: 4 },
  ]);
  assert.ok(Math.abs(area(subtractPieces(whole, slope)) - 8) < 1e-9);
});

test("a room without marked hatches counts in full", () => {
  const sheet = roomSimpleSheet(room, []);
  assert.deepEqual(
    [sheet.gross, sheet.sum, sheet.correction, sheet.area, sheet.deductions.length],
    [20, 20, 0, 20, 0],
  );
  assert.deepEqual(
    sheet.parts.map((p) => [p.a, p.b, p.half]),
    [[4, 5, false]],
  );
});

test("the covered part comes off at the share of the hatch", () => {
  // Inside the room: 2 × 1,5 m at 50 %.
  const inside = roomSimpleSheet(room, [{ points: rect(1, 1, 2, 1.5), percent: 50 }]);
  assert.deepEqual(
    inside.deductions.map((d) => [d.percent, d.parts.map((p) => [p.a, p.b]), d.sum]),
    [[50, [[1.5, 2]], 1.5]],
  );
  assert.equal(inside.area, 18.5);
  // Reaching out of the room: only the part inside counts (1 × 5 of a 3 × 9 hatch).
  const across = roomSimpleSheet(room, [{ points: rect(3, -2, 3, 9), percent: 100 }]);
  assert.deepEqual(
    across.deductions.map((d) => [d.percent, d.parts.map((p) => [p.a, p.b]), d.sum]),
    [[100, [[1, 5]], 5]],
  );
  assert.equal(across.area, 15);
  // Touching the room at an edge or lying beside it: nothing comes off.
  const beside = roomSimpleSheet(room, [
    { points: rect(4, 0, 2, 5), percent: 100 },
    { points: rect(10, 10, 1, 1), percent: 100 },
  ]);
  assert.deepEqual([beside.deductions.length, beside.area], [0, 20]);
  // Over the whole room at 100 %: nothing is left, and never less than nothing.
  assert.equal(roomSimpleSheet(room, [{ points: rect(-1, -1, 9, 9), percent: 100 }]).area, 0);
  // A sloping hatch gives a line with „/ 2“.
  const slope = roomSimpleSheet(room, [
    {
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 0, y: 2 },
      ],
      percent: 100,
    },
  ]);
  assert.deepEqual(
    slope.deductions[0]!.parts.map((p) => [p.a, p.b, p.half, p.area]),
    [[2, 2, true, 2]],
  );
  assert.equal(slope.area, 18);
});

test("where marked hatches lie over each other the higher share alone counts", () => {
  // 2 × 2 at 100 % and 3 × 2 at 50 % share a strip of 1 × 2.
  const sheet = roomSimpleSheet(room, [
    { points: rect(1, 0, 3, 2), percent: 50 },
    { points: rect(0, 0, 2, 2), percent: 100 },
  ]);
  assert.deepEqual(
    sheet.deductions.map((d) => [d.percent, d.sum]),
    [
      [100, 4],
      // 3 × 2 less the shared 1 × 2, by half.
      [50, 2],
    ],
  );
  assert.equal(sheet.area, 14);
  // The same hatch twice takes the area once.
  const twice = roomSimpleSheet(room, [
    { points: rect(0, 0, 2, 2), percent: 50 },
    { points: rect(0, 0, 2, 2), percent: 50 },
  ]);
  assert.deepEqual([twice.deductions.length, twice.area], [1, 18]);
});

function building(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  p = addRoom(p, { id: "a", points: rect(0, 0, 4, 5), name: "Wohnen" });
  // A terrace: its kind does not matter in the simplified list.
  p = addRoom(p, {
    id: "b",
    points: rect(5, 0, 3, 4),
    name: "Terrasse",
    livingArea: { use: "outdoor" },
  } as Parameters<typeof addRoom>[1]);
  // One marked hatch over both rooms, one unmarked hatch, one marked hatch on the other storey.
  p = hatch(p, "h1", rect(3, 0, 3, 2), 50);
  p = hatch(p, "h2", rect(0, 3, 4, 2));
  p = selectWorkingStorey(p, p, "og");
  p = hatch(p, "h3", rect(0, 0, 4, 5), 100);
  return selectWorkingStorey(p, p, "eg");
}

test("the simplified table: marked hatches of the own storey, each room its part", () => {
  const p = building();
  const table = roomAreaTable(p, "simple");
  assert.deepEqual(
    table.rooms.map((r) => [r.number, r.sheet.gross, r.sheet.area]),
    [
      // 1 × 2 of the hatch lies in each room, by half.
      ["R-001", 20, 19],
      ["R-002", 12, 11],
    ],
  );
  assert.equal(table.total, 30);
  const at = table.rows.findIndex((row) => row[0] === "R-001");
  assert.deepEqual(table.rows.slice(at, at + 8), [
    ["R-001", "Wohnen", "19,0000"],
    ["Fläche"],
    ["1:", "4,0000 * 5,0000", "", "", "=", "20,0000"],
    ["Summe:", "", "", "", "", "20,0000"],
    ["Schraffurabzug"],
    ["1:", "1,0000 * 2,0000", "", "", "=", "2,0000"],
    ["Summe (50%)", "", "", "", "", "1,0000"],
    ["Rundungskorrektur:", "", "", "", "", "0,0000"],
  ]);
  // The reader of the WoFlV program takes the sheet as it takes the other one.
  const read = readAreaRows(table.rows)!;
  assert.deepEqual(
    read.map((r) => [r.number, r.area, r.lines.map((l) => [lineValue(l.formula), l.deduction])]),
    [
      [
        "R-001",
        19,
        [
          [20, false],
          [2, true],
        ],
      ],
      [
        "R-002",
        11,
        [
          [12, false],
          [2, true],
        ],
      ],
    ],
  );
  // The WoFlV list does not know the hatches: the terrace counts by a quarter, the room in full.
  assert.deepEqual(
    roomAreaTable(p).rooms.map((r) => r.sheet.area),
    [20, 3],
  );
});

test("the hatch carries the deduction: created, changed, removed, picked up, stored", () => {
  let p = building();
  const marked = () => storeyOf(p).hatches.find((h) => h.id === "h1")!;
  assert.deepEqual(marked().areaDeduction, { percent: 50 });
  assert.equal("areaDeduction" in storeyOf(p).hatches.find((h) => h.id === "h2")!, false);
  const update = (areaDeduction: { percent: number } | undefined) =>
    previewHatch(p, p, { projectId: p.id, kind: "update", id: "h1", changes: { areaDeduction } });
  p = update({ percent: 75 });
  assert.deepEqual(marked().areaDeduction, { percent: 75 });
  assert.equal(roomAreaTable(p, "simple").rooms[0]!.sheet.area, 18.5);
  // The pipette takes the deduction along.
  const visibility = createLayerVisibilityPolicy(p, ALL_LAYERS_VISIBLE);
  const picked = pickupToolDefaults(p, visibility, { kind: "hatch", id: "h1" });
  assert.deepEqual(picked?.tool === "hatch" && picked.values.areaDeduction, { percent: 75 });
  // 0 % and more than 100 % are refused.
  assert.throws(() => update({ percent: 0 }));
  assert.throws(() => update({ percent: 101 }));
  // Stored and read back; a file of schema 73 is read as the current one.
  assert.equal(PROJECT_SCHEMA_VERSION, 74);
  const stored = JSON.parse(serializeProject(p));
  assert.deepEqual(
    storeyOf(loadProjectData(stored)).hatches.find((h) => h.id === "h1")!.areaDeduction,
    { percent: 75 },
  );
  p = update(undefined);
  assert.equal("areaDeduction" in marked(), false);
  assert.equal(roomAreaTable(p, "simple").rooms[0]!.sheet.area, 20);
  const old = { ...JSON.parse(serializeProject(p)), schemaVersion: 73 };
  assert.equal(loadProjectData(old).schemaVersion, 74);
});
