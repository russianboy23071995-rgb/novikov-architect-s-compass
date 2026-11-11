import test from "node:test";
import assert from "node:assert/strict";
import { previewSelectionCommand } from "./selection-command.ts";
import { catalogResult } from "./run.ts";
import { CommandError } from "./errors.ts";
import { createLayerVisibilityPolicy, ALL_LAYERS_VISIBLE } from "../layers/visibility.ts";
import { createProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { addWindow } from "../windows/actions.ts";
import { addDoor } from "../doors/actions.ts";
import { createHistory } from "../history/project-history.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { DOOR_DEFAULTS } from "../../domain/elements/door/model.ts";
import type { Project } from "../../domain/project/schema.ts";
import type { ElementTarget } from "../selection/target.ts";

/** PR-B3 (docs/BEFEHLSSCHICHT.md): the sentences of a selection run through the command layer.
 * Same sentences, same summaries; the result is the catalogue command's result. */

function model(): Project {
  let p = addWall(createProject("p", "eg"), {
    id: "w",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    thickness: 0.3,
    height: 2.8,
  });
  p = addWall(p, {
    id: "v",
    start: { x: 4, y: 0 },
    end: { x: 4, y: 3 },
    thickness: 0.3,
    height: 2.8,
  });
  p = addWindow(p, {
    id: "f",
    wallId: "w",
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.5,
  });
  p = addDoor(p, { id: "d", wallId: "v", position: 0.5, ...DOOR_DEFAULTS });
  return createHistory(p).present;
}
const visibility = (p: Project) => createLayerVisibilityPolicy(p, ALL_LAYERS_VISIBLE);
const say = (p: Project, target: ElementTarget | ElementTarget[], text: string) =>
  previewSelectionCommand(p, Array.isArray(target) ? target : [target], visibility(p), text);
const codeOf = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    assert.ok(error instanceof CommandError, String(error));
    return { code: error.code, message: error.message };
  }
  assert.fail("expected a CommandError");
};

test("the measure sentences give exactly the catalogue command's result, with their old summaries", () => {
  const p = model();
  const cases: [ElementTarget, string, string, Record<string, unknown>, RegExp][] = [
    [
      { kind: "wall", id: "w" },
      "Wandhöhe auf 2,5 m",
      "wall.update",
      { height: 2.5 },
      /Wandhöhe: 2,8 → 2,5 m/,
    ],
    [
      { kind: "wall", id: "w" },
      "Wandstärke auf 24 cm",
      "wall.update",
      { thickness: 0.24 },
      /Wandstärke: 0,3 → 0,24 m/,
    ],
    [
      { kind: "window", id: "f" },
      "Fensterbreite auf 1,26 m",
      "window.update",
      { width: 1.26 },
      /Fensterbreite: 1,2 → 1,26 m/,
    ],
    [
      { kind: "window", id: "f" },
      "Brüstungshöhe auf 0 m",
      "window.update",
      { sill: 0 },
      /Brüstungshöhe: 0,9 → 0 m/,
    ],
    [
      { kind: "door", id: "d" },
      "Türbreite auf 1 m",
      "door.update",
      { width: 1 },
      /Türbreite: .* → 1 m/,
    ],
  ];
  for (const [target, text, command, params, summary] of cases) {
    const preview = say(p, target, text);
    const direct = catalogResult(p, command, { id: target.id, ...params });
    assert.deepEqual(storeyOf(preview.result), storeyOf(direct), text);
    assert.match(preview.summary, summary, text);
  }
  // Floor-level windows: the sill may be zero, in the catalogue too.
  assert.equal(
    storeyOf(say(p, { kind: "window", id: "f" }, "Brüstungshöhe auf 0 m").result).windows[0]!
      .sillHeight,
    0,
  );
});

test("rule violations come back with their code and the concrete rule", () => {
  const p = model();
  const wide = codeOf(() => say(p, { kind: "window", id: "f" }, "Fensterbreite auf 9 m"));
  assert.equal(wide.code, "PASST_NICHT");
  assert.equal(
    wide.message,
    "Änderung nicht möglich: Das Fenster muss vollständig in die Wand passen.",
  );
  const door = codeOf(() => say(p, { kind: "door", id: "d" }, "Türbreite auf 9 m"));
  assert.equal(door.code, "PASST_NICHT");
  assert.match(
    door.message,
    /^Änderung nicht möglich: Tür darf einen Wandabschluss weder berühren noch überschreiten./,
  );
  // No doubled prefix.
  assert.doesNotMatch(door.message, /nicht möglich: Änderung nicht möglich/);
});

test("Auswahl löschen and Auswahl verschieben run the shared selection commands", () => {
  const p = model();
  const removed = say(p, [{ kind: "wall", id: "w" }], "Auswahl löschen");
  assert.deepEqual(
    storeyOf(removed.result),
    storeyOf(
      catalogResult(
        p,
        "selection.delete",
        { targets: [{ kind: "wall", id: "w" }] },
        { visibility: visibility(p) },
      ),
    ),
  );
  // The window goes with its wall, as before.
  assert.equal(storeyOf(removed.result).windows.length, 0);
  const moved = say(
    p,
    [
      { kind: "wall", id: "w" },
      { kind: "window", id: "f" },
    ],
    "Auswahl um 1 m bei 90 Grad verschieben",
  );
  const wall = storeyOf(moved.result).walls.find((w) => w.id === "w")!;
  assert.ok(Math.abs(wall.start.y - 1) < 1e-9);
  assert.match(moved.summary, /2 Elemente um 1 m bei 90° verschieben/);
});

test("sentences that are no catalogue command yet keep their own way", () => {
  const p = model();
  const longer = say(p, { kind: "wall", id: "w" }, "Wandlänge auf 5 m");
  const wall = storeyOf(longer.result).walls.find((w) => w.id === "w")!;
  assert.ok(Math.abs(wall.end.x - 5) < 1e-9);
  assert.equal(
    storeyOf(say(p, { kind: "window", id: "f" }, "Fenster zentrieren").result).windows[0]!.position,
    0.5,
  );
});
