import test from "node:test";
import assert from "node:assert/strict";
import { importDxfContent, type DxfContent } from "./dxf-import.ts";
import {
  importLayerOf,
  isImportLayerId,
  previewLayerAlignment,
  previewLayerCalibration,
} from "./import-layer.ts";
import { createStandardProject } from "../projects/create.ts";
import { createDrawing } from "../drawing/actions.ts";
import { defaultLineAppearance } from "../../lib/bim/lines.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import type { Project } from "../../domain/project/schema.ts";

// docs/PDF_VEKTORIMPORT.md, PV3: an imported drawing is scaled or turned as a whole.
const content: DxfContent = {
  paths: [
    {
      layer: "Linien",
      points: [
        { x: 0, y: 0 },
        { x: 8, y: 0 },
        { x: 8, y: 4 },
        { x: 0, y: 4 },
      ],
      closed: true,
      color: "#000000",
      penWidth: 0.25,
      dashed: false,
    },
  ],
  texts: [
    {
      layer: "Texte",
      position: { x: 1, y: 1 },
      height: 0.5,
      rotation: 0,
      content: "Wohnen",
      align: "left",
      anchor: "bottom",
      color: "#000000",
    },
  ],
  unitMetres: 1,
  layers: ["Linien", "Texte"],
  skipped: {},
};

function imported(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  // A line of the user's own on another layer, which must stay.
  p = createDrawing(p, p, "own", {
    kind: "line",
    lineKind: "line",
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    appearance: defaultLineAppearance,
  });
  return importDxfContent(
    p,
    content,
    { unitMetres: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 } },
    { layerId: "layer-pdf-1", layerName: "PDF: plan.pdf S. 1", prefix: "pdf-1" },
  );
}
const lineOn = (p: Project, layerId: string) =>
  storeyOf(p).lines!.find((l) => l.layerId === layerId)!;

test("the import layer of a selected line or text; other elements have none", () => {
  const p = imported();
  assert.ok(isImportLayerId("layer-pdf-1") && isImportLayerId("layer-dxf-x"));
  assert.ok(!isImportLayerId("layer:drawing"));
  assert.equal(importLayerOf(p, { kind: "line", id: "pdf-1-l0" })?.name, "PDF: plan.pdf S. 1");
  assert.equal(importLayerOf(p, { kind: "text", id: "pdf-1-t0" })?.id, "layer-pdf-1");
  assert.equal(importLayerOf(p, { kind: "line", id: "own" }), null);
  assert.equal(importLayerOf(p, null), null);
});

test("Import kalibrieren: the measured 7,96 m become 8 m; the first point stays", () => {
  const p = imported();
  // Measured from the first corner to a point that the plan shows as 7,96 m away.
  const next = previewLayerCalibration(p, p, {
    layerId: "layer-pdf-1",
    first: { x: 0, y: 0 },
    second: { x: 7.96, y: 0 },
    metres: 8,
  });
  const factor = 8 / 7.96;
  const points = lineOn(next, "layer-pdf-1").points;
  assert.deepEqual(points[0], { x: 0, y: 0 });
  assert.ok(Math.abs(points[1]!.x - 8 * factor) < 1e-12);
  assert.ok(Math.abs(points[2]!.y - 4 * factor) < 1e-12);
  const text = storeyOf(next).texts!.find((t) => t.layerId === "layer-pdf-1")!;
  assert.ok(Math.abs(text.position.x - factor) < 1e-12);
  assert.deepEqual(text.size, { unit: "model", value: 0.5 * factor });
  // The user's own line is not touched.
  assert.deepEqual(lineOn(next, lineOn(p, "layer:drawing").layerId).points, [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ]);
  assert.throws(
    () =>
      previewLayerCalibration(p, p, {
        layerId: "layer-pdf-1",
        first: { x: 0, y: 0 },
        second: { x: 0, y: 0 },
        metres: 8,
      }),
    /Abstand/,
  );
  assert.throws(
    () =>
      previewLayerCalibration(p, p, {
        layerId: "layer:drawing",
        first: { x: 0, y: 0 },
        second: { x: 1, y: 0 },
        metres: 2,
      }),
    /importierte/,
  );
});

test("Import an Linie ausrichten: a wall drawn at 3° lies on the axis afterwards", () => {
  const p = imported();
  const a = (3 * Math.PI) / 180;
  const next = previewLayerAlignment(p, p, {
    layerId: "layer-pdf-1",
    first: { x: 0, y: 0 },
    second: { x: Math.cos(a), y: Math.sin(a) },
  });
  const points = lineOn(next, "layer-pdf-1").points;
  // Turned by −3° about the first point: (8, 0) goes below the axis.
  assert.deepEqual(points[0], { x: 0, y: 0 });
  assert.ok(Math.abs(points[1]!.x - 8 * Math.cos(-a)) < 1e-12);
  assert.ok(Math.abs(points[1]!.y - 8 * Math.sin(-a)) < 1e-12);
  const text = storeyOf(next).texts!.find((t) => t.layerId === "layer-pdf-1")!;
  assert.ok(Math.abs(text.rotation + 3) < 1e-9);
});
