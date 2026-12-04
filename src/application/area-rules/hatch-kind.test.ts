import test from "node:test";
import assert from "node:assert/strict";
import { roomAreaTable } from "./area-table.ts";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import { createDrawing } from "../drawing/actions.ts";
import { previewHatch } from "../hatches/actions.ts";
import { pickupToolDefaults } from "../tools/pickup.ts";
import { createLayerVisibilityPolicy, ALL_LAYERS_VISIBLE } from "../layers/visibility.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import {
  HATCH_DEDUCTION_KINDS,
  hatchDeductionHint,
  hatchDeductionLabel,
} from "../../domain/elements/hatch/model.ts";
import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import type { Project } from "../../domain/project/schema.ts";

// The kind of a deducting hatch (docs/WOFLV_SCHNITTSTELLE.md, WS3, schema 75).
const rect = (x: number, y: number, w: number, h: number) => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
const fill = { color: "#888888", opacity: 0.4 };

function building(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  p = addRoom(p, { id: "a", points: rect(0, 0, 4, 5), name: "Wohnen" });
  p = createDrawing(p, p, "chimney", {
    kind: "hatch",
    points: rect(0, 0, 0.5, 0.4),
    fill,
    areaDeduction: { percent: 100, kind: "chimney" },
  });
  p = createDrawing(p, p, "slope", {
    kind: "hatch",
    points: rect(3, 0, 1, 5),
    fill,
    areaDeduction: { percent: 50, kind: "height_1_2", label: "Dachschräge Nord" },
  });
  return createDrawing(p, p, "old", {
    kind: "hatch",
    points: rect(1, 4, 1, 1),
    fill,
    areaDeduction: { percent: 100 },
  });
}
const hatchOf = (p: Project, id: string) => storeyOf(p).hatches.find((h) => h.id === id)!;
const update = (p: Project, id: string, areaDeduction: unknown) =>
  previewHatch(p, p, {
    projectId: p.id,
    kind: "update",
    id,
    changes: { areaDeduction: areaDeduction as never },
  });

test("kinds: names, short names and the share each starts with", () => {
  assert.deepEqual(
    HATCH_DEDUCTION_KINDS.map((k) => [k.id, k.short, k.percent]),
    [
      ["chimney", "Schornstein", 100],
      ["lining", "Vormauerung", 100],
      ["niche", "Nische", 100],
      ["stair", "Treppe", 100],
      ["height_1_2", "Höhe 1–2 m", 50],
      ["height_below_1", "Höhe unter 1 m", 100],
      ["other", "Sonstiger Abzug", 100],
    ],
  );
  assert.equal(hatchDeductionLabel({}), "Schraffurabzug");
  assert.equal(hatchDeductionLabel({ kind: "lining" }), "Vormauerung");
  assert.equal(hatchDeductionLabel({ kind: "lining", label: "Vorwand WC" }), "Vorwand WC");
  assert.equal(
    hatchDeductionHint({ percent: 100, kind: "chimney" }),
    "Abzug · Schornstein · 100 %",
  );
  assert.equal(
    hatchDeductionHint({ percent: 37.5, label: "Kaminzug" }),
    "Abzug · Kaminzug · 37,5 %",
  );
});

test("the simplified list names each block by its hatch, in letters A, B, C", () => {
  const table = roomAreaTable(building(), "simple");
  const [room] = table.rooms;
  assert.deepEqual(
    room!.sheet.deductions.map((d) => [d.letter, d.kind, d.label, d.percent, d.area, d.sum]),
    [
      ["A", "chimney", "Schornstein", 100, 0.2, 0.2],
      ["B", "other", "Schraffurabzug", 100, 1, 1],
      ["C", "height_1_2", "Dachschräge Nord", 50, 5, 2.5],
    ],
  );
  assert.equal(room!.sheet.area, 16.3);
  // The Excel sheet keeps its blocks as before: „Schraffurabzug“ and the share.
  assert.equal(table.rows.filter((row) => row[0] === "Schraffurabzug").length, 3);
});

test("kind and label: set, changed, refused, removed, picked up", () => {
  let p = building();
  assert.deepEqual(hatchOf(p, "slope").areaDeduction, {
    percent: 50,
    kind: "height_1_2",
    label: "Dachschräge Nord",
  });
  p = update(p, "old", { percent: 100, kind: "niche" });
  assert.deepEqual(hatchOf(p, "old").areaDeduction, { percent: 100, kind: "niche" });
  // „Sonstige“ needs a label; an unknown kind and an empty label are refused.
  assert.throws(() => update(p, "old", { percent: 100, kind: "other" }));
  assert.throws(() => update(p, "old", { percent: 100, kind: "roof" }));
  assert.throws(() => update(p, "old", { percent: 100, kind: "niche", label: "  " }));
  p = update(p, "old", { percent: 80, kind: "other", label: "Kaminzug Küche" });
  assert.equal(roomAreaTable(p, "simple").rooms[0]!.sheet.deductions[1]!.label, "Kaminzug Küche");
  // The pipette takes kind and label along.
  const picked = pickupToolDefaults(p, createLayerVisibilityPolicy(p, ALL_LAYERS_VISIBLE), {
    kind: "hatch",
    id: "slope",
  });
  assert.deepEqual(picked?.tool === "hatch" && picked.values.areaDeduction, {
    percent: 50,
    kind: "height_1_2",
    label: "Dachschräge Nord",
  });
  p = update(p, "slope", undefined);
  assert.equal("areaDeduction" in hatchOf(p, "slope"), false);
});

test("schema 75: stored and read back; schema 74 files read unchanged; survey details", () => {
  assert.equal(PROJECT_SCHEMA_VERSION, 75);
  const p = {
    ...building(),
    projectInfo: { name: "Muster", surveyKind: "onSite" as const, surveyDate: "2026-12-01" },
  };
  const back = loadProjectData(JSON.parse(serializeProject(p)));
  assert.deepEqual(hatchOf(back, "chimney").areaDeduction, { percent: 100, kind: "chimney" });
  assert.deepEqual(back.projectInfo, p.projectInfo);
  // A file of schema 74: deductions without kind stay as they are.
  const old = JSON.parse(serializeProject(building()));
  old.schemaVersion = 74;
  for (const hatch of old.storeys[0].hatches)
    if (hatch.areaDeduction) delete hatch.areaDeduction.kind;
  for (const hatch of old.storeys[0].hatches)
    if (hatch.areaDeduction) delete hatch.areaDeduction.label;
  const read = loadProjectData(old);
  assert.equal(read.schemaVersion, 75);
  assert.deepEqual(hatchOf(read, "slope").areaDeduction, { percent: 50 });
  // A survey date in another form is refused.
  const wrong = JSON.parse(serializeProject(p));
  wrong.projectInfo.surveyDate = "01.12.2026";
  assert.throws(() => loadProjectData(wrong));
});
