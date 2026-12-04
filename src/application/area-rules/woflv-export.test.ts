import test from "node:test";
import assert from "node:assert/strict";
import {
  roomWoflvExport,
  serializeWoflvExport,
  woflvExportSchema,
  type WoflvExport,
} from "./woflv-export.ts";
import { areaTableFileName, roomAreaTable } from "./area-table.ts";
import { readAreaRows } from "./area-table-reader.ts";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import { createDrawing } from "../drawing/actions.ts";
import { selectWorkingStorey } from "../storeys/working-storey.ts";
import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import type { Project } from "../../domain/project/schema.ts";

// The file .woflv.json (docs/WOFLV_SCHNITTSTELLE.md, WS5, format version 1).
const rect = (x: number, y: number, w: number, h: number) => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
const fill = { color: "#888888", opacity: 0.4 };
const options = { exportedAt: "2026-12-04T10:00:00.000Z", appVersion: "0.0.0-test" };

function building(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  p = addRoom(p, { id: "wohnen", points: rect(0, 0, 4.385, 3.4), name: "Wohnen" });
  p = addRoom(p, {
    id: "garage",
    points: rect(6, 0, 3, 6),
    name: "Garage",
    livingArea: { use: "none" },
  } as Parameters<typeof addRoom>[1]);
  p = addRoom(p, {
    id: "terrasse",
    points: rect(0, 5, 4, 2),
    name: "Terrasse",
    livingArea: { use: "outdoor" },
  } as Parameters<typeof addRoom>[1]);
  p = createDrawing(p, p, "schornstein", {
    kind: "hatch",
    points: rect(0, 0, 0.5, 0.45),
    fill,
    areaDeduction: { percent: 100, kind: "chimney" },
  });
  p = selectWorkingStorey(p, p, "og");
  p = addRoom(p, { id: "dach", points: rect(0, 0, 4, 5), name: "Wohnen / Essen" });
  p = createDrawing(p, p, "schraege", {
    kind: "hatch",
    points: rect(3.2, 0, 0.8, 5),
    fill,
    areaDeduction: { percent: 50, kind: "height_1_2" },
  });
  p = selectWorkingStorey(p, p, "eg");
  return { ...p, projectInfo: { name: "Muster", address: "Musterweg 1", surveyKind: "onSite" } };
}

test("the simplified calculation as a file: floors, rooms, parts and deductions", () => {
  const data = roomWoflvExport(building(), "simple", options);
  assert.deepEqual(
    [data.format, data.version, data.generator, data.exportedAt, data.calculation],
    [
      "novikov.woflv",
      1,
      { app: "NOVIKOV CAD", appVersion: "0.0.0-test", projectSchema: PROJECT_SCHEMA_VERSION },
      options.exportedAt,
      "simple",
    ],
  );
  // Empty project details are left out, not written as "".
  assert.deepEqual(data.project, { name: "Muster", address: "Musterweg 1", surveyKind: "onSite" });
  assert.deepEqual(
    data.floors.map((f) => [f.id, f.order, f.elevation]),
    [
      ["eg", 0, 0],
      ["og", 1, 3],
    ],
  );
  assert.deepEqual(
    data.rooms.map((r) => [r.number, r.name, r.floorId, r.areaKind, r.roomFactor, r.result]),
    [
      ["R-001", "Wohnen", "eg", "living", 1, 14.684],
      ["R-002", "Garage", "eg", "usable", 1, 18],
      // The simplified list does not know shares: the terrace counts in full here.
      ["R-003", "Terrasse", "eg", "living", 1, 8],
      ["R-004", "Wohnen / Essen", "og", "living", 1, 18],
    ],
  );
  const [wohnen] = data.rooms;
  // The half centimetre stays: 4,385 m.
  assert.deepEqual(wohnen!.parts, [
    {
      index: 1,
      shape: "rect",
      a: 3.4,
      b: 4.385,
      area: 14.909,
      polygon: [
        [0, 0],
        [4.385, 0],
        [4.385, 3.4],
        [0, 3.4],
      ],
    },
  ]);
  assert.deepEqual(wohnen!.outline, [
    [0, 0],
    [4.385, 0],
    [4.385, 3.4],
    [0, 3.4],
  ]);
  assert.deepEqual(wohnen!.deductions, [
    {
      letter: "A",
      kind: "chimney",
      label: "Schornstein",
      percent: 100,
      area: 0.225,
      deducted: 0.225,
      pieces: [
        {
          index: 1,
          shape: "rect",
          a: 0.45,
          b: 0.5,
          area: 0.225,
          polygon: [
            [0, 0],
            [0.5, 0],
            [0.5, 0.45],
            [0, 0.45],
          ],
        },
      ],
    },
  ]);
  assert.deepEqual(
    [wohnen!.netArea, wohnen!.roundingCorrection, wohnen!.deductionSum, wohnen!.frameAngleDeg],
    [14.909, 0, 0.225, 0],
  );
  const dach = data.rooms[3]!;
  assert.deepEqual(
    dach.deductions.map((d) => [d.letter, d.kind, d.label, d.percent, d.area, d.deducted]),
    [["A", "height_1_2", "Höhe 1–2 m", 50, 4, 2]],
  );
  assert.deepEqual(data.totals, { living: 40.684, usable: 18 });
});

