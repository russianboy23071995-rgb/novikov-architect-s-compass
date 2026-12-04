import { storeyOf, replaceStorey } from "../../domain/storeys/access.ts";
import { validateLike } from "../../domain/project/owned-snapshot.ts";
import { isStandardLayerId } from "../../domain/layers/model.ts";
import { MAX_LINE_POINTS, type DrawingLine, type Project } from "../../domain/project/schema.ts";
import type { PlanText } from "../../domain/elements/text/model.ts";

/**
 * A DXF drawing read for import (docs/DXF_IMPORT.md): paths and texts in drawing units, as the
 * reader in src/interop/dxf/ returns them.
 */
export type DxfPath = {
  layer: string;
  points: { x: number; y: number }[];
  closed: boolean;
  color: string;
  /** Pen width in millimetres. */
  penWidth: number;
  dashed: boolean;
};
export type DxfText = {
  layer: string;
  position: { x: number; y: number };
  /** Letter height in drawing units. */
  height: number;
  rotation: number;
  content: string;
  align: "left" | "center" | "right";
  anchor: "top" | "middle" | "bottom";
  color: string;
};
export type DxfContent = {
  paths: DxfPath[];
  texts: DxfText[];
  /** Metres per drawing unit from $INSUNITS; null when the file does not say. */
  unitMetres: number | null;
  layers: string[];
  /** Entities left out, by type: hatches, solids, images and the like. */
  skipped: Record<string, number>;
};

/**
 * Most lines and texts one import may add; a larger drawing is refused, not cut. The plan draws
 * lines in shared paths: measured per zoom step 12 ms with 20 000 lines, 35 ms with 100 000; an
 * edit of the model about 0.2 s with 20 000 and 0.55 s with 100 000 (docs/DXF_IMPORT.md, D2).
 * Above 20 000 the tool warns.
 */
export const DXF_MAX_LINES = 100_000;
export const DXF_WARN_LINES = 20_000;
export const DXF_MAX_TEXTS = 5_000;

/** Extent of the content in drawing units. */
export function dxfBounds(content: DxfContent) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const add = (p: { x: number; y: number }) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  };
  content.paths.forEach((path) => path.points.forEach(add));
  content.texts.forEach((t) => add(t.position));
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
}

/** Lines one path becomes: long ones split at the point limit of a line. */
function pathPieces(points: { x: number; y: number }[]) {
  const pieces: { x: number; y: number }[][] = [];
  for (let start = 0; start < points.length - 1; start += MAX_LINE_POINTS - 1)
    pieces.push(points.slice(start, start + MAX_LINE_POINTS));
  return pieces;
}

/** Number of lines the content becomes, for the limit and the preview. */
export function dxfLineCount(content: DxfContent): number {
  return content.paths.reduce(
    (n, p) => n + Math.ceil((p.points.length - 1) / (MAX_LINE_POINTS - 1)),
    0,
  );
}

export type DxfPlacement = {
  /** Metres per drawing unit, after the user's choice where the file does not say. */
  unitMetres: number;
  /** Model point the drawing's own point (offset.from) lands on. */
  from: { x: number; y: number };
  to: { x: number; y: number };
};

/**
 * Adds a DXF drawing to the working storey: one new layer, its lines and texts (docs/DXF_IMPORT.md,
 * D1). `ids` names the layer and gives each element an id. Model y points up as in DXF.
 */
export function importDxfContent(
  project: Project,
  content: DxfContent,
  placement: DxfPlacement,
  ids: { layerId: string; layerName: string; prefix: string },
): Project {
  const lineCount = dxfLineCount(content);
  if (!lineCount && !content.texts.length)
    throw new Error("Die Zeichnung enthält nichts Übernehmbares.");
  if (lineCount > DXF_MAX_LINES)
    throw new Error(`Zu viele Linien: ${lineCount} (höchstens ${DXF_MAX_LINES}).`);
  if (content.texts.length > DXF_MAX_TEXTS)
    throw new Error(`Zu viele Texte: ${content.texts.length} (höchstens ${DXF_MAX_TEXTS}).`);
  if (!(placement.unitMetres > 0) || !Number.isFinite(placement.unitMetres))
    throw new Error("Einheit der DXF wählen.");
  if (isStandardLayerId(ids.layerId) || project.layers.some((l) => l.id === ids.layerId))
    throw new Error("Ebenen-ID ist vergeben.");
  const m = placement.unitMetres;
  const map = (p: { x: number; y: number }) => ({
    x: placement.to.x + (p.x - placement.from.x) * m,
    y: placement.to.y + (p.y - placement.from.y) * m,
  });
  let n = 0;
  const lines: DrawingLine[] = [];
  for (const path of content.paths) {
    const points = path.closed ? [...path.points, path.points[0]!] : path.points;
    for (const piece of pathPieces(points))
      lines.push({
        id: `${ids.prefix}-l${n++}`,
        kind: piece.length === 2 ? "line" : "polyline",
        points: piece.map(map),
        color: path.color,
        penWidth: Math.min(2, Math.max(0.05, path.penWidth)),
        style: path.dashed ? "dashed" : "solid",
        layerId: ids.layerId,
      });
  }
  const texts: PlanText[] = content.texts.map((t, i) => ({
    id: `${ids.prefix}-t${i}`,
    layerId: ids.layerId,
    position: map(t.position),
    content: t.content.slice(0, 5000),
    font: "sans",
    size: { unit: "model", value: t.height * m },
    align: t.align,
    anchor: t.anchor,
    rotation: t.rotation,
    color: t.color,
  }));
  const name = uniqueLayerName(project, ids.layerName);
  const storey = storeyOf(project);
  return validateLike(project, {
    ...replaceStorey(
      {
        ...project,
        layers: [...project.layers, { id: ids.layerId, name }],
        // Like any new layer: hidden in the drawing documents, so a layout shows it only
        // when switched on there (as underlays, docs/BILDUNTERLAGE.md, B6).
        ...(project.drawingDocuments
          ? {
              drawingDocuments: project.drawingDocuments.map((d) => ({
                ...d,
                hiddenLayerIds: [...d.hiddenLayerIds, ids.layerId],
              })),
            }
          : {}),
      },
      {
        ...storey,
        lines: [...(storey.lines ?? []), ...lines],
        texts: [...(storey.texts ?? []), ...texts],
      },
    ),
  });
}

/** "DXF: Grundriss.dxf", with " (2)" and so on when the name is taken. */
export function uniqueLayerName(project: Project, name: string) {
  const taken = new Set(project.layers.map((l) => l.name.normalize("NFC").toLowerCase()));
  const base = name.trim().slice(0, 100) || "DXF";
  let candidate = base;
  for (let i = 2; taken.has(candidate.normalize("NFC").toLowerCase()); i++)
    candidate = `${base} (${i})`;
  return candidate;
}
