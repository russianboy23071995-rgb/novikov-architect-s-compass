import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../projects/create.ts";
import { changeDrawingDocument } from "../views/documents.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { validatedProjectByteLength } from "../../interop/project-file/size.ts";
import { PROJECT_SCHEMA_VERSION } from "../../domain/project/format.ts";
import { ifcMeshArrays } from "../../domain/elements/ifc-reference/model.ts";
import {
  ifcMeshBounds,
  ifcMeshOf,
  importIfcReference,
  removeIfcReference,
  updateIfcReference,
  type IfcRead,
} from "./ifc-import.ts";

// docs/IFC_REFERENZ.md, I2: an IFC reference in the model, saved and loaded.
/** A box 4 × 0.2 × 2.5 m as twelve triangles. */
function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const positions = new Float32Array([
    x0,
    y0,
    z0,
    x1,
    y0,
    z0,
    x1,
    y1,
    z0,
    x0,
    y1,
    z0,
    x0,
    y0,
    z1,
    x1,
    y0,
    z1,
    x1,
    y1,
    z1,
    x0,
    y1,
    z1,
  ]);
  // prettier-ignore
  const indices = new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  return { positions, indices };
}
const read = (): IfcRead => ({
  schema: "IFC4",
  storeys: [{ name: "EG", elevation: 0 }],
  origin: { x: 500000, y: 5600000, z: 0 },
  parts: [
    {
      guid: "w",
      type: "IfcWall",
      storey: 0,
      color: "#ff0000",
      opacity: 1,
      ...box(0, 0, 0, 4, 0.2, 2.5),
    },
    {
      guid: "s",
      type: "IfcSlab",
      storey: 0,
      color: "#cccccc",
      opacity: 1,
      ...box(0, 0, -0.2, 4, 4, 0),
    },
  ],
});
const ids = { layerId: "layer-ifc-1", layerName: "IFC: haus.ifc" };
const add = (p = createProject("p", "s"), types?: Set<string>) =>
  importIfcReference(
    p,
    {
      id: "ifc-1",
      name: "haus.ifc",
      schema: "IFC4",
      origin: read().origin,
      placement: { x: 10, y: 20, z: 0 },
      storeys: read().storeys,
      mesh: ifcMeshOf(read(), types),
    },
    ids,
  );

test("ifc reference: one mesh of the chosen parts, its bounds", () => {
  const all = ifcMeshOf(read());
  assert.equal(all.parts.length, 2);
  assert.deepEqual(
    all.parts.map((p) => [p.type, p.start, p.count]),
    [
      ["IfcWall", 0, 36],
      ["IfcSlab", 36, 36],
    ],
  );
  // Indices of the second part point at its own vertices.
  assert.equal(Math.min(...ifcMeshArrays(all).indices.subarray(36)), 8);
  assert.deepEqual(ifcMeshBounds(all), {
    min: { x: 0, y: 0, z: -0.20000000298023224 },
    max: { x: 4, y: 4, z: 2.5 },
  });
  const walls = ifcMeshOf(read(), new Set(["IfcWall"]));
  assert.equal(ifcMeshArrays(walls).indices.length, 36);
  assert.throws(() => ifcMeshOf(read(), new Set(["IfcDoor"])), /Keine Bauteile/);
});

test("ifc reference: new layer, hidden in documents, saved and loaded", () => {
  let p = createProject("p", "s");
  p = changeDrawingDocument(p, p, {
    kind: "create",
    id: "doc",
    modelViewId: "view",
    name: "Grundriss",
    denominator: 100,
  });
  const next = add(p);
  assert.deepEqual(next.layers.at(-1), { id: "layer-ifc-1", name: "IFC: haus.ifc" });
  assert.ok(next.drawingDocuments![0]!.hiddenLayerIds.includes("layer-ifc-1"));
  const reference = next.ifcReferences![0]!;
  assert.equal(reference.opacity, 0.5);
  assert.equal(reference.kind, "ifc-reference");
  const text = serializeProject(next);
  assert.equal(validatedProjectByteLength(next), new TextEncoder().encode(text).byteLength);
  const loaded = loadProjectData(JSON.parse(text));
  assert.equal(loaded.schemaVersion, PROJECT_SCHEMA_VERSION);
  assert.deepEqual(loaded, next);
  assert.deepEqual(ifcMeshArrays(loaded.ifcReferences![0]!.mesh), ifcMeshArrays(reference.mesh));
  // A second import of the same file gets its own layer name.
  const twice = importIfcReference(
    next,
    { ...reference, id: "ifc-2" },
    { ...ids, layerId: "layer-ifc-2" },
  );
  assert.equal(twice.layers.at(-1)!.name, "IFC: haus.ifc (2)");
  assert.throws(() => add(next), /vergeben/);
});

test("ifc reference: opacity, placement, removal and refusals", () => {
  const p = add();
  assert.equal(updateIfcReference(p, "ifc-1", { opacity: 0 }).ifcReferences![0]!.opacity, 0.05);
  const moved = updateIfcReference(p, "ifc-1", { placement: { x: 1, y: 2, z: 3 } });
  assert.deepEqual(moved.ifcReferences![0]!.placement, { x: 1, y: 2, z: 3 });
  // The mesh is shared, not copied, by an edit.
  assert.equal(moved.ifcReferences![0]!.mesh, p.ifcReferences![0]!.mesh);
  const removed = removeIfcReference(p, "ifc-1");
  assert.equal(removed.ifcReferences, undefined);
  assert.ok(removed.layers.some((l) => l.id === "layer-ifc-1"));
  assert.throws(() => removeIfcReference(removed, "ifc-1"), /Unbekannte/);
  // A stored index beyond the points is refused on loading.
  const stored = JSON.parse(serializeProject(p));
  const mesh = stored.ifcReferences[0].mesh;
  const indices = new Uint32Array(Uint8Array.from(Buffer.from(mesh.indices, "base64")).buffer);
  indices[0] = 999;
  mesh.indices = Buffer.from(indices.buffer).toString("base64");
  assert.throws(() => loadProjectData(stored), /fehlenden Punkt/);
  // A schema 68 file loads; it has no references.
  const old = { ...JSON.parse(serializeProject(createProject("p", "s"))), schemaVersion: 68 };
  assert.equal(loadProjectData(old).schemaVersion, PROJECT_SCHEMA_VERSION);
});
