import test from "node:test";
import assert from "node:assert/strict";
import {
  AUTO_DIMENSION_RULE,
  KUBATUR_STORED_NOTE,
  autoDimensionAt,
  autoStoreyDimensions,
  autoWallAt,
  storeyWallSelection,
  previewAutoDimensions,
  staleAutoDimensions,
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
import { addWall, updateWall } from "../walls/actions.ts";
import { standardLayerId } from "../../domain/layers/model.ts";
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
import { previewDeleteSelection } from "../elements/delete.ts";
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
  assert.equal(loaded.schemaVersion, 75);
  const plain = JSON.parse(serializeProject(house()));
  // A file of the previous format loads into the current one.
  assert.equal(readProjectFile(JSON.stringify({ ...plain, schemaVersion: 70 })).schemaVersion, 75);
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
  assert.equal(stored.schemaVersion, 75);
  // A 71 file has no rule and may not carry one.
  const { dimensionRule, ...plain } = stored;
  assert.ok(dimensionRule);
  const old = readProjectFile(JSON.stringify({ ...plain, schemaVersion: 71 }));
  assert.equal(old.schemaVersion, 75);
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

// --- Kubatur (PR-K1): every wall face that borders air is dimensioned.

const interiorLayer = (p: Project) => standardLayerId(p.layers, "interior-wall")!;
const declarationOf = (p: Project) => ({
  exterior: standardLayerId(p.layers, "exterior-wall"),
  interior: standardLayerId(p.layers, "interior-wall"),
});
const windowIn = (p: Project, wallId: string, id: string) =>
  addWindow(p, { id, wallId, width: 1.2, height: 1.35, sillHeight: 0.9, position: 0.5 });
const hiddenChains = (auto: AutoStoreyDimensions, side: string, outer: number[]) =>
  auto.dimensions
    .filter((d) => d.auto!.side === side && !outer.includes(d.offset))
    .map((d) => ({
      chain: d.auto!.chain,
      values: dimensionValues(d).map((v) => Math.round(v * 1000) / 1000),
      offset: d.offset,
    }));

test("a recess: the side walls hidden behind the building get their chains in front of the wall", () => {
  // U shape, 16 × 10 m; the recess between x = 4 and 12 is 6 m deep.
  let p = ring(createProject("p", "eg"), [
    [0, 0],
    [16, 0],
    [16, 10],
    [12, 10],
    [12, 4],
    [4, 4],
    [4, 10],
    [0, 10],
  ]);
  const walls = storeyOf(p).walls;
  // The wall at x = 12 looks to the left into the recess, the one at x = 4 to the right.
  p = windowIn(p, walls[3]!.id, "fl");
  p = windowIn(p, walls[5]!.id, "fr");
  const auto = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.equal(auto.crowded, 0);
  // Looking from the left: the outer chains at x < 0, and the face at x = 11,85 in the recess.
  const left = hiddenChains(auto, "left", [-1.65, -2.45, -3.25]);
  assert.deepEqual(left, [
    // 8, 16 and 24 mm on paper in front of the wall, towards the recess. The face runs from the
    // back wall of the recess (y = 4,15) to the end of the wing (10,15).
    { chain: "openings", values: [2.25, 1.2, 2.55], offset: 11.05 },
    // The end wall of the wing meets the facade from behind.
    { chain: "walls", values: [5.7, 0.3], offset: 10.25 },
    { chain: "overall", values: [6], offset: 9.45 },
  ]);
  const right = hiddenChains(auto, "right", [17.65, 18.45, 19.25]);
  assert.deepEqual(
    right.map((c) => [c.chain, c.offset]),
    [
      ["openings", 4.95],
      ["walls", 5.75],
      ["overall", 6.55],
    ],
  );
  // The back wall of the recess is the outermost face seen from the top: dimensioned outside.
  assert.deepEqual(chainsOf(auto, "top")[0]!.values, [4.3, 7.7, 4.3]);
  // Bottom has no hidden facade.
  assert.deepEqual(hiddenChains(auto, "bottom", [-1.65, -2.45, -3.25]), []);
  // The Kubatur: every face to the open air, none inside the building.
  assert.ok(auto.faces.length >= 8);
  assert.ok(auto.faces.every((f) => f.air === "outside"));
});

test("a narrow recess: chains without room are left out and counted", () => {
  // The recess is only 2 m wide: 1,70 m clear, half of it for each side.
  let p = ring(createProject("p", "eg"), [
    [0, 0],
    [10, 0],
    [10, 10],
    [6, 10],
    [6, 4],
    [4, 4],
    [4, 10],
    [0, 10],
  ]);
  p = windowIn(p, storeyOf(p).walls[3]!.id, "f");
  const outer = [-1.65, -2.45, -3.25, 11.65, 12.45, 13.25];
  // At 1:100 the first chain needs 0,80 m and its figure: no room on 0,85 m.
  const tight = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.deepEqual(hiddenChains(tight, "left", outer), []);
  assert.deepEqual(hiddenChains(tight, "right", outer), []);
  // Left: openings, walls, overall; right (no window): walls, overall.
  assert.equal(tight.crowded, 5);
  const auto = previewAutoDimensions(p, {}, ids());
  assert.ok(
    auto.notes.includes(
      "Level 01: 5 Ketten in Rücksprüngen oder Höfen ausgelassen, dort ist zu wenig Platz.",
    ),
  );
  // At 1:50 everything is half as large in the model: the first chain of each side fits.
  const half = autoStoreyDimensions(storeyOf(p), 50, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.equal(half.dimensions.filter((d) => d.offset > 4 && d.offset < 6).length, 2);
  assert.equal(half.crowded, 3);
});

test("a courtyard: enclosed by outer walls with the building behind them; a one-room house stays a room", () => {
  // 20 × 16 m with a courtyard of 8 × 6 m; an inner wall makes the declaration usable.
  let p = house(createProject("p", "eg"));
  assert.equal(
    autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p)).air.courts,
    0,
  );
  p = ring(createProject("p", "eg"), [
    [0, 0],
    [20, 0],
    [20, 16],
    [0, 16],
  ]);
  const court: [number, number][] = [
    [6, 5],
    [14, 5],
    [14, 11],
    [6, 11],
  ];
  p = ring(p, court);
  const courtWalls = storeyOf(p).walls.slice(4);
  p = windowIn(p, courtWalls[0]!.id, "hof-unten");
  // Without a declared inner wall every wall is an outer wall: nothing tells court from room.
  const undeclared = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.equal(undeclared.air.declared, false);
  assert.equal(undeclared.air.courts, 0);
  assert.equal(undeclared.air.enclosedInside, 1);
  assert.ok(undeclared.faces.every((f) => f.air === "outside"));
  // One declared inner wall and the court is found.
  p = addWall(p, {
    id: "innen",
    start: { x: 0, y: 13 },
    end: { x: 20, y: 13 },
    thickness: 0.115,
    height: 2.8,
    layerId: interiorLayer(p),
  });
  const auto = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.equal(auto.air.declared, true);
  assert.equal(auto.air.courts, 1);
  const faces = auto.faces.filter((f) => f.air === "court");
  assert.deepEqual(
    [...new Set(faces.map((f) => f.wallId))].sort(),
    courtWalls.map((w) => w.id).sort(),
  );
  // The lower court wall looks up into the court: its window is dimensioned inside the court.
  const top = hiddenChains(auto, "top", [17.65, 18.45, 19.25]);
  assert.deepEqual(top[0], { chain: "openings", values: [3.25, 1.2, 3.25], offset: 5.95 });
  // All four court walls get a chain; the court is 5,70 m and 7,70 m wide inside.
  for (const side of ["bottom", "top", "left", "right"])
    assert.ok(
      auto.dimensions.some(
        (d) =>
          d.auto!.side === side &&
          d.auto!.chain === "overall" &&
          [5.7, 7.7].includes(Math.round(dimensionValues(d)[0]! * 100) / 100),
      ),
      side,
    );
});

