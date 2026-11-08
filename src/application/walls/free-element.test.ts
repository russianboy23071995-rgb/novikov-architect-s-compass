import test from "node:test";
import assert from "node:assert/strict";
import { createStandardProject } from "../projects/create.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { validatedProjectByteLength } from "../../interop/project-file/size.ts";
import { exportIfc } from "../../lib/bim/ifc.ts";
import {
  prepareTranslation,
  rotationTransform,
} from "../../domain/project/prepared-translation.ts";
import { previewDeleteSelection } from "../elements/delete.ts";
import { planSelectionShapes } from "../../rendering/viewport/selection-shapes.ts";
import { buildBuildingSolid } from "../../rendering/viewport/building-solid.ts";
import { derivePlanScene } from "../../rendering/viewport/plan-scene.ts";
import { freeElementOutline } from "../../domain/elements/free-element/model.ts";
import { importIfcWalls, type ImportedFree } from "./ifc-walls.ts";

// docs/FREIES_BAUTEIL.md (L22 K4): a free element from an IFC import behaves like an own one.
/** A box 2 × 1 m, 2 m high, from (4, 2) at foot −0.15 m, as twelve triangles in one red part. */
function box(): ImportedFree {
  const [x0, y0, z0, x1, y1, z1] = [4, 2, -0.15, 6, 3, 1.85];
  // prettier-ignore
  const positions = new Float32Array([
    x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
    x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
  ]);
  // prettier-ignore
  const indices = new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  return {
    storey: 0,
    name: "Treppe-003",
    type: "IfcStair",
    parts: [{ color: "#cc0000", opacity: 1, positions, indices }],
  };
}
const imported = () =>
  importIfcWalls(
    createStandardProject("p", "eg", "og"),
    { storeys: [{ name: "EG", elevation: 0 }], walls: [], free: [box()] },
    "f",
  );

test("free element: placed around its centre, on its own layer, saved and loaded", () => {
  const { project, report } = imported();
  assert.equal(report.free, 1);
  const element = storeyOf(project).freeElements![0]!;
  assert.deepEqual(element.position, { x: 5, y: 2.5 });
  assert.equal(element.baseOffset, -0.15);
  assert.equal(element.rotation, 0);
  assert.equal(element.name, "Treppe-003");
  assert.equal(element.ifcType, "IfcStair");
  assert.equal(project.layers.find((l) => l.id === element.layerId)!.name, "Freie Bauteile");
  const outline = freeElementOutline(element);
  assert.deepEqual(
    [Math.min(...outline.map((p) => p.x)), Math.max(...outline.map((p) => p.x))],
    [4, 6],
  );
  const text = serializeProject(project);
  assert.equal(validatedProjectByteLength(project), new TextEncoder().encode(text).byteLength);
  assert.deepEqual(loadProjectData(JSON.parse(text)), project);
});

test("free element: selected by its outline, moved and turned, deleted", () => {
  const { project } = imported();
  const element = storeyOf(project).freeElements![0]!;
  const shape = planSelectionShapes(project).find((s) => s.target.kind === "freeElement")!;
  assert.equal(shape.target.id, element.id);
  const moved = prepareTranslation(project, [element.id]).materialize(project, { x: 1, y: -0.5 });
  const after = storeyOf(moved).freeElements![0]!;
  assert.deepEqual(after.position, { x: 6, y: 2 });
  // The mesh is shared, not copied.
  assert.equal(after.mesh, element.mesh);
  const turned = prepareTranslation(project, [element.id]).materializeTransform(
    project,
    rotationTransform(element.position, 90),
  );
  const t = storeyOf(turned).freeElements![0]!;
  assert.equal(t.rotation, 90);
  const xs = freeElementOutline(t).map((p) => p.x);
  // Turned by 90°: 1 m across in x now.
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 1) < 1e-6);
  const { result } = previewDeleteSelection(
    project,
    [{ kind: "freeElement", id: element.id }],
    undefined,
  );
  assert.equal(storeyOf(result).freeElements?.length ?? 0, 0);
});

test("free element: body in 3D, cut in the plan, exported as a proxy", async () => {
  const { project } = imported();
  const element = storeyOf(project).freeElements![0]!;
  const faces = buildBuildingSolid(project).faces.filter((f) => f.wallId === element.id);
  assert.equal(faces.length, 12);
  assert.ok(faces.every((f) => f.color && Math.abs(f.color[0] - 0.8) < 1e-6));
  const zs = faces.flatMap((f) => f.vertices.map((v) => v[2]));
  assert.ok(Math.abs(Math.min(...zs) + 0.15) < 1e-6 && Math.abs(Math.max(...zs) - 1.85) < 1e-6);
  const scene = derivePlanScene(project, () => true, project.hatchPatterns, undefined as never);
  const view = scene.freeElementViews.get(element.id)!;
  // Cut 1 m above the floor: the box's rectangle.
  assert.equal((view.cut.match(/M/g) ?? []).length, 1);
  const ifc = await exportIfc(project, new Date("2026-11-08T12:00:00Z"));
  const proxy = ifc.split("\n").find((l) => l.includes("IFCBUILDINGELEMENTPROXY("))!;
  assert.match(proxy, /'Treppe-003','IfcStair'/);
  assert.ok(ifc.includes("IFCTRIANGULATEDFACESET("));
});

test("free element: tiny facets beyond the cut are left out of a section view (S3)", async () => {
  const { sectionDrawing } = await import("../../rendering/viewport/section-drawing.ts");
  // A grid of 0.5 × 0.5 cm facets standing behind the box, facing the viewer at y = 5.
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i < 40; i++) {
    const x = 4 + i * 0.005,
      base = positions.length / 3;
    positions.push(x, 5, 0, x + 0.005, 5, 0, x + 0.005, 5, 0.005, x, 5, 0.005);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const facets: ImportedFree = {
    storey: 0,
    name: "Griff",
    type: "IfcBuildingElementProxy",
    parts: [
      {
        color: "#888888",
        opacity: 1,
        positions: new Float32Array(positions),
        indices: new Uint32Array(indices),
      },
    ],
  };
  const { project } = importIfcWalls(
    createStandardProject("p", "eg", "og"),
    { storeys: [{ name: "EG", elevation: 0 }], walls: [], free: [box(), facets] },
    "f",
  );
  const [boxId, facetsId] = storeyOf(project).freeElements!.map((e) => e.id);
  const drawing = sectionDrawing(project, {
    id: "s",
    name: "Schnitt A-A",
    mark: "A",
    start: { x: 3, y: 0 },
    end: { x: 7, y: 0 },
    look: "left",
  });
  assert.ok(drawing.views.some((v) => v.id === boxId));
  assert.ok(!drawing.views.some((v) => v.id === facetsId));
});
