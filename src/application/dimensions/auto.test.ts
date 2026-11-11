import test from "node:test";
import assert from "node:assert/strict";
import {
  AUTO_DIMENSION_RULE,
  autoStoreyDimensions,
  previewAutoDimensions,
  projectDimensionRule,
  type AutoDimensionRule,
  type AutoStoreyDimensions,
} from "./auto.ts";
import {
  clearOfficeDimensionRule,
  readOfficeDimensionRule,
  writeOfficeDimensionRule,
} from "../../interop/dimension-rule-storage.ts";
import { addDimension, setDimensionRule, updateDimension } from "./actions.ts";
import { createProject, createStandardProject } from "../projects/create.ts";
import { addWall } from "../walls/actions.ts";
import { addWindow, updateWindow } from "../windows/actions.ts";
import { commitProject, createHistory, undoProject } from "../history/project-history.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { dimensionValues } from "../../domain/elements/dimension/model.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { readProjectFile } from "../../lib/bim/history.ts";
import type { Project } from "../../domain/project/schema.ts";
import { applyCommand, runCommand } from "../commands/run.ts";
import { commandFromText } from "../commands/text.ts";
import { CommandError } from "../commands/errors.ts";
import { beginSelectionMove, previewSelectionMove } from "../selection/move.ts";
import { copySelection, pasteClipboard } from "../clipboard/clipboard.ts";

/** docs/AUTO_BEMASSUNG.md: the chains of the rule, from the building outwards. */

const T = 0.3;
let seq = 0;
const wall = (p: Project, start: [number, number], end: [number, number], thickness = T) =>
  addWall(p, {
    id: `w${++seq}`,
    start: { x: start[0], y: start[1] },
    end: { x: end[0], y: end[1] },
    thickness,
    height: 2.8,
  });
/** Closed ring of walls through the corners, axes on the given points. */
function ring(p: Project, corners: [number, number][]): Project {
  corners.forEach((c, i) => {
    p = wall(p, c, corners[(i + 1) % corners.length]!);
  });
  return p;
}
/** 8 × 6 m house (axes), 30 cm walls: outer faces from -0,15 to 8,15 and -0,15 to 6,15. */
const house = (p: Project = createProject("p", "eg")) =>
  ring(p, [
    [0, 0],
    [8, 0],
    [8, 6],
    [0, 6],
  ]);

const chainsOf = (auto: AutoStoreyDimensions, side: string) =>
  auto.dimensions
    .filter((d) => d.auto!.side === side)
    .map((d) => ({
      chain: d.auto!.chain,
      values: dimensionValues(d).map((v) => Math.round(v * 1000) / 1000),
      offset: d.offset,
      orientation: d.orientation,
    }));

test("a plain house: wall thicknesses with the room, and the overall measure, on all four sides", () => {
  const auto = autoStoreyDimensions(storeyOf(house()), 100);
  assert.equal(auto.oblique, 0);
  for (const [side, room, total] of [
    ["bottom", 7.7, 8.3],
    ["top", 7.7, 8.3],
    ["left", 5.7, 6.3],
    ["right", 5.7, 6.3],
  ] as const) {
    const chains = chainsOf(auto, side);
    // No projections, no openings: those chains say nothing and are left out.
    assert.deepEqual(
      chains.map((c) => [c.chain, c.values]),
      [
        ["walls", [0.3, room, 0.3]],
        ["overall", [total]],
      ],
      side,
    );
  }
  // 15 mm and 23 mm on paper at 1:100 outside the outer face (-0,15 m).
  const bottom = chainsOf(auto, "bottom");
  assert.deepEqual(
    bottom.map((c) => c.offset),
    [-1.65, -2.45],
  );
  assert.ok(bottom.every((c) => c.orientation === "horizontal"));
  const right = chainsOf(auto, "right");
  assert.deepEqual(
    right.map((c) => c.offset),
    [9.65, 10.45],
  );
  assert.ok(right.every((c) => c.orientation === "vertical"));
  // At 1:50 the chains sit half as far out in the model: the same distance on paper.
  assert.equal(chainsOf(autoStoreyDimensions(storeyOf(house()), 50), "bottom")[0]!.offset, -0.9);
});