test("hints: contradictory declarations are named with their walls; plain buildings give none", () => {
  const newId = ids();
  assert.deepEqual(previewAutoDimensions(house(), {}, newId).hints, []);
  // A partition declared as an outer wall, and an outline wall declared as an inner wall.
  let p = house();
  const outline = storeyOf(p).walls[0]!;
  p = updateWall(p, outline.id, { layerId: interiorLayer(p) });
  p = wall(p, [4, 0], [4, 6], 0.115);
  const auto = previewAutoDimensions(p, {}, newId);
  assert.deepEqual(
    auto.hints.map((h) => [h.text, h.targets.map((t) => t.id)]),
    [
      ["Level 01: 1 Wand am Umriss ist als Innenwand geführt.", [outline.id]],
      [
        "Level 01: 1 Außenwand grenzt weder ans Freie noch an einen Hof.",
        [storeyOf(p).walls.at(-1)!.id],
      ],
    ],
  );
  // The command hands hints and the Kubatur to the preview.
  const preview = runCommand(
    { project: createHistory(p).present, revision: 1 },
    { command: "dimension.auto", params: {} },
    { newId },
  );
  assert.equal(preview.hints.length, 2);
  assert.ok(preview.marks.length >= 4);
  assert.ok(preview.marks.every((m) => m.storeyId === storeyOf(p).id));
});

