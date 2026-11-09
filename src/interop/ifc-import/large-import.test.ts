import test from "node:test";
import assert from "node:assert/strict";
import { createStandardProject } from "../../application/projects/create.ts";
import {
  ifcStoreyHeights,
  importIfcWalls,
  mapIfcStoreys,
  storeysAboveGroundEmpty,
} from "../../application/walls/ifc-walls.ts";
import { addWall } from "../../application/walls/actions.ts";
import { selectWorkingStorey } from "../../application/storeys/working-storey.ts";
import { HEAVY_TRIANGLES, SIMPLIFIED_TRIANGLES, ifcWallInput } from "./walls.ts";
import type { IfcContent, IfcPart } from "./read.ts";

// docs/GROSSE_MODELLE.md, S5: storey heights of the file, heavy groups simplified or left out.
const storeys = [
  { name: "EG", elevation: 0 },
  { name: "OG", elevation: 3.25 },
  { name: "2", elevation: 6.5 },
  { name: "Dach", elevation: 9.75 },
];

test("large import: the file's storey heights keep every storey apart", () => {
  const project = createStandardProject("p", "eg", "og");
  // Without: the standard 3 m storeys put OG, 2 and Dach onto the 1st upper storey.
  assert.deepEqual(mapIfcStoreys(project, storeys, (i) => `n${i}`).approximated, [
    "OG",
    "2",
    "Dach",
  ]);
  assert.ok(storeysAboveGroundEmpty(project));
  const adopted = ifcStoreyHeights(project, storeys)!;
  assert.deepEqual(
    adopted.storeys.map((s) => s.height),
    [3.25, 3.25],
  );
  const mapped = mapIfcStoreys(adopted, storeys, (i) => `n${i}`);
  assert.deepEqual(mapped.approximated, []);
  assert.deepEqual(mapped.added, ["2", "Dach"]);
  // Nothing to change: same heights already.
  assert.equal(ifcStoreyHeights(adopted, storeys), null);
  // No IFC storey on the ground storey's level: nothing offered.
  assert.equal(ifcStoreyHeights(project, [{ name: "X", elevation: 1.7 }]), null);
  // An element above the ground storey: not offered by default any more.
  const used = addWall(selectWorkingStorey(project, project, "og"), {
    id: "w-og",
    start: { x: 0, y: 0 },
    end: { x: 3, y: 0 },
    thickness: 0.2,
    height: 2.5,
  });
  assert.ok(!storeysAboveGroundEmpty(used));
});

/** A part of n × n quads of 1 cm in the x-z plane at y. */
function grid(guid: string, name: string, y: number, n: number): IfcPart {
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) positions.push(i * 0.01, y, j * 0.01);
  const at = (i: number, j: number) => i * (n + 1) + j;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      indices.push(
        at(i, j),
        at(i + 1, j),
        at(i + 1, j + 1),
        at(i, j),
        at(i + 1, j + 1),
        at(i, j + 1),
      );
  return {
    guid,
    type: "IfcCurtainWall",
    storey: 0,
    color: "#88aacc",
    opacity: 1,
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
    name,
    whole: null,
  };
}

