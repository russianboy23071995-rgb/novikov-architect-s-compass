import { maxOf, minOf } from "../../geometry/primitives/extent.ts";
import { isOwnedProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
import { sameProjectModel } from "../../domain/project/model-equality.ts";
import { workingStoreyElevation } from "../../domain/storeys/elevation.ts";
import { validateProject, type Project } from "../../domain/project/schema.ts";
import { buildPreviewSolid, type Solid, type Vec3 } from "./storey-solid.ts";
import { createDerivedCache } from "../../domain/project/derived-cache.ts";
import { storeyOf } from "../../domain/storeys/access.ts";

// Moved from lib/bim/geometry.ts (25.10.2026); the per-storey extrusion followed to storey-solid.ts (27.10.2026).
type BuildingEntry = { project: Project; result: Solid; parts: readonly Solid[] };
const buildings = createDerivedCache<Project, BuildingEntry>();
// Only one weak recent candidate: no project-ID registry or retained scene history.
let recentBuilding: WeakRef<BuildingEntry> | null = null;
function freezeBuilding(result: Solid): Solid {
  for (const face of result.faces) {
    // Faces of a reused storey part are frozen already.
    if (Object.isFrozen(face)) continue;
    for (const point of face.vertices) Object.freeze(point);
    Object.freeze(face.vertices);
    Object.freeze(face.normal);
    Object.freeze(face);
  }
  Object.freeze(result.faces);
  Object.freeze(result.min);
  Object.freeze(result.max);
  return Object.freeze(result);
}
// The building part of one storey, reused while the storey object of an owned snapshot (deeply
// frozen), its elevation and the asset list stay the same: an edit rebuilds only the storeys it
// changed (docs/performance/EDIT_CYCLE.md, Teil B). The latest few versions per storey ID are
// kept, so undo and redo find their part again (docs/performance/UNDO_STOREY_REUSE.md); older
// history steps rebuild theirs. Bounded per storey and in total.
const STOREY_PART_LIMIT = 64;
const VERSIONS_PER_STOREY = 4;
// Faces of a reused part keep their identity; the picking index reuses its sub-tree per part
// (docs/performance/PICKING_PER_STOREY.md). Weak: parts and faces leave with their scenes.
const partOfFace = new WeakMap<object, Solid>();
/** The storey part a building face belongs to, if it comes from an owned (reusable) part. */
export function buildingFacePart(face: object): object | undefined {
  return partOfFace.get(face);
}
const storeyParts = new Map<
  string,
  { storey: object; elevation: number; assets: object; solid: Solid }[]
>();
function storeyPart(project: Project, storey: Project["storeys"][number], owned: boolean): Solid {
  const elevation = workingStoreyElevation({ ...project, workingStoreyId: storey.id });
  const versions = owned ? (storeyParts.get(storey.id) ?? []) : [];
  const known = versions.find(
    (v) => v.storey === storey && v.elevation === elevation && v.assets === project.assets,
  );
  if (known) return known.solid;
  const solid = buildPreviewSolid({ storey, assets: project.assets }, elevation);
  if (!owned) return solid;
  for (const face of solid.faces) {
    for (const point of face.vertices) Object.freeze(point);
    Object.freeze(face.vertices);
    Object.freeze(face.normal);
    Object.freeze(face);
    partOfFace.set(face, solid);
  }
  if (storeyParts.size >= STOREY_PART_LIMIT) storeyParts.clear();
  storeyParts.set(
    storey.id,
    [{ storey, elevation, assets: project.assets, solid }, ...versions].slice(
      0,
      VERSIONS_PER_STOREY,
    ),
  );
  return solid;
}

/** The working storey solid; for owned snapshots the same part as in the building scene, so
 * tools deriving from it do not extrude the storey a second time (docs/performance/RECOVERY_STATUS.md).
 */
export function workingStoreySolid(input: Project): Solid {
  const owned = isOwnedProjectSnapshot(input);
  const project = owned ? input : validateProject(input);
  return storeyPart(project, storeyOf(project), owned);
}

/** One derived building scene. Storeys remain authoritative; working selection is not a filter. */
export function buildBuildingSolid(input: Project): Solid {
  return buildingEntry(input).result;
}

/**
 * The storey parts of the building, in the order of its faces. Parts of an owned snapshot keep
 * their identity while their storey is unchanged, so derived views can remember work per part
 * (section drawings, docs/performance/SECTION_PARTS.md).
 */
export function buildingParts(input: Project): readonly Solid[] {
  return buildingEntry(input).parts;
}

function buildingEntry(input: Project): BuildingEntry {
  const cached = buildings.get(input);
  const immutable = isOwnedProjectSnapshot(input);
  if (cached && immutable) return cached;
  // Mutable public inputs always pass full validation, including same-identity calls.
  const project = immutable ? input : validateProject(input);
  if (cached && sameProjectModel(project, cached.project)) return cached;
  const recent = recentBuilding?.deref();
  // Only factory-owned snapshots may reuse their prior validation.
  // Conservative model equality includes geometry, storey heights, datum and joins.
  if (recent && sameProjectModel(project, recent.project)) {
    buildings.set(input, recent);
    return recent;
  }
  const parts = project.storeys
    // Storeys with solid elements: walls, slabs, roofs, columns, stairs, railings or objects.
    .filter(
      (s) =>
        s.walls.length > 0 ||
        (s.slabs?.length ?? 0) > 0 ||
        (s.roofs?.length ?? 0) > 0 ||
        (s.columns?.length ?? 0) > 0 ||
        (s.stairs?.length ?? 0) > 0 ||
        (s.railings?.length ?? 0) > 0 ||
        (s.objects?.length ?? 0) > 0 ||
        (s.terrains?.length ?? 0) > 0 ||
        (s.freeElements?.length ?? 0) > 0,
    )
    .map((s) => storeyPart(project, s, immutable));
  const result: Solid = {
    faces: parts.flatMap((p) => p.faces),
    volume: parts.reduce((sum, p) => sum + p.volume, 0),
    min: parts.length
      ? ([0, 1, 2].map((i) => minOf(parts.map((p) => p.min[i]!))) as Vec3)
      : [-1, -1, -1],
    max: parts.length
      ? ([0, 1, 2].map((i) => maxOf(parts.map((p) => p.max[i]!))) as Vec3)
      : [1, 1, 1],
  };
  const entry = { project, result: freezeBuilding(result), parts: Object.freeze(parts) };
  buildings.set(input, entry);
  recentBuilding = new WeakRef(entry);
  return entry;
}