// --- Kubatur (PR-K2): the user takes walls out of the hull or takes wall faces in.

test("an excluded wall has no face to the air: its openings and its recess chains go", () => {
  let p = ring(createProject("p", "eg"), [
    [0, 0],
    [16, 0],
    [16, 10],
    [12, 10],
    [12, 4],
    [4, 4],
    [4, 10],
    [0, 10],
  ]);
  const walls = storeyOf(p).walls;
  const recessWall = walls[3]!.id; // x = 12, looks left into the recess
  const bottomWall = walls[0]!.id;
  p = windowIn(p, recessWall, "fl");
  p = windowIn(p, bottomWall, "fu");
  const outer = [-1.65, -2.45, -3.25];
  const all = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.equal(hiddenChains(all, "left", outer).length, 3);
  assert.equal(chainsOf(all, "bottom")[0]!.chain, "openings");
  // Without the recess wall: no chains in front of it, its face is not part of the hull.
  const less = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p), {
    excluded: [recessWall],
  });
  assert.deepEqual(hiddenChains(less, "left", outer), []);
  assert.ok(less.faces.every((f) => f.wallId !== recessWall));
  // The other recess wall is untouched.
  assert.equal(hiddenChains(less, "right", [17.65, 18.45, 19.25]).length, 2);
  // An excluded outline wall keeps the outline, but gives no opening measures.
  const plain = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p), {
    excluded: [bottomWall],
  });
  assert.deepEqual(
    chainsOf(plain, "bottom").map((c) => c.chain),
    ["walls", "overall"],
  );
  assert.deepEqual(chainsOf(plain, "bottom").at(-1)!.values, [16.3]);
});

