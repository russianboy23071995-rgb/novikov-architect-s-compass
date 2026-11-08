import test from "node:test";
import assert from "node:assert/strict";
import { IfcAPI } from "web-ifc";
import { createStandardProject } from "../projects/create.ts";
import { resolveStoreyLevels } from "../../domain/storeys/heights.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { readIfc } from "../../interop/ifc-import/read.ts";
import { ifcFixture } from "../../interop/ifc-import/fixture.ts";
import { ifcWallInput } from "../../interop/ifc-import/walls.ts";
import {
  doorLeaf,
  importIfcWalls,
  mapIfcStoreys,
  outerWalls,
  type ImportedWall,
} from "./ifc-walls.ts";
import { exportIfc } from "../../lib/bim/ifc.ts";
import { createExampleProject } from "../../components/cad/bim-view.ts";
import { updateWall } from "../walls/actions.ts";
import { addWindow } from "../windows/actions.ts";
import { addSlab } from "../slabs/actions.ts";
import { WINDOW_INSERT_DEFAULTS } from "../../domain/elements/window/insert.ts";

// docs/IFC_IMPORT.md, K0+K1: IFC walls become the project's own walls.
const base = () => createStandardProject("p", "eg", "og");
const levels = (p: ReturnType<typeof base>) =>
  resolveStoreyLevels(p.storeys, p.groundStoreyId).map((l, i) => [p.storeys[i]!.name, l.elevation]);
const wall = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  extra: Partial<ImportedWall> = {},
) => ({
  storey: 1,
  start: { x: x0, y: y0 },
  end: { x: x1, y: y1 },
  thickness: 0.24,
  bottom: -0.15,
  top: 2.85,
  ...extra,
});

test("ifc walls: storeys matched by height, a basement added below", () => {
  const p = base();
  const m = mapIfcStoreys(
    p,
    [
      { name: "UG", elevation: -3 },
      { name: "EG", elevation: 0.02 },
      { name: "Zwischen", elevation: 1.5 },
    ],
    (i) => `n${i}`,
  );
  assert.deepEqual(m.added, ["UG"]);
  assert.deepEqual(m.approximated, ["Zwischen"]);
  assert.deepEqual(m.target, ["n0", "eg", "eg"]);
  assert.deepEqual(
    resolveStoreyLevels(m.storeys, p.groundStoreyId).map((l) => l.elevation),
    [-3, 0, 3],
  );
});

test("ifc walls: own walls with foot, height, corners and T-junctions in one step", () => {
  // An L of two outer walls (running to the outer corner, as mitred exports do) and an inner
  // wall ending at the face of the long one; one wall in the basement.
  const input = {
    storeys: [
      { name: "UG", elevation: -3 },
      { name: "EG", elevation: 0 },
    ],
    walls: [
      wall(-0.12, 0, 5, 0),
      wall(0, -0.12, 0, 4),
      wall(2.5, 0.12, 2.5, 4, { thickness: 0.115 }),
      wall(0, 0, 4, 0, { storey: 0, bottom: -3.15, top: -0.15 }),
      // Too short: left out.
      wall(1, 1, 1.02, 1),
    ],
  };
  const { project, report } = importIfcWalls(base(), input, "ifc1");
  assert.deepEqual(levels(project), [
    ["UG", -3],
    ["Erdgeschoss", 0],
    ["1. Obergeschoss", 3],
  ]);
  assert.deepEqual(
    { ...report },
    {
      walls: 4,
      addedStoreys: ["UG"],
      approximated: [],
      corners: 1,
      tJunctions: 1,
      skipped: 1,
      dropped: 0,
      windows: 0,
      doors: 0,
      doubleDoors: 0,
      exteriorFrom: "Lage",
      slabs: 0,
      free: 0,
      skippedElements: 0,
    },
  );
  const eg = project.storeys.find((s) => s.id === "eg")!;
  const [a, b, t] = eg.walls.filter((w) => w.id.startsWith("ifc1-"));
  assert.deepEqual(
    [a!.start, b!.start, t!.start],
    [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 2.5, y: 0 },
    ],
  );
  assert.equal(a!.height, 3);
  assert.equal(a!.baseOffset, -0.15);
  assert.equal(t!.thickness, 0.115);
  assert.equal(a!.layerId, project.defaultLayerIds.wall);
  assert.equal(eg.wallJoins.length, 1);
  assert.deepEqual(eg.wallTJunctions[0], {
    hostWallId: a!.id,
    incoming: { wallId: t!.id, endpoint: 0 },
  });
  const ug = project.storeys[0]!;
  assert.equal(ug.walls.length, 1);
  assert.equal(ug.walls[0]!.baseOffset, -0.15);
  // Saved and loaded unchanged.
  assert.deepEqual(loadProjectData(JSON.parse(serializeProject(project))), project);
});

