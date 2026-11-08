import type { IfcWallInput, ImportedWall } from "../../application/walls/ifc-walls.ts";
import { wallFromMesh } from "../../geometry/solids/mesh-wall.ts";
import type { IfcContent } from "./read.ts";

/** IFC classes taken as walls (docs/IFC_IMPORT.md, K1). */
const WALL_TYPES = new Set(["IfcWall", "IfcWallStandardCase"]);

/** Within this distance of the drawing's zero (metres) the file's coordinates are kept by default. */
export const KEEP_COORDINATES_WITHIN = 1000;

/**
 * The walls of a read IFC as straight walls in model coordinates (K1): the parts of one wall
 * together, its rectangle from the triangles. `keepCoordinates` keeps the file's own plan
 * coordinates; otherwise the lower left corner of all walls goes to the model's zero. Heights
 * always stay as in the file.
 */
export function ifcWallInput(content: IfcContent, keepCoordinates: boolean) {
  const byElement = new Map<string, { positions: number[]; storey: number | null }>();
  const others: Record<string, number> = {};
  const counted = new Set<string>();
  for (const part of content.parts) {
    if (!WALL_TYPES.has(part.type)) {
      if (!counted.has(part.guid)) {
        counted.add(part.guid);
        others[part.type] = (others[part.type] ?? 0) + 1;
      }
      continue;
    }
    const element = byElement.get(part.guid) ?? { positions: [], storey: part.storey };
    for (let k = 0; k < part.positions.length; k += 3)
      element.positions.push(
        part.positions[k]! + content.origin.x,
        part.positions[k + 1]! + content.origin.y,
        part.positions[k + 2]! + content.origin.z,
      );
    byElement.set(part.guid, element);
  }
  const walls: ImportedWall[] = [];
  const refused: Record<string, number> = {};
  for (const element of byElement.values()) {
    const wall = wallFromMesh(element.positions);
    if ("reason" in wall) {
      const reason = wall.reason.startsWith("Dicke") ? "Dicke außerhalb 2 cm–2 m" : wall.reason;
      refused[reason] = (refused[reason] ?? 0) + 1;
    } else walls.push({ ...wall, storey: element.storey });
  }
  let shift = { x: 0, y: 0 };
  if (!keepCoordinates && walls.length) {
    const xs = walls.flatMap((w) => [w.start.x, w.end.x]),
      ys = walls.flatMap((w) => [w.start.y, w.end.y]);
    shift = { x: -Math.min(...xs), y: -Math.min(...ys) };
  }
  const moved = walls.map((w) => ({
    ...w,
    start: { x: w.start.x + shift.x, y: w.start.y + shift.y },
    end: { x: w.end.x + shift.x, y: w.end.y + shift.y },
  }));
  const input: IfcWallInput = { storeys: content.storeys, walls: moved };
  return { input, refused, others, shift };
}

/** Whether the file's coordinates lie near enough to keep them. */
export function nearZero(content: IfcContent): boolean {
  return Math.hypot(content.origin.x, content.origin.y) <= KEEP_COORDINATES_WITHIN;
}