test("the WoFlV calculation: shares as room factor and as deduction; the same figures as Excel", () => {
  for (const mode of ["woflv", "simple"] as const) {
    const p = building();
    const data = roomWoflvExport(p, mode, options);
    // Each room has the area the Excel sheet states for it.
    const read = readAreaRows(roomAreaTable(p, mode).rows)!;
    assert.deepEqual(
      data.rooms.map((r) => [r.number, r.result]),
      read.map((r) => [r.number, r.area]),
    );
    // Parts and deductions add up as the file says.
    for (const room of data.rooms) {
      const parts = room.parts.reduce((sum, part) => sum + part.area, 0);
      assert.ok(Math.abs(parts - room.netArea) < 1e-9, room.number);
      const off = room.deductions.reduce((sum, d) => sum + d.deducted, 0);
      assert.ok(Math.abs(off - room.deductionSum) < 1e-9, room.number);
    }
  }
  const terrace = roomWoflvExport(building(), "woflv", options).rooms[2]!;
  assert.deepEqual([terrace.areaKind, terrace.roomFactor, terrace.result], ["living", 0.25, 2]);
  assert.deepEqual(
    terrace.deductions.map((d) => [d.kind, d.percent, d.deducted]),
    [["room_share", 75, 6]],
  );
});

test("a room the reader could not take is in the file, but not in the sums", () => {
  const p = building();
  // A number from before R5 (fixed numbers), as only old states hold it.
  const legacy = {
    ...p,
    storeys: p.storeys.map((s) =>
      s.id === "og" ? { ...s, rooms: s.rooms!.map((r) => ({ ...r, number: "A1" })) } : s,
    ),
  } as Project;
  const data = roomWoflvExport(legacy, "simple", options);
  const old = data.rooms.find((r) => r.id === "dach")!;
  assert.equal(old.included, false);
  assert.match(old.problem!, /R-001/);
  assert.deepEqual(data.totals, { living: 22.684, usable: 18 });
});

test("the same project gives the same bytes; the file checks against its schema", () => {
  const first = serializeWoflvExport(roomWoflvExport(building(), "simple", options));
  const again = serializeWoflvExport(roomWoflvExport(building(), "simple", options));
  assert.equal(first, again);
  assert.ok(first.endsWith("}\n") && !first.startsWith("﻿"));
  assert.match(first, /^\{\n {2}"format": "novikov.woflv",\n {2}"version": 1,/);
  // No „-0“ from a corner a hair below an axis.
  assert.doesNotMatch(first, /-0(?![.\d])/);
  const parsed = JSON.parse(first) as WoflvExport;
  assert.deepEqual(woflvExportSchema.parse(parsed), parsed);
  // A wrong time is a mistake of the caller.
  assert.throws(() => roomWoflvExport(building(), "simple", { ...options, exportedAt: "heute" }));
  // An unknown field or kind is refused by the schema.
  assert.throws(() => woflvExportSchema.parse({ ...parsed, extra: 1 }));
  const wrongKind = structuredClone(parsed);
  wrongKind.rooms[0]!.deductions[0]!.kind = "roof" as never;
  assert.throws(() => woflvExportSchema.parse(wrongKind));
});

test("file names (WS6): address first, „ (vereinfacht)“ for the simplified list, .woflv.json", () => {
  const p = building();
  assert.deepEqual(
    [
      areaTableFileName(p),
      areaTableFileName(p, { mode: "woflv" }),
      areaTableFileName(p, { mode: "simple" }),
      areaTableFileName(p, { mode: "woflv", extension: ".woflv.json" }),
      areaTableFileName(p, { mode: "simple", extension: ".woflv.json" }),
      areaTableFileName({ ...p, projectInfo: {} }, { mode: "simple", extension: ".woflv.json" }),
    ],
    [
      "Musterweg 1.xlsx",
      "Musterweg 1.xlsx",
      "Musterweg 1 (vereinfacht).xlsx",
      "Musterweg 1.woflv.json",
      "Musterweg 1 (vereinfacht).woflv.json",
      "NOVIKOV-Raumliste (vereinfacht).woflv.json",
    ],
  );
});