test("openings: Rohbaumaße of the windows and doors of the facade with their piers", () => {
  let p = house();
  const bottomWall = storeyOf(p).walls[0]!;
  p = addWindow(p, {
    id: "f1",
    wallId: bottomWall.id,
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.25,
  });
  p = addWindow(p, {
    id: "f2",
    wallId: bottomWall.id,
    width: 2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.75,
  });
  const auto = autoStoreyDimensions(storeyOf(p), 100);
  // Centres at 2 and 6 m of the axis; the chain starts at the outer corner (-0,15).
  assert.deepEqual(chainsOf(auto, "bottom"), [
    {
      chain: "openings",
      values: [1.55, 1.2, 2.4, 2, 1.15],
      offset: -1.65,
      orientation: "horizontal",
    },
    { chain: "walls", values: [0.3, 7.7, 0.3], offset: -2.45, orientation: "horizontal" },
    { chain: "overall", values: [8.3], offset: -3.25, orientation: "horizontal" },
  ]);
  // The other sides have no openings: no such chain there.
  assert.ok(chainsOf(auto, "top").every((c) => c.chain !== "openings"));
  // The measured points lie on the outer face of the facade.
  const openings = auto.dimensions.find(
    (d) => d.auto!.side === "bottom" && d.auto!.chain === "openings",
  )!;
  assert.ok(openings.points.every((pt) => pt.y === -0.15));
});

test("an L-shaped house: the projection chain measures the steps of the outline", () => {
  // 10 × 8 m, the upper right 4 × 3 m cut out.
  const p = ring(createProject("p", "eg"), [
    [0, 0],
    [10, 0],
    [10, 5],
    [6, 5],
    [6, 8],
    [0, 8],
  ]);
  const auto = autoStoreyDimensions(storeyOf(p), 100);
  // From the top the outline steps down at the inner corner.
  const top = chainsOf(auto, "top");
  assert.deepEqual(top[0]!.chain, "projections");
  assert.deepEqual(top[0]!.values, [6.3, 4]);
  assert.deepEqual(top.at(-1), {
    chain: "overall",
    values: [10.3],
    // Third chain: 15 + 2 × 8 mm on paper beyond the outermost face (8,15), also above the
    // recessed part.
    offset: 11.25,
    orientation: "horizontal",
  });
  // From the right likewise; from the bottom and left the house is plain.
  assert.deepEqual(chainsOf(auto, "right")[0]!.values, [5.3, 3]);
  assert.ok(chainsOf(auto, "bottom").every((c) => c.chain !== "projections"));
  assert.ok(chainsOf(auto, "left").every((c) => c.chain !== "projections"));
  // The extension line of the step starts at the face that is further out.
  const projections = auto.dimensions.find(
    (d) => d.auto!.side === "top" && d.auto!.chain === "projections",
  )!;
  assert.deepEqual(
    projections.points.map((pt) => pt.y),
    [8.15, 8.15, 5.15],
  );
});

test("inner walls that reach the facade give wall thicknesses and clear room widths", () => {
  let p = house();
  // A 12 cm partition from the bottom wall to the top wall at x = 3.
  p = wall(p, [3, 0], [3, 6], 0.12);
  const auto = autoStoreyDimensions(storeyOf(p), 100);
  assert.deepEqual(chainsOf(auto, "bottom")[0], {
    chain: "walls",
    values: [0.3, 2.79, 0.12, 4.79, 0.3],
    offset: -1.65,
    orientation: "horizontal",
  });
  // The partition runs along the left and right sides: nothing to measure across there.
  assert.deepEqual(chainsOf(auto, "left")[0]!.values, [0.3, 5.7, 0.3]);
});

test("oblique walls are left out and counted", () => {
  const p = wall(house(), [1, 1], [3, 2]);
  const auto = autoStoreyDimensions(storeyOf(p), 100);
  assert.equal(auto.oblique, 1);
  assert.deepEqual(chainsOf(auto, "bottom").at(-1)!.values, [8.3]);
});

const ids = () => {
  let n = 0;
  return (kind: string) => `${kind}-auto-${++n}`;
};