test("ifc walls: the hand-written IFC through reader and wall reading", async () => {
  const api = new IfcAPI();
  await api.Init();
  const content = readIfc(api, new TextEncoder().encode(ifcFixture()));
  const kept = ifcWallInput(content, true);
  assert.equal(kept.input.walls.length, 1);
  // Not a wall, counted per element: the assembly (with its member) and the column.
  assert.deepEqual(kept.others, { IfcElementAssembly: 1, IfcColumn: 1 });
  const w = kept.input.walls[0]!;
  assert.ok(Math.abs(w.start.x - 500001) < 1e-3 && Math.abs(w.end.x - 500005) < 1e-3);
  assert.ok(Math.abs(w.thickness - 0.2) < 1e-6 && Math.abs(w.top - w.bottom - 2.5) < 1e-6);
  // Moved: the wall's lower left corner goes to the model's zero.
  const moved = ifcWallInput(content, false).input.walls[0]!;
  assert.ok(Math.abs(moved.start.x) < 1e-6 && Math.abs(moved.start.y) < 1e-6);
  const { project, report } = importIfcWalls(base(), ifcWallInput(content, false).input, "f");
  assert.equal(report.walls, 1);
  assert.equal(project.storeys.find((s) => s.id === "eg")!.walls.length, 1);
});

test("ifc walls: windows and doors sit in their walls, slabs on the storey of their top", () => {
  const input = {
    storeys: [{ name: "EG", elevation: 0 }],
    walls: [wall(0, 0, 5, 0), wall(0, 0, 0, 4)],
    openings: [
      // Window 1.2 m wide, frame bottom at 0.9 m (wall foot −0.15 m: sill 1.05 m).
      {
        kind: "window" as const,
        wall: 0,
        centre: { x: 2, y: 0.05 },
        bottom: 0.9,
        width: 1.2,
        height: 1.35,
      },
      // Door near the end of its wall: kept 2 cm clear of the end.
      {
        kind: "door" as const,
        wall: 1,
        centre: { x: 0, y: 3.9 },
        bottom: 0,
        width: 1.01,
        height: 2.135,
      },
      // A window whose wall was not taken.
      { kind: "window" as const, wall: 7, centre: { x: 0, y: 0 }, bottom: 1, width: 1, height: 1 },
    ],
    slabs: [
      {
        storey: 0,
        outline: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 4 },
          { x: 0, y: 4 },
        ],
        top: 0.02,
        bottom: -0.2,
        holes: 0,
      },
    ],
  };
  const { project, report } = importIfcWalls(base(), input, "k");
  assert.deepEqual(
    [report.windows, report.doors, report.slabs, report.skippedElements],
    [1, 1, 1, 1],
  );
  const eg = project.storeys.find((s) => s.id === "eg")!;
  const [win] = eg.windows.filter((w) => w.id.startsWith("k-"));
  assert.equal(win!.width, 1.2);
  assert.equal(win!.sillHeight, 1.05);
  assert.equal(win!.position, 0.4);
  assert.ok(win!.insert);
  const door = eg.doors!.find((d) => d.id.startsWith("k-"))!;
  // Wall 4 m (0 → 4 along y), door 1.01 m: its centre at most 4 − 0.505 − 0.02 m.
  assert.ok(Math.abs(door.position - (4 - 0.505 - 0.02) / 4) < 1e-6);
  assert.equal(door.zOffset, 0);
  const slab = eg.slabs!.find((d) => d.id.startsWith("k-"))!;
  assert.equal(slab.thickness, 0.22);
  assert.equal(slab.topOffset, 0.02);
  assert.equal(slab.points.length, 4);
});