test("an included wall face is dimensioned on the clicked side; the click finds wall and side", () => {
  // A partition in the house, with a door: the program does not see it as bordering air.
  let p = house();
  p = wall(p, [0, 3], [8, 3], 0.115);
  const partition = storeyOf(p).walls.at(-1)!.id;
  p = windowIn(p, partition, "durchgang");
  const outer = [-1.65, -2.45, -3.25, 7.65, 8.45, 9.25];
  const none = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p));
  assert.deepEqual(hiddenChains(none, "bottom", outer), []);
  // A click just below the partition: this wall, the side looking down.
  assert.deepEqual(autoWallAt(storeyOf(p), { x: 4, y: 2.97 }, 0.3), {
    wallId: partition,
    side: "bottom",
  });
  assert.deepEqual(autoWallAt(storeyOf(p), { x: 4, y: 3.04 }, 0.3), {
    wallId: partition,
    side: "top",
  });
  assert.equal(autoWallAt(storeyOf(p), { x: 4, y: 1.5 }, 0.3), null);
  const more = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p), {
    included: [{ wallId: partition, side: "bottom" }],
  });
  // In front of its lower face (y = 2,9425), in the room below: the opening with its piers.
  const added = hiddenChains(more, "bottom", outer);
  assert.deepEqual(added[0], {
    chain: "openings",
    values: [3.25, 1.2, 3.25],
    offset: 2.1425,
  });
  assert.ok(more.faces.some((f) => f.wallId === partition));
  // The wrong side for the wall's direction is ignored.
  const wrong = autoStoreyDimensions(storeyOf(p), 100, AUTO_DIMENSION_RULE, declarationOf(p), {
    included: [{ wallId: partition, side: "left" }],
  });
  assert.deepEqual(wrong.dimensions, none.dimensions);
});

test("command dimension.auto takes the selection as parameters and stores it with the chains", () => {
  let p = house();
  p = wall(p, [0, 3], [8, 3], 0.115);
  const partition = storeyOf(p).walls.at(-1)!.id;
  p = windowIn(p, partition, "durchgang");
  const bottomWall = storeyOf(p).walls[0]!.id;
  const state = { project: createHistory(p).present, revision: 3 };
  const context = { newId: ids() };
  const preview = runCommand(
    state,
    {
      command: "dimension.auto",
      params: {
        exclude: [{ kind: "wall", id: bottomWall }],
        includeBottom: [{ kind: "wall", id: partition }],
      },
    },
    context,
  );
  assert.equal(
    preview.notes[0],
    "1 Wand abgewählt, 1 Wandfläche angewählt. Die Auswahl wird im Projekt gespeichert.",
  );
  // The marks carry their wall: the partition is part of the hull now, the excluded wall not.
  const marked = new Set(preview.marks.map((m) => m.target?.id));
  assert.ok(marked.has(partition) && !marked.has(bottomWall));
  // The walls stay as they are; the selection is stored with the chains (PR-D1).
  const applied = applyCommand(state, preview, {});
  assert.deepEqual(storeyOf(applied).walls, storeyOf(p).walls);
  assert.equal(applied.dimensionRule, undefined);
  assert.deepEqual(storeyOf(applied).dimensionWalls, {
    excluded: [bottomWall],
    included: [{ wallId: partition, side: "bottom" }],
  });
  // Dimensioning again without wall lists uses the stored selection.
  const again = runCommand(
    { project: createHistory(applied).present, revision: 4 },
    { command: "dimension.auto", params: {} },
    context,
  );
  const againMarked = new Set(again.marks.map((m) => m.target?.id));
  assert.ok(!againMarked.has(bottomWall) && againMarked.has(partition));
  assert.equal(again.notes[0], preview.notes[0]);
  assert.deepEqual(
    storeyOf(applyCommand({ project: createHistory(applied).present, revision: 4 }, again, {}))
      .dimensions?.length,
    storeyOf(applied).dimensions?.length,
  );
  // "reset" returns to the hull the program assumes and clears the stored selection.
  const fresh = runCommand(
    { project: createHistory(applied).present, revision: 4 },
    { command: "dimension.auto", params: { hull: "reset" } },
    context,
  );
  assert.ok(new Set(fresh.marks.map((m) => m.target?.id)).has(bottomWall));
  assert.equal(
    storeyOf(applyCommand({ project: createHistory(applied).present, revision: 4 }, fresh, {}))
      .dimensionWalls,
    undefined,
  );
  assert.throws(
    () => runCommand(state, { command: "dimension.auto", params: { hull: "anders" } }, context),
    (e: unknown) => e instanceof CommandError && e.code === "WERT_UNGUELTIG",
  );
  // Unknown walls are refused.
  assert.throws(
    () =>
      runCommand(
        state,
        { command: "dimension.auto", params: { exclude: [{ kind: "wall", id: "nix" }] } },
        context,
      ),
    (e: unknown) => e instanceof CommandError && e.code === "ZIEL_FEHLT",
  );
});

