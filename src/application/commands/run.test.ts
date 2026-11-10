import test from "node:test";
import assert from "node:assert/strict";
import { applyCommand, runCommand, type CommandState } from "./run.ts";
import { commandSpecs, describeCommands } from "./catalog.ts";
import { COMMAND_ERROR_CODES, CommandError, type CommandErrorCode } from "./errors.ts";
import { createProject, createStandardProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { addWindow } from "../windows/actions.ts";
import { addColumn } from "../columns/actions.ts";
import {
  commitProject,
  createHistory,
  modelRevision,
  redoProject,
  undoProject,
} from "../history/project-history.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { isOwnedProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
import { validateProject, type Project } from "../../domain/project/schema.ts";

const wall = (id: string, start: [number, number], end: [number, number]) => ({
  id,
  start: { x: start[0], y: start[1] },
  end: { x: end[0], y: end[1] },
  thickness: 0.3,
  height: 2.8,
});
/** Four walls around a 4 × 3 m room, a window in the first wall. */
function box(project: Project = createProject("p", "eg")): Project {
  let p = project;
  p = addWall(p, wall("s", [0, 0], [4, 0]));
  p = addWall(p, wall("o", [4, 0], [4, 3]));
  p = addWall(p, wall("n", [4, 3], [0, 3]));
  p = addWall(p, wall("w", [0, 3], [0, 0]));
  return addWindow(p, {
    id: "f",
    wallId: "s",
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.5,
  });
}
const state = (project: Project, revision = 0): CommandState => ({
  project: createHistory(project).present,
  revision,
});
let counter = 0;
const context = { newId: (kind: string) => `${kind}-${++counter}` };

function code(run: () => unknown): CommandErrorCode {
  try {
    run();
  } catch (error) {
    assert.ok(error instanceof CommandError, String(error));
    assert.ok(error.message.length > 10);
    return error.code;
  }
  assert.fail("expected a CommandError");
}

test("catalogue: every command has a description, units for lengths, known errors, an example that names valid parameters", () => {
  const ids = new Set<string>();
  for (const spec of commandSpecs()) {
    assert.match(spec.id, /^[a-z]+\.[a-z]+$/);
    assert.ok(!ids.has(spec.id), spec.id);
    ids.add(spec.id);
    assert.ok(spec.title && spec.description.length > 30, spec.id);
    assert.ok(spec.errors.length, spec.id);
    for (const error of spec.errors) assert.ok(error in COMMAND_ERROR_CODES, error);
    for (const p of spec.parameters) {
      assert.ok(p.label, `${spec.id}.${p.name}`);
      if (p.type === "length" || p.type === "coordinate") assert.equal(p.unit, "m");
    }
    const names = new Set(spec.parameters.map((p) => p.name));
    for (const name of Object.keys(spec.example)) assert.ok(names.has(name), `${spec.id}.${name}`);
  }
  for (const id of [
    "wall.create",
    "room.create",
    "wall.update",
    "window.update",
    "door.update",
    "slab.update",
    "column.update",
    "selection.delete",
    "selection.move",
  ])
    assert.ok(ids.has(id), id);
  // Plain data: survives JSON without loss and carries no code.
  const data = describeCommands();
  assert.deepEqual(JSON.parse(JSON.stringify(data)), data);
  assert.ok(data.every((c) => !("run" in c)));
});

test("wall.create: a wall from point to point with defaults, as when drawn; preview then apply is one Undo step", () => {
  const history = createHistory(createProject("p", "eg"));
  const s = { project: history.present, revision: modelRevision(history) };
  const preview = runCommand(
    s,
    { command: "wall.create", params: { startX: 0, startY: 0, endX: 5, endY: 0, thickness: 0.24 } },
    context,
  );
  // The preview leaves the model alone.
  assert.equal(storeyOf(history.present).walls.length, 0);
  const created = storeyOf(preview.result).walls[0]!;
  assert.deepEqual(preview.created, [{ kind: "wall", id: created.id }]);
  assert.equal(created.thickness, 0.24);
  assert.equal(created.height, 2.8);
  assert.equal(created.bodyOffset, 0.12);
  assert.match(preview.summary, /Länge 5 m, Stärke 0,24 m, Höhe 2,8 m/);
  const applied = applyCommand(s, preview, {});
  assert.equal(applied, preview.result);
  assert.ok(isOwnedProjectSnapshot(applied));
  const next = commitProject(history, applied);
  assert.equal(next.past.length, 1);
  assert.ok(modelRevision(next) > s.revision);
  assert.equal(storeyOf(undoProject(next).present).walls.length, 0);
});

test("wall.create joins a corner with an existing wall like the mouse does", () => {
  const p = addWall(createProject("p", "eg"), wall("a", [0, 0], [4, 0]));
  const preview = runCommand(
    state(p),
    { command: "wall.create", params: { startX: 4, startY: 0, endX: 4, endY: 3, thickness: 0.3 } },
    context,
  );
  assert.equal(storeyOf(preview.result).wallJoins.length, 1);
});

test("wall.create on another storey keeps the user's working storey", () => {
  const p = createStandardProject("p", "eg", "og");
  const preview = runCommand(
    state(p),
    { command: "wall.create", params: { storey: "og", startX: 0, startY: 0, endX: 3, endY: 0 } },
    context,
  );
  assert.equal(preview.result.workingStoreyId, p.workingStoreyId);
  assert.equal(preview.result.storeys.find((s) => s.id === "og")!.walls.length, 1);
  assert.equal(preview.result.storeys.find((s) => s.id === "eg")!.walls.length, 0);
  assert.match(preview.summary, /^Wand \(1\. Obergeschoss\)/);
  assert.equal(
    code(() =>
      runCommand(
        state(p),
        {
          command: "wall.create",
          params: { storey: "dg", startX: 0, startY: 0, endX: 3, endY: 0 },
        },
        context,
      ),
    ),
    "ZIEL_FEHLT",
  );
});

test("room.create finds the outline enclosed by the walls, with the next room number", () => {
  const preview = runCommand(
    state(box()),
    { command: "room.create", params: { x: 2, y: 1.5, name: "Küche" } },
    context,
  );
  const room = storeyOf(preview.result).rooms![0]!;
  assert.equal(room.name, "Küche");
  assert.equal(room.number, "R-001");
  assert.equal(room.points.length, 4);
  // Inner faces of 30 cm walls on the axis: 3,7 × 2,7 m.
  const xs = room.points.map((pt) => pt.x);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 3.7) < 1e-9);
  // Outside the walls there is no room.
  assert.equal(
    code(() =>
      runCommand(state(box()), { command: "room.create", params: { x: 9, y: 9 } }, context),
    ),
    "PASST_NICHT",
  );
});

