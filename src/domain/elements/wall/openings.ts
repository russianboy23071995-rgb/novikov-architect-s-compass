import type { BimWindow, Wall } from "../../project/schema.ts";
import { doorOpening, type Door } from "../door/model.ts";

/** What wall solids and joint rules read from any opening hosted in a wall.
 * sillHeight is the underside above the host wall's base.
 */
export type WallOpening = Pick<BimWindow, "id" | "wallId" | "width" | "height" | "position"> & {
  sillHeight: number;
};

type OpeningStorey = {
  walls: readonly Wall[];
  windows: readonly BimWindow[];
  doors?: readonly Door[] | undefined;
};

/** Windows and doors of one storey as wall openings, for every shared wall rule.
 * Without doors the windows array itself is returned, so existing derivations stay identical.
 */
function deriveStoreyOpenings(storey: OpeningStorey): readonly WallOpening[] {
  const doors = storey.doors ?? [];
  if (!doors.length) return storey.windows;
  const walls = new Map(storey.walls.map((w) => [w.id, w]));
  return [
    ...storey.windows,
    ...doors.map((door) => {
      const wall = walls.get(door.wallId);
      if (!wall) throw new Error(`Tür ${door.id}: unbekannte Wand ${door.wallId}.`);
      return doorOpening(door, wall);
    }),
  ];
}

// Phase 2, L1 (docs/performance/PHASE2_LEISTUNG.md): one list per storey snapshot instead of one
// per wall. Keyed by the storey object and checked against its wall, window and door arrays, so a
// changed storey is never answered from an older list.
type OpeningEntry = {
  walls: OpeningStorey["walls"];
  windows: OpeningStorey["windows"];
  doors: OpeningStorey["doors"];
  all: readonly WallOpening[];
  byWall?: ReadonlyMap<string, readonly WallOpening[]>;
};
const openingMemo = new WeakMap<object, OpeningEntry>();
function openingEntry(storey: OpeningStorey): OpeningEntry {
  const known = openingMemo.get(storey);
  if (
    known &&
    known.walls === storey.walls &&
    known.windows === storey.windows &&
    known.doors === storey.doors
  )
    return known;
  const entry: OpeningEntry = {
    walls: storey.walls,
    windows: storey.windows,
    doors: storey.doors,
    all: deriveStoreyOpenings(storey),
  };
  openingMemo.set(storey, entry);
  return entry;
}

/** Windows and doors of one storey as wall openings, for every shared wall rule.
 * Without doors the windows array itself is returned, so existing derivations stay identical.
 * Callers only read the list.
 */
export function storeyOpenings(storey: OpeningStorey): readonly WallOpening[] {
  return openingEntry(storey).all;
}

const noOpenings: readonly WallOpening[] = Object.freeze([]);
/** The openings of one wall in storey order: the same entries as filtering storeyOpenings. */
export function wallOpenings(storey: OpeningStorey, wallId: string): readonly WallOpening[] {
  const entry = openingEntry(storey);
  if (!entry.byWall) {
    const byWall = new Map<string, WallOpening[]>();
    for (const opening of entry.all) {
      const group = byWall.get(opening.wallId);
      if (group) group.push(opening);
      else byWall.set(opening.wallId, [opening]);
    }
    entry.byWall = byWall;
  }
  return entry.byWall.get(wallId) ?? noOpenings;
}

/** Doors are named as doors in shared opening errors; windows keep their existing wording. */
export function openingNoun(storey: OpeningStorey, openingId: string): "Fenster" | "Tür" {
  return storey.doors?.some((d) => d.id === openingId) ? "Tür" : "Fenster";
}
