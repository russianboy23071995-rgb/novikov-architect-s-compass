import { minOf } from "../../geometry/primitives/extent.ts";
import type {
  IfcWallInput,
  ImportedFree,
  ImportedOpening,
  ImportedSlab,
  ImportedWall,
} from "../../application/walls/ifc-walls.ts";
import { wallFromMesh } from "../../geometry/solids/mesh-wall.ts";
import { slabFromMesh } from "../../geometry/solids/mesh-slab.ts";
import { clusterMesh, SIMPLIFY_CELLS } from "../../geometry/solids/mesh-simplify.ts";
import type { IfcContent, IfcPart } from "./read.ts";

/** IFC classes taken as walls (docs/IFC_IMPORT.md, K1). */
const WALL_TYPES = new Set(["IfcWall", "IfcWallStandardCase"]);
/** IFC classes taken as slabs, also as the whole of their parts (K3). */
const SLAB_TYPES = new Set(["IfcSlab", "IfcRoof"]);
const OPENING_TYPES = new Set(["IfcWindow", "IfcDoor"]);

/** Within this distance of the drawing's zero (metres) the file's coordinates are kept by default. */
export const KEEP_COORDINATES_WITHIN = 1000;

type Element = {
  key: string;
  positions: number[];
  indices: number[];
  storey: number | null;
  type: string;
  name: string;
  parts: IfcPart[];
};

/** A free element with more triangles than this is named in the import window and, unless
 * chosen otherwise, taken simplified (docs/GROSSE_MODELLE.md, S5). */
export const HEAVY_TRIANGLES = 200_000;
/** Triangles a simplified heavy group keeps at most. */
export const SIMPLIFIED_TRIANGLES = 100_000;
export type HeavyChoice = "keep" | "simplify" | "omit";
/** What becomes a free element (K4): IFC classes, and elements that could not be converted;
 * per heavy group (by key) whether it is kept, simplified (default) or left out (S5). */
export type FreeChoice = {
  types: ReadonlySet<string> | "all";
  refused: boolean;
  heavy?: ReadonlyMap<string, HeavyChoice>;
};
export const ALL_FREE: FreeChoice = { types: "all", refused: true };
/**
 * Elements of one IFC class with one name (e.g. the 99 parts of a curtain wall "Fassade-019"),
 * named in the import window when they bring more triangles together than HEAVY_TRIANGLES, and
 * what the choice makes of them (S5).
 */
export type HeavyElement = {
  key: string;
  name: string;
  type: string;
  elements: number;
  triangles: number;
  choice: HeavyChoice;
  /** Triangles taken over and the grid cell of the simplification. */
  kept: number;
  cell: number;
};
const triangleCount = (e: Element) => e.parts.reduce((n, p) => n + p.indices.length / 3, 0);

/**
 * What of a read IFC becomes the project's own elements (K1–K3), in model coordinates:
 * straight walls, windows and doors in their walls, flat slabs. `keepCoordinates` keeps the
 * file's own plan coordinates; otherwise the lower left corner of all walls goes to the model's
 * zero. Heights always stay as in the file.
 */