test("update commands change the values like the properties, and name the rule when they do not fit", () => {
  const p = box();
  const thick = runCommand(
    state(p),
    { command: "wall.update", params: { id: "s", thickness: 0.24 } },
    context,
  );
  assert.equal(storeyOf(thick.result).walls.find((w) => w.id === "s")!.thickness, 0.24);
  assert.match(thick.summary, /Stärke 0,24 m/);
  const sill = runCommand(
    state(p),
    { command: "window.update", params: { id: "f", sill: 1 } },
    context,
  );
  assert.equal(storeyOf(sill.result).windows[0]!.sillHeight, 1);
  // A window wider than its wall does not fit.
  assert.equal(
    code(() =>
      runCommand(state(p), { command: "window.update", params: { id: "f", width: 9 } }, context),
    ),
    "PASST_NICHT",
  );
  assert.equal(
    code(() =>
      runCommand(state(p), { command: "door.update", params: { id: "nix", width: 1 } }, context),
    ),
    "ZIEL_FEHLT",
  );
  assert.equal(
    code(() => runCommand(state(p), { command: "wall.update", params: { id: "s" } }, context)),
    "PARAMETER_FEHLT",
  );
});

test("column.update: width for rectangular, diameter for round columns", () => {
  const p = addColumn(createProject("p", "eg"), {
    id: "c",
    position: { x: 1, y: 1 },
    rotation: 0,
    baseOffset: 0,
    shape: { kind: "rectangle", width: 0.3, depth: 0.3 },
    height: 2.5,
  });
  const wide = runCommand(
    state(p),
    { command: "column.update", params: { id: "c", width: 0.4 } },
    context,
  );
  assert.deepEqual(storeyOf(wide.result).columns![0]!.shape, {
    kind: "rectangle",
    width: 0.4,
    depth: 0.3,
  });
  assert.equal(
    code(() =>
      runCommand(
        state(p),
        { command: "column.update", params: { id: "c", diameter: 0.4 } },
        context,
      ),
    ),
    "WERT_UNGUELTIG",
  );
});

test("selection.delete and selection.move use the shared operations", () => {
  const p = box();
  const deleted = runCommand(
    state(p),
    { command: "selection.delete", params: { targets: [{ kind: "wall", id: "s" }] } },
    context,
  );
  // The window goes with its wall.
  assert.equal(storeyOf(deleted.result).windows.length, 0);
  assert.equal(storeyOf(deleted.result).walls.length, 3);
  const moved = runCommand(
    state(p),
    {
      command: "selection.move",
      params: {
        targets: [
          { kind: "wall", id: "s" },
          { kind: "window", id: "f" },
        ],
        dx: 0,
        dy: -1,
      },
    },
    context,
  );
  assert.equal(storeyOf(moved.result).walls.find((w) => w.id === "s")!.start.y, -1);
  assert.equal(
    code(() =>
      runCommand(
        state(p),
        { command: "selection.delete", params: { targets: [{ kind: "wall", id: "weg" }] } },
        context,
      ),
    ),
    "AUSWAHL_UNGUELTIG",
  );
});

