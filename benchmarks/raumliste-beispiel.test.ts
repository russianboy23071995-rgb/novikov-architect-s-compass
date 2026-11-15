import test from "node:test";
import assert from "node:assert/strict";
import { raumlisteBeispielProject } from "./raumliste-beispiel.ts";
import { roomAreaTable } from "../src/application/area-rules/area-table.ts";
import { lineValue, readAreaRows } from "../src/application/area-rules/area-table-reader.ts";
import { livingSchedule } from "../src/application/area-rules/schedule.ts";

// The example building of the room list (docs/RAUMLISTE.md, R2): a real roof over real rooms.
test("the example: every room is read, and the areas are those of the living area calculation", () => {
  const p = raumlisteBeispielProject();
  const table = roomAreaTable(p);
  assert.equal(table.rooms.length, 8);
  assert.ok(table.rooms.every((room) => room.problem === null));
  const read = readAreaRows(table.rows)!;
  assert.deepEqual(
    read.map((r) => r.number),
    ["R-001", "R-002", "R-003", "R-004", "R-005", "R-006", "R-007", "R-008"],
  );
  // The rooms that count as living area state what NOVIKOV's own calculation states.
  const living = new Map(
    livingSchedule(p).storeys.flatMap((s) => s.rooms.map((r) => [r.number, r.result] as const)),
  );
  for (const room of table.rooms) {
    const result = living.get(room.number)!;
    if (result.use === "none") assert.equal(room.sheet.area, room.sheet.gross);
    else assert.ok(Math.abs(room.sheet.area - result.livingArea) < 0.0002, room.number);
  }
});

test("the example: a room under the roof slope loses its low parts as in the template", () => {
  const table = roomAreaTable(raumlisteBeispielProject());
  const bedroom = table.rooms.find((room) => room.number === "R-007")!.sheet;
  // 4 × 5 m; the underside reaches 1 m at y = 0,50 and 2 m at y = 1,50.
  assert.equal(bedroom.gross, 20);
  assert.deepEqual(
    bedroom.deductions.map((d) => [d.label, d.percent, d.parts.map((p) => [p.a, p.b]), d.sum]),
    [
      ["Lichte Höhe unter 1 m", 100, [[0.5, 4]], 2],
      ["Lichte Höhe 1 m bis unter 2 m", 50, [[1, 4]], 2],
    ],
  );
  assert.equal(bedroom.area, 16);
  const at = table.rows.findIndex((row) => row[0] === "R-007");
  assert.deepEqual(table.rows.slice(at, at + 11), [
    ["R-007", "Schlafen", "16,0000"],
    ["Fläche"],
    ["1:", "4,0000 * 5,0000", "", "", "=", "20,0000"],
    ["Summe:", "", "", "", "", "20,0000"],
    ["Schraffurabzug"],
    ["1:", "0,5000 * 4,0000", "", "", "=", "2,0000"],
    ["Summe (100%)", "", "", "", "", "2,0000"],
    ["Schraffurabzug"],
    ["1:", "1,0000 * 4,0000", "", "", "=", "4,0000"],
    ["Summe (50%)", "", "", "", "", "2,0000"],
    ["Rundungskorrektur:", "", "", "", "", "0,0000"],
  ]);
  // The reader sees one plain line and two lines of deduction.
  const read = readAreaRows(table.rows)!.find((room) => room.number === "R-007")!;
  assert.deepEqual(
    read.lines.map((l) => [lineValue(l.formula), l.deduction]),
    [
      [20, false],
      [2, true],
      [4, true],
    ],
  );
  assert.equal(read.area, 16);
});