test("ifc walls: our own export with a window element and a slab comes back as own elements", async () => {
  let p = addWindow(updateWall(createExampleProject(), "wall-1", { end: { x: 8, y: 0 } }), {
    id: "window-2",
    wallId: "wall-1",
    width: 1.2,
    height: 1.35,
    sillHeight: 0.9,
    position: 0.75,
    insert: WINDOW_INSERT_DEFAULTS,
  });
  p = addSlab(p, {
    id: "slab-1",
    points: [
      { x: 0, y: -3 },
      { x: 8, y: -3 },
      { x: 8, y: 0 },
      { x: 0, y: 0 },
    ],
    thickness: 0.2,
    topOffset: 0,
  });
  const api = new IfcAPI();
  await api.Init();
  const content = readIfc(
    api,
    new TextEncoder().encode(await exportIfc(p, new Date("2026-11-08T12:00:00Z"))),
  );
  const read = ifcWallInput(content, true);
  const { project, report } = importIfcWalls(base(), read.input, "x");
  assert.equal(report.walls, 1);
  assert.equal(report.slabs, 1);
  // Only the window with an element has geometry of its own; the bare opening has none.
  assert.equal(report.windows, 1);
  const eg = project.storeys.find((s) => s.id === "eg")!;
  const w = eg.windows.find((x) => x.id.startsWith("x-"))!;
  assert.ok(Math.abs(w.position - 0.75) < 0.01 && Math.abs(w.width - 1.2) < 0.01);
  const slab = eg.slabs!.find((x) => x.id.startsWith("x-"))!;
  assert.ok(Math.abs(slab.thickness - 0.2) < 1e-3 && Math.abs(slab.topOffset) < 1e-3);
});

test("ifc walls: door hinge and swing from the IFC leaf and the door's axes (N1)", () => {
  // Door axes as placed: local x along +x, opening toward +y.
  const axes = { x: { x: 1, y: 0 }, y: { x: 0, y: 1 } };
  // Wall along +x: hinges left of +y are on −x, that is toward the wall's start; leaf to the left.
  assert.deepEqual(doorLeaf({ swing: "left", axes }, 1, 0), { hinge: "start", opensTo: "left" });
  assert.deepEqual(doorLeaf({ swing: "right", axes }, 1, 0), { hinge: "end", opensTo: "left" });
  // The same door in a wall drawn the other way round.
  assert.deepEqual(doorLeaf({ swing: "left", axes }, -1, 0), { hinge: "end", opensTo: "right" });
  // Nothing stated, or two leaves: the default.
  assert.deepEqual(doorLeaf({ swing: null, axes }, 1, 0), { hinge: "start", opensTo: "left" });
  assert.deepEqual(doorLeaf({ swing: "double", axes }, 1, 0), { hinge: "start", opensTo: "left" });
});

test("ifc walls: outside walls from where they lie, or from IsExternal when the file says both (N2)", () => {
  const w = (id: string, x0: number, y0: number, x1: number, y1: number) => ({
    id,
    start: { x: x0, y: y0 },
    end: { x: x1, y: y1 },
    thickness: 0.24,
  });
  // A 6 × 4 m room cut in two by an inner wall.
  const room = [
    w("s", 0, 0, 6, 0),
    w("e", 6, 0, 6, 4),
    w("n", 6, 4, 0, 4),
    w("w", 0, 4, 0, 0),
    w("i", 3, 0, 3, 4),
  ];
  assert.deepEqual([...outerWalls(room)].sort(), ["e", "n", "s", "w"]);
  const input = (external?: [boolean, boolean]) => ({
    storeys: [{ name: "EG", elevation: 0 }],
    walls: [
      { ...wall(0, 0, 6, 0), ...(external ? { external: external[0] } : {}) },
      { ...wall(3, 0.12, 3, 4), ...(external ? { external: external[1] } : {}) },
    ],
  });
  const layers = (p: ReturnType<typeof base>) =>
    p.storeys
      .find((s) => s.id === "eg")!
      .walls.filter((x) => x.id.startsWith("x-"))
      .map((x) => p.layers.find((l) => l.id === x.layerId)!.name);
  // The file says both: taken as it is, even against the plan (the long wall as inner wall).
  const stated = importIfcWalls(base(), input([false, true]), "x");
  assert.equal(stated.report.exteriorFrom, "Datei");
  assert.deepEqual(layers(stated.project), ["Innenwand", "Außenwand"]);
  // Everything "external" (as Archicad may write): decided by where the walls lie.
  const placed = importIfcWalls(base(), input([true, true]), "x");
  assert.equal(placed.report.exteriorFrom, "Lage");
  assert.deepEqual(layers(placed.project), ["Außenwand", "Außenwand"]);
});