test("parameters are checked against the catalogue: unknown names, types, limits, unknown commands", () => {
  const p = box();
  const run = (command: string, params: Record<string, unknown>) => () =>
    runCommand(state(p), { command, params }, context);
  assert.equal(code(run("wall.fly", {})), "BEFEHL_UNBEKANNT");
  assert.equal(code(run("wall.update", { id: "s", colour: "red" })), "WERT_UNGUELTIG");
  assert.equal(code(run("wall.update", { id: "s", thickness: "0,24" })), "WERT_UNGUELTIG");
  assert.equal(code(run("wall.update", { id: "s", thickness: 0 })), "WERT_UNGUELTIG");
  assert.equal(code(run("wall.update", { id: "s", thickness: Number.NaN })), "WERT_UNGUELTIG");
  assert.equal(code(run("wall.update", { id: "s", height: 240 })), "WERT_UNGUELTIG");
  assert.equal(code(run("wall.create", { startX: 0, startY: 0, endX: 0 })), "PARAMETER_FEHLT");
  assert.equal(
    code(run("wall.create", { startX: 0, startY: 0, endX: 0, endY: 0.001 })),
    "WERT_UNGUELTIG",
  );
  assert.equal(
    code(run("selection.move", { targets: [{ kind: "ufo", id: "s" }], dx: 1, dy: 0 })),
    "WERT_UNGUELTIG",
  );
  // The error names the parameter.
  try {
    run("wall.update", { id: "s", thickness: -1 })();
  } catch (error) {
    assert.equal((error as CommandError).parameter, "thickness");
  }
});

test("revision: one number per model state; new states higher, Undo/Redo return to the restored state's number, view settings keep it; stale commands are rejected", () => {
  let history = createHistory(box(createStandardProject("p", "eg", "og")));
  const r0 = modelRevision(history);
  const s0 = { project: history.present, revision: r0 };
  const preview = runCommand(
    s0,
    { command: "wall.update", params: { id: "s", thickness: 0.24 } },
    context,
  );
  // A command for another revision is rejected before it runs.
  assert.equal(
    code(() =>
      runCommand(
        s0,
        { command: "wall.update", params: { id: "s", thickness: 0.2 }, revision: r0 + 1000 },
        context,
      ),
    ),
    "VERALTET",
  );
  // View settings: same revision.
  const viewOnly = commitProject(history, { ...history.present, workingStoreyId: "og" });
  assert.equal(modelRevision(viewOnly), r0);
  // A model change in between: a new, higher revision, the preview is stale.
  history = commitProject(
    history,
    applyCommand(
      s0,
      runCommand(s0, { command: "window.update", params: { id: "f", sill: 1 } }, context),
      {},
    ),
  );
  const r1 = modelRevision(history);
  assert.ok(r1 > r0);
  assert.equal(
    code(() => applyCommand({ project: history.present, revision: r1 }, preview, {})),
    "VERALTET",
  );
  // Undo restores the earlier state with its number; there the preview fits again.
  const undone = undoProject(history);
  assert.equal(modelRevision(undone), r0);
  assert.equal(modelRevision(redoProject(undone)), r1);
  const again = applyCommand({ project: undone.present, revision: r0 }, preview, {});
  assert.equal(storeyOf(again).walls.find((w) => w.id === "s")!.thickness, 0.24);
  // A different change after Undo is a new state with a new number, never r1 again.
  const branch = commitProject(undone, again);
  assert.ok(modelRevision(branch) > r1);
  // Undo with other view settings keeps the number of the restored state.
  const viewed = commitProject(history, { ...history.present, workingStoreyId: "og" });
  assert.equal(modelRevision(undoProject(viewed)), r0);
});

test("a preview that was not issued here is run again with the same created ids, never trusted", () => {
  const s = state(createProject("p", "eg"));
  const preview = runCommand(
    s,
    { command: "wall.create", params: { startX: 0, startY: 0, endX: 2, endY: 0 } },
    context,
  );
  const forged = { ...preview, result: validateProject(JSON.parse(JSON.stringify(s.project))) };
  const applied = applyCommand(s, forged, {});
  assert.notEqual(applied, forged.result);
  assert.equal(storeyOf(applied).walls[0]!.id, preview.created[0]!.id);
});
