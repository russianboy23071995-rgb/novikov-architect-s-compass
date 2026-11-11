import test from "node:test";
import assert from "node:assert/strict";
import { createStandardProject } from "../projects/create.ts";
import { importIfcWalls } from "../walls/ifc-walls.ts";
import { snapshotWithWorkingStorey } from "../../domain/project/owned-snapshot.ts";
import type { Project } from "../../domain/project/schema.ts";
import {
  applyModelChange,
  changeNamesSet,
  isModelChange,
  MODEL_CHANGE_CATALOG,
  MODEL_CHANGE_EXAMPLES,
  modelChangeIsCurrent,
  previewModelChange,
} from "./model-change.ts";
import { CommandError } from "../commands/errors.ts";

// docs/MODELLAENDERUNGEN.md (L18): controlled changes of named model elements.
const wall = (storey: number, x0: number, y0: number, x1: number, y1: number) => ({
  storey,
  start: { x: x0, y: y0 },
  end: { x: x1, y: y1 },
  thickness: 0.24,
  bottom: storey * 3,
  top: storey * 3 + 2.5,
});
/** EG: a 10 × 6 m box and one inner wall, two windows, two doors; OG: the box, one window. */
function project(): Project {
  const box = (s: number) => [
    wall(s, 0, 0, 10, 0),
    wall(s, 10, 0, 10, 6),
    wall(s, 10, 6, 0, 6),
    wall(s, 0, 6, 0, 0),
  ];
  return importIfcWalls(
    createStandardProject("p", "eg", "og"),
    {
      storeys: [
        { name: "EG", elevation: 0 },
        { name: "OG", elevation: 3 },
      ],
      walls: [...box(0), wall(0, 5, 0, 5, 6), ...box(1)],
      openings: [
        { kind: "window", wall: 0, centre: { x: 2, y: 0 }, bottom: 0.9, width: 1.2, height: 1.3 },
        { kind: "window", wall: 2, centre: { x: 7, y: 6 }, bottom: 0.9, width: 0.8, height: 1.3 },
        { kind: "window", wall: 5, centre: { x: 3, y: 0 }, bottom: 3.9, width: 1, height: 1 },
        { kind: "door", wall: 1, centre: { x: 10, y: 3 }, bottom: 0, width: 1.01, height: 2.135 },
        { kind: "door", wall: 4, centre: { x: 5, y: 2 }, bottom: 0, width: 0.885, height: 2.01 },
      ],
      free: [],
    },
    "q",
  ).project;
}
const storey = (p: Project, name: string) => p.storeys.find((s) => s.name === name)!;
const widths = (p: Project, name: string, list: "windows" | "doors") =>
  (storey(p, name)[list] ?? []).map((o) => o.width);

test("model change: changes told apart from questions and selection commands", () => {
  assert.ok(isModelChange("Alle Türen im EG auf 1 m Breite"));
  assert.ok(isModelChange("Wandhöhe im OG auf 2,75 m"));
  assert.ok(isModelChange("Innenwände im Erdgeschoss löschen"));
  assert.ok(isModelChange("Fensterbreite auf 1,2 m"));
  assert.ok(!isModelChange("Wie viele Türen sind breiter als 1 m?"));
  assert.ok(!isModelChange("Auswahl löschen"));
  assert.ok(!isModelChange("Auswahl um 2 m bei 90 Grad verschieben"));
  assert.ok(!isModelChange("Fenster zentrieren"));
  for (const example of MODEL_CHANGE_EXAMPLES) assert.ok(isModelChange(example), example);
  const p = project();
  // With a selection, a change acts on the model only when it names a set.
  assert.ok(changeNamesSet(p, "Alle Türen auf 1 m Breite"));
  assert.ok(changeNamesSet(p, "Türen im EG auf 1 m Breite"));
  assert.ok(changeNamesSet(p, "Fenster schmaler als 1 m auf 1,26 m Höhe"));
  assert.ok(!changeNamesSet(p, "Fensterbreite auf 1,2 m"));
  assert.equal(MODEL_CHANGE_CATALOG.limit, 500);
  assert.deepEqual(
    MODEL_CHANGE_CATALOG.kinds.find((k) => k.kind === "doors")!.values.map((v) => v.label),
    ["Breite", "Höhe"],
  );
});