test("the building: every storey, one result, hand-drawn chains stay; again replaces only the automatic ones", () => {
  let p = house(createStandardProject("p", "eg", "og"));
  const window = { id: "f", wallId: storeyOf(p).walls[0]!.id };
  p = addWindow(p, { ...window, width: 1.2, height: 1.35, sillHeight: 0.9, position: 0.5 });
  // A chain drawn by hand.
  p = addDimension(p, {
    id: "hand",
    orientation: "horizontal",
    offset: -5,
    points: [
      { x: 0, y: 0 },
      { x: 8, y: 0 },
    ],
  });
  const history = createHistory(p);
  const first = previewAutoDimensions(history.present, {}, ids());
  // The upper storey has no walls: only the ground storey is dimensioned.
  assert.deepEqual(
    first.perStorey.map((s) => [s.name, s.chains, s.replaced]),
    [["Erdgeschoss", 9, 0]],
  );
  assert.match(first.summary, /^Erdgeschoss bemaßen: 9 Maßketten\. Von Hand/);
  assert.equal(first.created.length, 9);
  const dims = storeyOf(first.result).dimensions!;
  assert.equal(dims.length, 10);
  assert.ok(dims.find((d) => d.id === "hand") && !dims.find((d) => d.id === "hand")!.auto);
  // One Undo step for the whole building.
  const committed = commitProject(history, first.result);
  assert.equal(committed.past.length, 1);
  assert.equal(storeyOf(undoProject(committed).present).dimensions!.length, 1);

  // The client moves the window and makes it wider: dimension again.
  const changed = updateWindow(first.result, "f", { width: 2, position: 0.4 });
  const again = previewAutoDimensions(changed, {}, ids());
  assert.deepEqual(
    again.perStorey.map((s) => [s.chains, s.replaced]),
    [[9, 9]],
  );
  assert.match(again.summary, /9 Maßketten, ersetzt 9 automatische/);
  const next = storeyOf(again.result).dimensions!;
  assert.equal(next.length, 10);
  assert.ok(next.some((d) => d.id === "hand"));
  const openings = next.find((d) => d.auto?.side === "bottom" && d.auto.chain === "openings")!;
  assert.deepEqual(
    dimensionValues(openings).map((v) => Math.round(v * 1000) / 1000),
    [2.35, 2, 3.95],
  );
});

test("a chain edited by hand becomes the user's own and survives dimensioning again", () => {
  const newId = ids();
  const first = previewAutoDimensions(house(), {}, newId);
  const overall = storeyOf(first.result).dimensions!.find(
    (d) => d.auto?.side === "bottom" && d.auto.chain === "overall",
  )!;
  // Moving the line or the points is an edit by hand; the display is not.
  const styled = updateDimension(first.result, overall.id, { terminator: "dot" });
  assert.ok(storeyOf(styled).dimensions!.find((d) => d.id === overall.id)!.auto);
  const moved = updateDimension(first.result, overall.id, { offset: -9 });
  assert.equal(storeyOf(moved).dimensions!.find((d) => d.id === overall.id)!.auto, undefined);
  const again = previewAutoDimensions(moved, {}, newId);
  const dims = storeyOf(again.result).dimensions!;
  assert.equal(dims.find((d) => d.id === overall.id)!.offset, -9);
  // 7 automatic chains replaced, 8 new ones beside the kept one.
  assert.deepEqual(
    again.perStorey.map((s) => [s.chains, s.replaced]),
    [[8, 7]],
  );
  assert.equal(dims.length, 9);
});

test("one storey only, unknown storeys and empty buildings", () => {
  let p = house(createStandardProject("p", "eg", "og"));
  const og = { ...p, workingStoreyId: "og" };
  p = { ...house(og), workingStoreyId: "eg" };
  const all = previewAutoDimensions(p, {}, ids());
  assert.deepEqual(
    all.perStorey.map((s) => s.name),
    ["Erdgeschoss", "1. Obergeschoss"],
  );
  assert.match(
    all.summary,
    /^2 Geschosse \(Erdgeschoss 8 · 1\. Obergeschoss 8\) bemaßen: 16 Maßketten/,
  );
  const one = previewAutoDimensions(p, { storeyId: "og" }, ids());
  assert.deepEqual(
    one.perStorey.map((s) => s.name),
    ["1. Obergeschoss"],
  );
  assert.equal(one.result.storeys.find((s) => s.id === "eg")!.dimensions, undefined);
  assert.throws(() => previewAutoDimensions(p, { storeyId: "dg" }, ids()), /Unbekanntes Geschoss/);
  assert.throws(
    () => previewAutoDimensions(createProject("p", "eg"), {}, ids()),
    /Nichts zu bemaßen/,
  );
});

