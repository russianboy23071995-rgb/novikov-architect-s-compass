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
import { importIfcWalls, mapIfcStoreys, type ImportedWall } from "./ifc-walls.ts";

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
  // Not a wall, counted per element: the member and the column.
  assert.deepEqual(kept.others, { IfcMember: 1, IfcColumn: 1 });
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