test("PR-D1: the correction of the Kubatur is stored per storey, in one Undo step, in the file", () => {
  let p = house(createStandardProject("p", "eg", "og"));
  const bottomWall = storeyOf(p).walls[0]!.id;
  const newId = ids();
  const first = previewAutoDimensions(
    p,
    { storeyId: "eg", walls: { excluded: [bottomWall, "gibt-es-nicht"] } },
    newId,
  );
  // Only walls of the storey are stored; the other storey stays untouched.
  assert.deepEqual(storeyOf(first.result).dimensionWalls, { excluded: [bottomWall] });
  assert.equal(first.result.storeys.find((s) => s.id === "og")!.dimensionWalls, undefined);
  // One Undo takes chains and selection back together.
  const history = commitProject(createHistory(p), first.result);
  const undone = storeyOf(undoProject(history).present);
  assert.equal(undone.dimensionWalls, undefined);
  assert.equal(undone.dimensions, undefined);
  // The file keeps it; a file of format 72 loads without one and may not carry one.
  const text = serializeProject(first.result);
  const loaded = readProjectFile(text);
  assert.equal(loaded.schemaVersion, 75);
  assert.deepEqual(storeyOf(loaded).dimensionWalls, { excluded: [bottomWall] });
  const old = JSON.parse(serializeProject(house()));
  assert.equal(readProjectFile(JSON.stringify({ ...old, schemaVersion: 72 })).schemaVersion, 75);
  const forged = JSON.parse(text);
  forged.schemaVersion = 72;
  assert.throws(() => readProjectFile(JSON.stringify(forged)));
  // Dimensioning again without a selection uses the stored one: the same chains.
  p = first.result;
  const again = previewAutoDimensions(p, { storeyId: "eg" }, newId);
  assert.equal(again.created.length, first.created.length);
  assert.deepEqual(storeyOf(again.result).dimensionWalls, { excluded: [bottomWall] });
  // An empty selection clears it; the program's own hull has more chains.
  const reset = previewAutoDimensions(p, { storeyId: "eg", walls: {} }, newId);
  assert.equal(storeyOf(reset.result).dimensionWalls, undefined);
  assert.ok(!reset.notes.some((n) => n.endsWith(KUBATUR_STORED_NOTE)));
  assert.ok(again.notes.some((n) => n.endsWith(KUBATUR_STORED_NOTE)));
});

test("PR-D1: a deleted wall drops out of the stored selection", () => {
  let p = house();
  p = wall(p, [0, 3], [8, 3], 0.115);
  const partition = storeyOf(p).walls.at(-1)!.id;
  const newId = ids();
  p = previewAutoDimensions(
    p,
    { walls: { included: [{ wallId: partition, side: "bottom" }] } },
    newId,
  ).result;
  assert.deepEqual(storeyOf(p).dimensionWalls, {
    included: [{ wallId: partition, side: "bottom" }],
  });
  p = previewDeleteSelection(p, [{ kind: "wall", id: partition }], undefined).result;
  assert.equal(storeyWallSelection(storeyOf(p)), undefined);
  const again = previewAutoDimensions(p, {}, newId);
  assert.equal(storeyOf(again.result).dimensionWalls, undefined);
  assert.ok(!again.notes.some((n) => n.endsWith(KUBATUR_STORED_NOTE)));
});

