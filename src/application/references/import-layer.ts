import { storeyOf, replaceStorey } from "../../domain/storeys/access.ts";
import type { Project, Point } from "../../domain/project/schema.ts";
import { validateLike } from "../../domain/project/owned-snapshot.ts";
import type { ElementTarget } from "../selection/target.ts";
import { alignmentTurn } from "./calibration.ts";

/**
 * Calibrating and aligning an imported drawing (docs/PDF_VEKTORIMPORT.md, PV3): the lines,
 * texts and underlays on the layer of a PDF or DXF import, on the working storey, are scaled or
 * turned together about the first point. Other layers stay as they are.
 */

/** Layers made by the PDF and DXF import (`layer-pdf-…`, `layer-dxf-…`). */
export const isImportLayerId = (id: string) => /^layer-(pdf|dxf)-/.test(id);

/** The import layer of a selected line or text of the working storey, or null. */
export function importLayerOf(project: Project, target: ElementTarget | null | undefined) {
  if (!target) return null;
  const storey = storeyOf(project);
  const element =
    target.kind === "line"
      ? storey.lines?.find((l) => l.id === target.id)
      : target.kind === "text"
        ? storey.texts?.find((t) => t.id === target.id)
        : undefined;
  if (!element || !isImportLayerId(element.layerId)) return null;
  return project.layers.find((l) => l.id === element.layerId) ?? null;
}

/** Moves every point of the layer by `map`; texts and underlays turn by `turn` (radians). */
function mapLayer(
  base: Project,
  current: Project,
  layerId: string,
  map: (p: Point) => Point,
  factor: number,
  turn: number,
): Project {
  if (base !== current) throw new Error("Projekt geändert. Erneut beginnen.");
  if (!isImportLayerId(layerId) || !current.layers.some((l) => l.id === layerId))
    throw new Error("Nur eine importierte PDF- oder DXF-Ebene lässt sich so anpassen.");
  const storey = storeyOf(current);
  const degrees = (turn * 180) / Math.PI;
  const angle = (value: number) => {
    const a = Math.atan2(Math.sin(value), Math.cos(value));
    return Math.abs(a) < 1e-12 ? 0 : a;
  };
  return validateLike(current, {
    ...replaceStorey(current, {
      ...storey,
      lines: (storey.lines ?? []).map((line) =>
        line.layerId === layerId ? { ...line, points: line.points.map(map) } : line,
      ),
      texts: (storey.texts ?? []).map((text) =>
        text.layerId === layerId
          ? {
              ...text,
              position: map(text.position),
              size:
                text.size.unit === "model"
                  ? { ...text.size, value: text.size.value * factor }
                  : text.size,
              rotation: turn
                ? ((((text.rotation + degrees) % 360) + 540) % 360) - 180
                : text.rotation,
            }
          : text,
      ),
      references: storey.references.map((r) =>
        r.layerId === layerId
          ? {
              ...r,
              origin: map(r.origin),
              metresPerPixel: r.metresPerPixel * factor,
              rotation: angle(r.rotation + turn),
            }
          : r,
      ),
    }),
  });
}

/**
 * Import kalibrieren: the distance first→second becomes `metres`; the first point stays.
 * A plan printed at an unknown or wrong scale comes to its true size this way.
 */
export function previewLayerCalibration(
  base: Project,
  current: Project,
  request: { layerId: string; first: Point; second: Point; metres: number },
): Project {
  const { first, second, metres } = request;
  const measured = Math.hypot(second.x - first.x, second.y - first.y);
  if (measured <= 1e-9) throw new Error("Zweiten Messpunkt mit Abstand wählen.");
  if (!(metres > 0) || !Number.isFinite(metres)) throw new Error("Positive Länge eingeben.");
  const factor = metres / measured;
  return mapLayer(
    base,
    current,
    request.layerId,
    (p) => ({ x: first.x + (p.x - first.x) * factor, y: first.y + (p.y - first.y) * factor }),
    factor,
    0,
  );
}

/** Import an Linie ausrichten: the line first→second lies on the nearest axis afterwards. */
export function previewLayerAlignment(
  base: Project,
  current: Project,
  request: { layerId: string; first: Point; second: Point },
): Project {
  const { first, second } = request;
  if (Math.hypot(second.x - first.x, second.y - first.y) <= 1e-9)
    throw new Error("Zweiten Punkt mit Abstand wählen.");
  const turn = alignmentTurn(first, second);
  const c = Math.cos(turn),
    s = Math.sin(turn);
  return mapLayer(
    base,
    current,
    request.layerId,
    (p) => {
      const dx = p.x - first.x,
        dy = p.y - first.y;
      return { x: first.x + c * dx - s * dy, y: first.y + s * dx + c * dy };
    },
    1,
    turn,
  );
}