test("file format 71: automatic chains round-trip; a 70 file loads and may not carry the marker", () => {
  const auto = previewAutoDimensions(house(), {}, ids()).result;
  const text = serializeProject(auto);
  const loaded = readProjectFile(text);
  assert.deepEqual(storeyOf(loaded).dimensions, storeyOf(auto).dimensions);
  assert.equal(loaded.schemaVersion, 72);
  const plain = JSON.parse(serializeProject(house()));
  // A file of the previous format loads into the current one.
  assert.equal(readProjectFile(JSON.stringify({ ...plain, schemaVersion: 70 })).schemaVersion, 72);
  // The marker is not part of format 70.
  const forged = JSON.parse(text);
  forged.schemaVersion = 70;
  assert.throws(() => readProjectFile(JSON.stringify(forged)));
  assert.equal(AUTO_DIMENSION_RULE.chains.length, 4);
});

test("command dimension.auto: preview, apply for the same revision, error codes; sentences of text and voice", () => {
  const p = createHistory(house(createStandardProject("p", "eg", "og"))).present;
  const state = { project: p, revision: 7 };
  const context = { newId: ids() };
  const preview = runCommand(state, { command: "dimension.auto", params: {} }, context);
  assert.equal(preview.title, "Gebäude bemaßen");
  assert.equal(preview.created.length, 8);
  assert.ok(preview.created.every((c) => c.kind === "dimension"));
  assert.equal(storeyOf(p).dimensions, undefined);
  assert.equal(applyCommand(state, preview, {}), preview.result);
  // Another revision: stale.
  assert.throws(
    () => applyCommand({ project: p, revision: 8 }, preview, {}),
    (e: unknown) => e instanceof CommandError && e.code === "VERALTET",
  );
  assert.throws(
    () => runCommand(state, { command: "dimension.auto", params: { storey: "dg" } }, context),
    (e: unknown) => e instanceof CommandError && e.code === "ZIEL_FEHLT",
  );
  // The upper storey has no walls.
  assert.throws(
    () => runCommand(state, { command: "dimension.auto", params: { storey: "og" } }, context),
    (e: unknown) =>
      e instanceof CommandError && e.code === "PASST_NICHT" && /Nichts zu bemaßen/.test(e.message),
  );

  const all = { command: "dimension.auto", params: {} };
  for (const text of [
    "Gebäude bemaßen",
    "gebaeude bemassen",
    "Bemaße mein ganzes Gebäude neu",
    "Alles neu bemaßen.",
    "Bitte das Haus einmal neu vermaßen",
  ])
    assert.deepEqual(commandFromText(p, text), all, text);
  assert.deepEqual(commandFromText(p, "EG neu bemaßen"), {
    command: "dimension.auto",
    params: { storey: "eg" },
  });
  assert.deepEqual(commandFromText(p, "Bemaße das Obergeschoss"), {
    command: "dimension.auto",
    params: { storey: "og" },
  });
  // Not a dimensioning sentence: other grammars answer.
  assert.equal(commandFromText(p, "Wandhöhe auf 2,5 m"), null);
  assert.equal(commandFromText(p, "Wie viele Maßketten gibt es?"), null);
  // Messages instead of guesses.
  assert.throws(
    () => commandFromText(p, "Fenster bemaßen"),
    /nicht „fenster“\. Beispiele: Gebäude bemaßen/,
  );
  assert.throws(
    () => commandFromText(p, "DG bemaßen"),
    /Ein Geschoss „DG“ gibt es im Projekt nicht/,
  );
  assert.throws(() => commandFromText(p, "EG und OG bemaßen"), /Bitte ein Geschoss nennen/);
});

test("copies and moved chains are the user's own", () => {
  const first = previewAutoDimensions(house(), {}, ids()).result;
  const chain = storeyOf(first).dimensions![0]!;
  const target = [{ kind: "dimension" as const, id: chain.id }];
  const session = beginSelectionMove(first, target, { x: 0, y: 0 });
  const moved = previewSelectionMove(session, first, target, { x: 0, y: -1 });
  assert.equal(storeyOf(moved).dimensions!.find((d) => d.id === chain.id)!.auto, undefined);
  const pasted = pasteClipboard(first, copySelection(first, target), (kind) => `${kind}-copy`);
  const copy = storeyOf(pasted.project).dimensions!.find((d) => d.id === "dimension-copy")!;
  assert.equal(copy.auto, undefined);
});