export function ifcWallInput(
  content: IfcContent,
  keepCoordinates: boolean,
  free: FreeChoice = ALL_FREE,
) {
  const elements = new Map<string, Element>();
  const add = (key: string, part: IfcPart, type: string, name = part.name ?? "") => {
    const element = elements.get(key) ?? {
      key,
      positions: [],
      indices: [],
      storey: part.storey,
      type,
      name,
      parts: [],
    };
    element.parts.push(part);
    const base = element.positions.length / 3;
    for (let k = 0; k < part.positions.length; k += 3)
      element.positions.push(
        part.positions[k]! + content.origin.x,
        part.positions[k + 1]! + content.origin.y,
        part.positions[k + 2]! + content.origin.z,
      );
    for (const i of part.indices) element.indices.push(base + i);
    elements.set(key, element);
  };
  // Everything else, kept whole: the parts of a stair are one element (K4).
  const rest = new Map<string, Element>();
  for (const part of content.parts) {
    if (WALL_TYPES.has(part.type) || OPENING_TYPES.has(part.type) || SLAB_TYPES.has(part.type))
      add(part.guid, part, part.type);
    else if (part.whole && SLAB_TYPES.has(part.whole.type))
      add(part.whole.guid, part, part.whole.type, part.whole.name);
    else {
      const key = part.whole?.guid ?? part.guid;
      const element = rest.get(key) ?? {
        key,
        positions: [],
        indices: [],
        storey: part.storey,
        type: part.whole?.type ?? part.type,
        name: part.whole?.name ?? part.name ?? "",
        parts: [],
      };
      element.parts.push(part);
      rest.set(key, element);
    }
  }
  const others: Record<string, number> = {};
  for (const element of rest.values()) others[element.type] = (others[element.type] ?? 0) + 1;
  const refused: Record<string, number> = {};
  const refusedElements: Element[] = [];
  const refuse = (reason: string, element?: Element) => {
    refused[reason] = (refused[reason] ?? 0) + 1;
    if (element) refusedElements.push(element);
  };
  const walls: ImportedWall[] = [];
  const wallIndex = new Map<string, number>();
  const slabs: ImportedSlab[] = [];
  for (const [guid, element] of elements) {
    if (WALL_TYPES.has(element.type)) {
      const wall = wallFromMesh(element.positions);
      if ("reason" in wall)
        refuse(
          `Wand ${wall.reason.startsWith("Dicke") ? "Dicke außerhalb 2 cm–2 m" : wall.reason}`,
          element,
        );
      else {
        wallIndex.set(guid, walls.length);
        walls.push({
          ...wall,
          storey: element.storey,
          ...(content.external && guid in content.external
            ? { external: content.external[guid]! }
            : {}),
        });
      }
    } else if (SLAB_TYPES.has(element.type)) {
      const slab = slabFromMesh(element.positions, element.indices);
      if ("reason" in slab)
        refuse(`${element.type === "IfcRoof" ? "Dach" : "Decke"} ${slab.reason}`, element);
      else slabs.push({ ...slab, storey: element.storey });
    }
  }
  const openings: ImportedOpening[] = [];
  for (const o of content.openings ?? []) {
    const element = elements.get(o.guid);
    const wall = o.hostGuid === null ? undefined : wallIndex.get(o.hostGuid);
    if (!element || wall === undefined) {
      refuse(`${o.kind === "door" ? "Tür" : "Fenster"} ohne übernommene Wand`, element);
      continue;
    }
    let minX = Infinity,
      minY = Infinity,
      minZ = Infinity,
      maxX = -Infinity,
      maxY = -Infinity,
      maxZ = -Infinity;
    for (let k = 0; k < element.positions.length; k += 3) {
      minX = Math.min(minX, element.positions[k]!);
      maxX = Math.max(maxX, element.positions[k]!);
      minY = Math.min(minY, element.positions[k + 1]!);
      maxY = Math.max(maxY, element.positions[k + 1]!);
      minZ = Math.min(minZ, element.positions[k + 2]!);
      maxZ = Math.max(maxZ, element.positions[k + 2]!);
    }
    openings.push({
      kind: o.kind,
      wall,
      centre: { x: (minX + maxX) / 2, y: (minY + maxY) / 2 },
      bottom: minZ,
      width: o.width ?? Math.max(maxX - minX, maxY - minY),
      height: o.height ?? maxZ - minZ,
      ...(o.swing ? { swing: o.swing } : {}),
      ...(o.axes ? { axes: o.axes } : {}),
    });
  }
  let shift = { x: 0, y: 0 };
  if (!keepCoordinates && walls.length) {
    const xs = walls.flatMap((w) => [w.start.x, w.end.x]),
      ys = walls.flatMap((w) => [w.start.y, w.end.y]);
    shift = { x: -minOf(xs), y: -minOf(ys) };
  }
  const move = (p: { x: number; y: number }) => ({ x: p.x + shift.x, y: p.y + shift.y });
  // Free elements (K4): the chosen classes, and what could not be converted.
  const chosen = [
    ...[...rest.values()].filter((e) => free.types === "all" || free.types.has(e.type)),
    ...(free.refused ? refusedElements : []),
  ];
  // Heavy groups (S5): one class and name together; simplified unless chosen otherwise.
  const groups = new Map<string, Element[]>();
  for (const e of chosen) {
    const key = `${e.type}|${e.name}`;
    const list = groups.get(key) ?? [];
    list.push(e);
    groups.set(key, list);
  }
  type Part = {
    color: string;
    opacity: number;
    positions: ArrayLike<number>;
    indices: ArrayLike<number>;
  };
  const meshes = new Map<Element, Part[]>();
  const heavy: HeavyElement[] = [];
  for (const [key, list] of groups) {
    const triangles = list.reduce((n, e) => n + triangleCount(e), 0);
    if (triangles <= HEAVY_TRIANGLES) continue;
    const choice = free.heavy?.get(key) ?? "simplify";
    let cell = 0,
      kept = choice === "omit" ? 0 : triangles;
    if (choice === "simplify")
      for (const c of SIMPLIFY_CELLS) {
        // One cell for the whole group; a pass stops as soon as it keeps too many.
        let total = 0;
        const result = new Map<Element, Part[]>();
        for (const e of list) {
          const parts = e.parts.map((p) => ({
            color: p.color,
            opacity: p.opacity,
            ...clusterMesh(p.positions, p.indices, c),
          }));
          total += parts.reduce((n, p) => n + p.indices.length / 3, 0);
          result.set(e, parts);
          if (total > SIMPLIFIED_TRIANGLES && c !== SIMPLIFY_CELLS.at(-1)) break;
        }
        cell = c;
        kept = total;
        if (total <= SIMPLIFIED_TRIANGLES || c === SIMPLIFY_CELLS.at(-1)) {
          for (const [e, parts] of result) meshes.set(e, parts);
          break;
        }
      }
    if (choice === "omit") for (const e of list) meshes.set(e, []);
    const [type, ...name] = key.split("|");
    heavy.push({
      key,
      name: name.join("|"),
      type: type!,
      elements: list.length,
      triangles,
      choice,
      kept,
      cell,
    });
  }
  heavy.sort((a, b) => b.triangles - a.triangles);
  const freeElements: ImportedFree[] = [];
  let freeBytes = 0;
  for (const e of chosen) {
    const parts = (meshes.get(e) ?? e.parts).filter((p) => p.indices.length > 0);
    if (!parts.length) continue;
    freeElements.push({
      storey: e.storey,
      name: e.name,
      type: e.type,
      parts: parts.map((p) => {
        const positions = new Float32Array(p.positions.length);
        for (let k = 0; k < p.positions.length; k += 3) {
          positions[k] = p.positions[k]! + content.origin.x + shift.x;
          positions[k + 1] = p.positions[k + 1]! + content.origin.y + shift.y;
          positions[k + 2] = p.positions[k + 2]! + content.origin.z;
        }
        // Stored as base64 of 32-bit numbers in the project file.
        freeBytes += ((positions.length + p.indices.length) * 4 * 4) / 3;
        return {
          color: p.color,
          opacity: p.opacity,
          positions,
          indices: p.indices instanceof Uint32Array ? p.indices : Uint32Array.from(p.indices),
        };
      }),
    });
  }
  const input: IfcWallInput = {
    storeys: content.storeys,
    walls: walls.map((w) => ({ ...w, start: move(w.start), end: move(w.end) })),
    openings: openings.map((o) => ({ ...o, centre: move(o.centre) })),
    slabs: slabs.map((s) => ({ ...s, outline: s.outline.map(move) })),
    free: freeElements,
  };
  return { input, refused, others, shift, heavy, freeBytes };
}

/** Whether the file's coordinates lie near enough to keep them. */
export function nearZero(content: IfcContent): boolean {
  return Math.hypot(content.origin.x, content.origin.y) <= KEEP_COORDINATES_WITHIN;
}
