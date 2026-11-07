import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../../application/projects/create.ts";
import { ifcMeshOf, importIfcReference } from "../../application/references/ifc-import.ts";
import type { IfcReference } from "../../domain/elements/ifc-reference/model.ts";
import { SOLID_VERTEX_FLOATS } from "./solid-buffer.ts";
import { createSolidRenderer } from "./solid-renderer.ts";
import {
  recordingCanvas,
  resourceFixture,
  resourceProjection,
} from "../../../benchmarks/solid-resource-fixture.ts";
import { ifcReferenceBounds, ifcReferenceVertices } from "./ifc-reference-solid.ts";
import { ifcReferenceCut } from "./ifc-reference-plan.ts";

// docs/IFC_REFERENZ.md, I2: a reference in 3D and in the plan.
/** A wall 4 × 0.2 × 2.5 m as twelve triangles, red, its own opacity 0.8. */
function reference(): IfcReference {
  // prettier-ignore
  const positions = new Float32Array([
    0, 0, 0, 4, 0, 0, 4, 0.2, 0, 0, 0.2, 0,
    0, 0, 2.5, 4, 0, 2.5, 4, 0.2, 2.5, 0, 0.2, 2.5,
  ]);
  // prettier-ignore
  const indices = new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
    1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7,
  ]);
  const read = {
    schema: "IFC4",
    storeys: [],
    origin: { x: 0, y: 0, z: 0 },
    parts: [
      {
        guid: "w",
        type: "IfcWall",
        storey: null,
        color: "#ff0000",
        opacity: 0.8,
        positions,
        indices,
      },
    ],
  };
  const p = importIfcReference(
    createProject("p", "s"),
    {
      id: "ifc-1",
      name: "a.ifc",
      schema: "IFC4",
      origin: read.origin,
      placement: { x: 10, y: 20, z: 0 },
      storeys: [],
      mesh: ifcMeshOf(read),
    },
    { layerId: "layer-ifc", layerName: "IFC: a.ifc" },
  );
  return p.ifcReferences![0]!;
}

test("ifc reference in 3D: vertices at their placement, lit, see-through", () => {
  const r = reference();
  const data = ifcReferenceVertices([r], () => true, [10, 20, 0])!;
  assert.equal(data.length, 36 * SOLID_VERTEX_FLOATS);
  // First triangle: the floor face (0,0,0) (4,0.2,0) (4,0,0), placed at (10,20) and relative to
  // the drawing origin (10,20,0).
  assert.deepEqual([...data.subarray(0, 3)], [0, 0, 0]);
  // Opacity: the part's 0.8 times the reference's 0.5.
  assert.ok(Math.abs(data[7]! - 0.4) < 1e-6);
  // A downward face gets the base light 0.5 of red tinted half violet.
  const tinted = [0.5 + 0.5 * (0x7c / 255), 0.5 * (0x3a / 255), 0.5 * (0xed / 255)];
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(data[3 + i]! - 0.5 * tinted[i]!) < 1e-6);
  // The same reference and origin give the same array, nothing is built again.
  assert.equal(
    ifcReferenceVertices([r], () => true, [10, 20, 0]),
    data,
  );
  assert.equal(
    ifcReferenceVertices([r], () => false, [10, 20, 0]),
    null,
  );
  assert.deepEqual(
    ifcReferenceBounds([r], () => true),
    {
      min: [10, 20, 0],
      max: [14, 20.200000002980232, 2.5],
    },
  );
});

test("ifc reference in the plan: the cut is the wall outline at the cut height", () => {
  const r = reference();
  const d = ifcReferenceCut(r, 1);
  assert.equal((d.match(/M/g) ?? []).length, 1);
  for (const corner of ["10 -20", "14 -20", "14 -20.2", "10 -20.2"])
    assert.ok(d.includes(corner), d);
  assert.equal(ifcReferenceCut(r, 1), d);
  assert.equal(ifcReferenceCut(r, 3), "");
});

test("ifc reference in 3D: one more buffer, uploaded once, freed with the renderer", () => {
  const { canvas, stats } = recordingCanvas(),
    renderer = createSolidRenderer(canvas),
    solid = resourceFixture(10),
    projection = resourceProjection();
  renderer.draw(solid, projection, new Set(), [], []);
  const full = stats.fullBytes;
  assert.equal(stats.buffers, 2);
  const data = ifcReferenceVertices([reference()], () => true, projection.frame.center)!;
  renderer.draw(solid, projection, new Set(), [], [], data);
  renderer.draw(solid, projection, new Set(), [], [], data);
  assert.equal(stats.buffers, 3);
  assert.equal(stats.fullBytes, full + data.byteLength);
  renderer.draw(solid, projection, new Set(), [], [], null);
  assert.equal(stats.fullBytes, full + data.byteLength);
  renderer.dispose();
  assert.equal(stats.deletedBuffers, 3);
});