test("PR-D1: a click finds the automatic chain under it, not a chain made by hand", () => {
  const p = previewAutoDimensions(house(), {}, ids()).result;
  const chain = storeyOf(p).dimensions!.find((d) => d.auto!.side === "bottom")!;
  const onLine = { x: 4, y: chain.offset };
  assert.equal(autoDimensionAt(storeyOf(p), { x: 4, y: chain.offset + 0.2 }, 0.3), chain.id);
  assert.equal(autoDimensionAt(storeyOf(p), { x: 4, y: 3 }, 0.3), null);
  assert.equal(autoDimensionAt(storeyOf(p), { x: 40, y: chain.offset }, 0.3), null);
  // Edited by hand the chain is the user's own: no click opens the preview from it.
  const own = updateDimension(p, chain.id, { offset: chain.offset + 0.4 });
  assert.equal(storeyOf(own).dimensions!.find((d) => d.id === chain.id)!.auto, undefined);
  assert.equal(autoDimensionAt(storeyOf(own), onLine, 0.3), null);
});

test("PR-D2: automatic chains know when they no longer fit the model; nothing changes by itself", () => {
  const newId = ids();
  let p = house();
  // No automatic chains: nothing to be out of date.
  assert.equal(staleAutoDimensions(p, "eg"), null);
  p = windowIn(p, storeyOf(p).walls[0]!.id, "f1");
  p = previewAutoDimensions(p, {}, newId).result;
  assert.equal(staleAutoDimensions(p, "eg"), null);
  // The file round trip keeps them up to date.
  assert.equal(staleAutoDimensions(readProjectFile(serializeProject(p)), "eg"), null);
  const chains = storeyOf(p).dimensions!;
  const right = storeyOf(p).walls[1]!;

  // A wall gets thicker: chains that measure it are out of date, the model keeps the old ones.
  const thicker = updateWall(p, right.id, { thickness: 0.5 });
  const stale = staleAutoDimensions(thicker, "eg")!;
  assert.ok(stale.ids.length > 0 && stale.ids.length < chains.length);
  assert.deepEqual(storeyOf(thicker).dimensions, chains);
  // Dimensioning again brings them up to date; Undo of the change does, too.
  assert.equal(staleAutoDimensions(previewAutoDimensions(thicker, {}, newId).result, "eg"), null);
  assert.equal(
    staleAutoDimensions(undoProject(commitProject(createHistory(p), thicker)).present, "eg"),
    null,
  );

  // A window moves: only the chain with the openings of that side is out of date.
  const moved = updateWindow(p, "f1", { position: 0.3 });
  const openings = staleAutoDimensions(moved, "eg")!;
  assert.deepEqual(
    openings.ids,
    chains
      .filter((d) => d.auto!.side === "bottom" && d.auto!.chain === "openings")
      .map((d) => d.id),
  );
  assert.equal(openings.missing, 1);

  // A change that touches no measure gives no hint.
  assert.equal(staleAutoDimensions(updateWall(p, right.id, { height: 3.2 }), "eg"), null);

  // A new window on a side without openings: its chain is missing, and the chains outside of
  // it move outwards to make room.
  const more = windowIn(p, storeyOf(p).walls[2]!.id, "f2");
  assert.deepEqual(staleAutoDimensions(more, "eg"), {
    ids: chains.filter((d) => d.auto!.side === "top").map((d) => d.id),
    missing: 3,
  });

  // A chain edited by hand is the user's own and never out of date; an unknown storey is not.
  const own = updateDimension(thicker, stale.ids[0]!, { offset: -9 });
  assert.ok(!staleAutoDimensions(own, "eg")!.ids.includes(stale.ids[0]!));
  assert.equal(staleAutoDimensions(p, "nix"), null);

  // The stored correction of the Kubatur is part of what is expected.
  const corrected = previewAutoDimensions(p, { walls: { excluded: [right.id] } }, newId).result;
  assert.equal(staleAutoDimensions(corrected, "eg"), null);
});