test("large import: a heavy group of one class and name is simplified, kept or left out", () => {
  // Three parts named alike, 2 × 72,200 triangles each: heavy only together.
  const parts = [
    grid("a", "Fassade", 0, 190),
    grid("b", "Fassade", 2, 190),
    grid("c", "Fassade", 4, 190),
  ];
  const small = grid("d", "Vordach", 6, 20);
  const content = {
    schema: "IFC4",
    unitMetres: 1,
    storeys: [{ name: "EG", elevation: 0 }],
    parts: [...parts, small],
    origin: { x: 0, y: 0, z: 0 },
    triangles: 0,
    types: {},
    openings: [],
  } as unknown as IfcContent;
  const each = parts[0]!.indices.length / 3;
  assert.ok(each < HEAVY_TRIANGLES && 3 * each > HEAVY_TRIANGLES);
  const simplified = ifcWallInput(content, true);
  assert.equal(simplified.heavy.length, 1);
  const group = simplified.heavy[0]!;
  assert.equal(group.key, "IfcCurtainWall|Fassade");
  assert.equal(group.elements, 3);
  assert.equal(group.choice, "simplify");
  assert.ok(group.kept <= SIMPLIFIED_TRIANGLES && group.kept > 0, `${group.kept}`);
  assert.equal(simplified.input.free!.length, 4);
  const kept = ifcWallInput(content, true, {
    types: "all",
    refused: true,
    heavy: new Map([[group.key, "keep" as const]]),
  });
  assert.equal(kept.heavy[0]!.kept, 3 * each);
  assert.ok(kept.freeBytes > 2 * simplified.freeBytes);
  const omitted = ifcWallInput(content, true, {
    types: "all",
    refused: true,
    heavy: new Map([[group.key, "omit" as const]]),
  });
  assert.deepEqual(
    omitted.input.free!.map((f) => f.name),
    ["Vordach"],
  );
  // The simplified group goes into a project like any free element.
  const { report } = importIfcWalls(
    createStandardProject("p", "eg", "og"),
    simplified.input,
    "big",
  );
  assert.equal(report.free, 4);
});

/** A cube of `size` m at (x, y, z) as one part named `name`. */
function cube(guid: string, name: string, x: number, y: number, z: number, size = 0.3): IfcPart {
  const s = size;
  // prettier-ignore
  const positions = new Float32Array([
    x, y, z, x + s, y, z, x + s, y + s, z, x, y + s, z,
    x, y, z + s, x + s, y, z + s, x + s, y + s, z + s, x, y + s, z + s,
  ]);
  // prettier-ignore
  const indices = new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  return {
    guid,
    type: "IfcBuildingElementProxy",
    storey: 0,
    color: "#cccccc",
    opacity: 1,
    positions,
    indices,
    name,
    whole: null,
  };
}

test("large import: many alike small parts of one storey are bundled into one free element (K1–K3)", async () => {
  const { SMALL_PART_GROUP } = await import("./walls.ts");
  const tiles = Array.from({ length: 250 }, (_, i) =>
    cube(`t${i}`, `Object_${i + 1}`, (i % 25) * 0.31, Math.floor(i / 25) * 0.31, 2.6),
  );
  const few = Array.from({ length: 20 }, (_, i) => cube(`l${i}`, `Leuchte-${i}`, i, 5, 2.7));
  const big = cube("k", "Küche-1", 0, 8, 0, 2);
  const content = {
    schema: "IFC4",
    unitMetres: 1,
    storeys: [{ name: "EG", elevation: 0 }],
    parts: [...tiles, ...few, big],
    origin: { x: 0, y: 0, z: 0 },
    triangles: 0,
    types: {},
    openings: [],
  } as unknown as IfcContent;
  assert.ok(tiles.length >= SMALL_PART_GROUP && few.length < SMALL_PART_GROUP);
  const read = ifcWallInput(content, true);
  assert.equal(read.small.length, 1);
  const group = read.small[0]!;
  assert.equal(group.name, "Object");
  assert.equal(group.parts, 250);
  assert.equal(group.choice, "bundle");
  assert.equal(group.elements, 1);
  assert.ok(Math.abs(group.partSize - 0.3) < 1e-6);
  assert.ok(Math.abs(group.bottom - 2.6) < 1e-6 && Math.abs(group.top - 2.9) < 1e-6);
  // 1 bundle + 20 lights + 1 kitchen; the bundle keeps every triangle.
  assert.equal(read.input.free!.length, 22);
  const bundle = read.input.free!.find((f) => f.name === "Object (250 Teile)")!;
  assert.equal(
    bundle.parts.reduce((n, p) => n + p.indices.length / 3, 0),
    250 * 12,
  );
  const single = ifcWallInput(content, true, {
    types: "all",
    refused: true,
    bundle: new Map([[group.key, "single" as const]]),
  });
  assert.equal(single.input.free!.length, 271);
  assert.equal(single.small[0]!.choice, "single");
  // Into a project like any free element: one element in the storey.
  const { project } = importIfcWalls(createStandardProject("p", "eg", "og"), read.input, "b");
  assert.equal(project.storeys.find((s) => s.id === "eg")!.freeElements!.length, 22);
});
