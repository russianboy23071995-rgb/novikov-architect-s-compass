import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../projects/create.ts";
import { changeDrawingDocument } from "../views/documents.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { loadProjectData } from "../../interop/project-file/load.ts";
import { MAX_LINE_POINTS } from "../../domain/project/schema.ts";
import {
  DXF_MAX_LINES,
  dxfBounds,
  dxfLineCount,
  importDxfContent,
  type DxfContent,
} from "./dxf-import.ts";

// docs/DXF_IMPORT.md, D1: a DXF drawing becomes lines and texts on one new layer.
const content = (): DxfContent => ({
  paths: [
    {
      layer: "Wände",
      points: [
        { x: 1000, y: 2000 },
        { x: 6000, y: 2000 },
      ],
      closed: false,
      color: "#ff0000",
      penWidth: 0.5,
      dashed: false,
    },
    {
      layer: "Achsen",
      points: [
        { x: 1000, y: 2000 },
        { x: 1000, y: 5000 },
        { x: 3000, y: 5000 },
      ],
      closed: true,
      color: "#0000ff",
      penWidth: 5,
      dashed: true,
    },
  ],
  texts: [
    {
      layer: "Text",
      position: { x: 3000, y: 3000 },
      height: 250,
      rotation: 90,
      content: "Wohnen",
      align: "center",
      anchor: "middle",
      color: "#000000",
    },
  ],
  unitMetres: 0.001,
  layers: ["Wände", "Achsen", "Text"],
  skipped: {},
});
const ids = { layerId: "layer-dxf-1", layerName: "DXF: plan.dxf", prefix: "dxf-1" };
const place = { unitMetres: 0.001, from: { x: 1000, y: 2000 }, to: { x: 10, y: 20 } };

test("dxf import: one new layer, lines and texts in metres at the chosen point", () => {
  const p = createProject("p", "s");
  const next = importDxfContent(p, content(), place, ids);
  assert.deepEqual(next.layers.at(-1), { id: "layer-dxf-1", name: "DXF: plan.dxf" });
  const lines = storeyOf(next).lines!.filter((l) => l.layerId === "layer-dxf-1");
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0]!.points, [
    { x: 10, y: 20 },
    { x: 15, y: 20 },
  ]);
  assert.equal(lines[0]!.kind, "line");
  // Closed: the first point again at the end; pen width within 0.05–2 mm; dashed kept.
  assert.equal(lines[1]!.points.length, 4);
  assert.deepEqual(lines[1]!.points.at(-1), { x: 10, y: 20 });
  assert.equal(lines[1]!.penWidth, 2);
  assert.equal(lines[1]!.style, "dashed");
  const text = storeyOf(next).texts!.find((t) => t.layerId === "layer-dxf-1")!;
  assert.deepEqual(text.position, { x: 12, y: 21 });
  assert.deepEqual(text.size, { unit: "model", value: 0.25 });
  assert.equal(text.rotation, 90);
  assert.deepEqual(loadProjectData(JSON.parse(serializeProject(next))), next);
});

test("dxf import: hidden in drawing documents, a free layer name, limits", () => {
  let p = createProject("p", "s");
  p = changeDrawingDocument(p, p, {
    kind: "create",
    id: "doc",
    modelViewId: "view",
    name: "Grundriss",
    denominator: 100,
  });
  const once = importDxfContent(p, content(), place, ids);
  assert.ok(once.drawingDocuments![0]!.hiddenLayerIds.includes("layer-dxf-1"));
  const twice = importDxfContent(once, content(), place, {
    ...ids,
    layerId: "layer-dxf-2",
    prefix: "dxf-2",
  });
  assert.equal(twice.layers.at(-1)!.name, "DXF: plan.dxf (2)");
  assert.throws(() => importDxfContent(once, content(), place, ids), /vergeben/);
  assert.throws(() => importDxfContent(p, content(), { ...place, unitMetres: 0 }, ids), /Einheit/);
  assert.throws(
    () => importDxfContent(p, { ...content(), paths: [], texts: [] }, place, ids),
    /nichts/,
  );
  const many = {
    ...content(),
    paths: Array.from({ length: DXF_MAX_LINES + 1 }, () => content().paths[0]!),
  };
  assert.throws(() => importDxfContent(p, many, place, ids), /Zu viele Linien/);
});

test("dxf import: a long path splits at the point limit; bounds", () => {
  const long = {
    ...content(),
    paths: [
      {
        ...content().paths[0]!,
        points: Array.from({ length: MAX_LINE_POINTS + 5 }, (_, i) => ({ x: i, y: 0 })),
      },
    ],
  };
  assert.equal(dxfLineCount(long), 2);
  const next = importDxfContent(createProject("p", "s"), long, place, ids);
  const lines = storeyOf(next).lines!.filter((l) => l.layerId === "layer-dxf-1");
  assert.equal(lines.length, 2);
  // The pieces meet: the second starts where the first ends.
  assert.deepEqual(lines[1]!.points[0], lines[0]!.points.at(-1));
  assert.deepEqual(dxfBounds(content()), { minX: 1000, minY: 2000, maxX: 6000, maxY: 5000 });
});