test("Bemaßungsvorlage: order, switched-off chains and sides, distances and display follow the project's rule", () => {
  let p = house();
  p = addWindow(p, {
    id: "f",
    wallId: storeyOf(p).walls[0]!.id,
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.5,
  });
  assert.deepEqual(projectDimensionRule(p), AUTO_DIMENSION_RULE);
  // Overall measure innermost, no wall chain, only bottom and left, wider apart, dots.
  const rule: AutoDimensionRule = {
    chains: ["overall", "openings"],
    sides: ["bottom", "left"],
    firstOffsetMm: 20,
    spacingMm: 10,
    terminator: "dot",
    extension: 5,
  };
  const withRule = setDimensionRule(p, rule);
  assert.deepEqual(projectDimensionRule(withRule), rule);
  const auto = previewAutoDimensions(withRule, {}, ids());
  const dims = storeyOf(auto.result).dimensions!;
  assert.deepEqual(
    dims.map((d) => [d.auto!.side, d.auto!.chain, d.offset]),
    [
      // 20 mm and 30 mm on paper at 1:100 outside the face at -0,15.
      ["bottom", "overall", -2.15],
      ["bottom", "openings", -3.15],
      // The left side has no openings.
      ["left", "overall", -2.15],
    ],
  );
  assert.ok(dims.every((d) => d.terminator === "dot" && d.extension === 5));
  assert.ok(dims.every((d) => d.units === undefined && d.textSize === undefined));

  // The rule is a model change: one Undo step, and it travels with the file.
  const history = commitProject(createHistory(p), withRule);
  assert.equal(history.past.length, 1);
  assert.deepEqual(projectDimensionRule(undoProject(history).present), AUTO_DIMENSION_RULE);
  assert.deepEqual(readProjectFile(serializeProject(withRule)).dimensionRule, rule);

  // Dimensioning again with another rule also removes the chains of sides now switched off.
  const all = previewAutoDimensions(p, {}, ids()).result;
  const narrowed = previewAutoDimensions(
    setDimensionRule(all, { ...AUTO_DIMENSION_RULE, sides: ["top"] }),
    {},
    ids(),
  );
  assert.ok(storeyOf(narrowed.result).dimensions!.every((d) => d.auto!.side === "top"));
});

test("Bemaßungsvorlage: invalid rules are refused; format 72 round-trips, 71 files load without a rule", () => {
  const p = house();
  const bad: Partial<AutoDimensionRule>[] = [
    { chains: [] },
    { sides: [] },
    { chains: ["overall", "overall"] },
    { sides: ["top", "top"] },
    { firstOffsetMm: 2 },
    { spacingMm: 0 },
    { spacingMm: Number.NaN },
    { chains: ["diagonal" as never] },
  ];
  for (const change of bad)
    assert.throws(
      () => setDimensionRule(p, { ...AUTO_DIMENSION_RULE, ...change }),
      JSON.stringify(change),
    );
  const stored = JSON.parse(serializeProject(setDimensionRule(p, AUTO_DIMENSION_RULE)));
  assert.equal(stored.schemaVersion, 72);
  // A 71 file has no rule and may not carry one.
  const { dimensionRule, ...plain } = stored;
  assert.ok(dimensionRule);
  const old = readProjectFile(JSON.stringify({ ...plain, schemaVersion: 71 }));
  assert.equal(old.schemaVersion, 72);
  assert.equal(old.dimensionRule, undefined);
  assert.throws(() => readProjectFile(JSON.stringify({ ...stored, schemaVersion: 71 })));
});

test("office standard: stored on this computer, checked when read", () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  assert.equal(readOfficeDimensionRule(store), null);
  const rule: AutoDimensionRule = { ...AUTO_DIMENSION_RULE, chains: ["openings", "overall"] };
  writeOfficeDimensionRule(store, rule);
  assert.deepEqual(readOfficeDimensionRule(store), rule);
  assert.throws(() => writeOfficeDimensionRule(store, { ...rule, sides: [] }));
  // Broken or foreign content never becomes a rule.
  data.set("novikov.dimension-rule.v1", "{not json");
  assert.equal(readOfficeDimensionRule(store), null);
  data.set("novikov.dimension-rule.v1", JSON.stringify({ ...rule, spacingMm: 900 }));
  assert.equal(readOfficeDimensionRule(store), null);
  clearOfficeDimensionRule(store);
  assert.equal(readOfficeDimensionRule(store), null);
});