test("model change: doors of one storey; preview equals the applied result, base untouched", () => {
  const base = snapshotWithWorkingStorey(project(), "og");
  const preview = previewModelChange(base, undefined, "Alle Türen im EG auf 1 m Breite");
  assert.equal(preview.title, "Breite der Türen im Erdgeschoss auf 1 m");
  assert.deepEqual(
    preview.items.map((i) => i.change),
    ["1,01 → 1 m", "0,885 → 1 m"],
  );
  assert.deepEqual(preview.perStorey, [{ storeyId: "eg", name: "Erdgeschoss", count: 2 }]);
  assert.deepEqual(widths(preview.result, "Erdgeschoss", "doors"), [1, 1]);
  // Undo is the base: nothing in it changed, and the working storey stays OG.
  assert.deepEqual(widths(base, "Erdgeschoss", "doors"), [1.01, 0.885]);
  assert.equal(preview.result.workingStoreyId, "og");
  assert.equal(applyModelChange(base, undefined, preview), preview.result);
  // Only the working storey switched ("Elemente zeigen"): checked again, storey kept.
  const shown = snapshotWithWorkingStorey(base, "eg");
  assert.ok(modelChangeIsCurrent(shown, undefined, preview));
  const applied = applyModelChange(shown, undefined, preview);
  assert.equal(applied.workingStoreyId, "eg");
  assert.deepEqual(widths(applied, "Erdgeschoss", "doors"), [1, 1]);
  // A changed model makes the preview stale.
  const changed = preview.result;
  assert.ok(!modelChangeIsCurrent(changed, undefined, preview));
  assert.throws(() => applyModelChange(changed, undefined, preview), /erneut prüfen/);
});

test("model change: walls by layer, heights per storey, comparisons", () => {
  const base = project();
  const thick = previewModelChange(base, undefined, "Außenwände im EG auf 36,5 cm Stärke");
  assert.equal(thick.items.length, 4);
  const eg = storey(thick.result, "Erdgeschoss").walls;
  assert.deepEqual(
    eg.map((w) => w.thickness),
    [0.365, 0.365, 0.365, 0.365, 0.24],
  );
  assert.ok(storey(thick.result, "1. Obergeschoss").walls.every((w) => w.thickness === 0.24));
  const high = previewModelChange(base, undefined, "Wandhöhe im OG auf 2,75 m");
  assert.equal(high.items.length, 4);
  assert.ok(storey(high.result, "1. Obergeschoss").walls.every((w) => w.height === 2.75));
  assert.ok(storey(high.result, "Erdgeschoss").walls.every((w) => w.height === 2.5));
  const narrow = previewModelChange(
    base,
    undefined,
    "Fenster im EG schmaler als 1 m auf 1,26 m Höhe",
  );
  assert.equal(narrow.title, "Höhe der Fenster im Erdgeschoss (Breite < 1 m) auf 1,26 m");
  assert.equal(narrow.items.length, 1);
  assert.deepEqual(
    storey(narrow.result, "Erdgeschoss").windows.map((w) => w.height),
    [1.3, 1.26],
  );
  // Same value already: noted, not listed; nothing left is no preview.
  assert.throws(
    () => previewModelChange(base, undefined, "Fenster im EG auf 1,3 m Höhe"),
    /Nichts zu ändern bei Fenster im Erdgeschoss\. 2 haben bereits 1,3 m\./,
  );
  const some = previewModelChange(base, undefined, "Fenster auf 1,3 m Höhe");
  assert.equal(some.items.length, 1);
  assert.ok(some.notes.includes("2 haben bereits 1,3 m."));
});

test("model change: all or nothing; what does not fit is listed with its reason", () => {
  const base = project();
  const wide = previewModelChange(base, undefined, "Fenster im EG auf 5 m Breite");
  assert.equal(wide.items.length, 1);
  assert.equal(wide.complete, false);
  assert.deepEqual(wide.skipped, [
    {
      label: "Erdgeschoss: Fenster 1",
      reason: "Das Fenster muss vollständig in die Wand passen.",
      code: "PASST_NICHT",
    },
  ]);
  assert.match(
    wide.summary,
    /1 von 2 Fenster passt nicht\. Ganz oder gar nicht: Es ändert sich nichts, außer mit „Nur die passenden übernehmen“; 1 Element ließe sich einzeln ändern\./,
  );
  // Übernehmen changes nothing and names the reason (PR-B2, user decision 10.11.2026).
  assert.throws(
    () => applyModelChange(base, undefined, wide),
    (error: unknown) =>
      error instanceof CommandError &&
      error.code === "PASST_NICHT" &&
      /^Nichts geändert: 1 von 2 passen nicht\. Erdgeschoss: Fenster 1: Das Fenster muss vollständig in die Wand passen\. Auswahl einschränken/.test(
        error.message,
      ),
  );
  // Only the explicit choice applies the elements that fit, as one model state.
  assert.equal(applyModelChange(base, undefined, wide, "fitting"), wide.result);
  // The rule also holds when the preview is checked again on a new snapshot.
  const shown = { ...base, workingStoreyId: base.storeys.at(-1)!.id };
  assert.throws(() => applyModelChange(shown, undefined, wide), /Nichts geändert/);
  assert.notEqual(applyModelChange(shown, undefined, wide, "fitting"), wide.result);
  // A complete preview applies with the default.
  const fine = previewModelChange(base, undefined, "Fenster im EG auf 1 m Breite");
  assert.equal(fine.complete, true);
  assert.equal(applyModelChange(base, undefined, fine), fine.result);
  assert.throws(
    () => previewModelChange(base, undefined, "Fenster im EG auf 20 m Breite"),
    /Nichts zu ändern bei Fenster im Erdgeschoss\. Erdgeschoss: Fenster .*: Das Fenster muss vollständig in die Wand passen\./,
  );
});

test("model change: delete with followers, as one result", () => {
  const base = project();
  const preview = previewModelChange(base, undefined, "Alle Innenwände im EG löschen");
  assert.equal(preview.title, "Innenwände im Erdgeschoss löschen");
  assert.deepEqual(
    preview.items.map((i) => i.change),
    ["wird gelöscht"],
  );
  assert.ok(preview.notes.some((n) => /1 Fenster\/Tür der Wand wird mitgelöscht/.test(n)));
  assert.equal(storey(preview.result, "Erdgeschoss").walls.length, 4);
  assert.equal(storey(preview.result, "Erdgeschoss").doors?.length, 1);
  assert.equal(storey(base, "Erdgeschoss").walls.length, 5);
});

test("model change: messages instead of guesses", () => {
  const base = project();
  const fails = (text: string, message: RegExp) =>
    assert.throws(() => previewModelChange(base, undefined, text), message, text);
  fails("Türen auf 1 Breite", /Einheit nennen/);
  fails("Türen im EG auf 1 m", /Für Türen kann ich setzen: Breite, Höhe/);
  fails("Türen auf 1 m Stärke", /Für Türen kann ich setzen: Breite, Höhe/);
  fails("Türen auf 1 m Breite und auf 2 m Höhe", /genau einen Wert/);
  fails("Türen auf 2 m Breite und Höhe", /nur einen Wert ändern/);
  fails("Räume auf 3 m Höhe", /lassen sich per Text nur löschen/);
  fails("Türen im DG auf 1 m Breite", /„DG“ gibt es im Projekt nicht/);
  fails("Alles auf 1 m", /Bauteil fehlt/);
  fails("Türen breiter als 3 m auf 1 m Breite", /Keine Türen im ganzen Projekt \(Breite > 3 m\)/);
  fails("Türen auf 1 m Breite löschen", /nicht beides/);
  fails("Türen auf 300 m Breite", /größer als 100 m/);
});
