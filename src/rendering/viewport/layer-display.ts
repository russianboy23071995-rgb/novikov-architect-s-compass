import { storeyOf } from "../../domain/storeys/access.ts";
import type { ModelGeometry } from "../../domain/project/geometry-scope.ts";
import { isLayerVisible, type LayerVisibilityPolicy } from "../../application/layers/visibility.ts";
import type { Project } from "../../domain/project/schema.ts";
import type {
  createLayerVisibilityPolicy,
  LayerVisibilityContext,
} from "../../application/layers/visibility.ts";
import { buildSolid } from "./storey-solid.ts";
import type { Solid } from "./storey-solid.ts";

/** Display surfaces deliberately have no volume: quantities belong to the complete model. */
export type DisplaySurfaces = Pick<Solid, "min" | "max"> & {
  faces: {
    wallId: string;
    vertices: [number, number, number][];
    normal: [number, number, number];
    /** Ceiling slab face; absent on walls (docs/SLAB_ELEMENT.md, Teil B). */
    slab?: true;
    /** Roof face; absent on walls (docs/ROOF_ELEMENT.md, D2). */
    roof?: true;
    /** Column face; absent on walls (docs/STUETZEN.md). */
    column?: true;
    /** Stair face; absent on walls (docs/TREPPE.md). */
    stair?: true;
    /** Railing face; absent on walls (docs/GELAENDER.md). */
    railing?: true;
    /** Roof window face (docs/DACHFLAECHENFENSTER.md). */
    roofWindow?: true;
    /** Placed object face (docs/OBJEKTBIBLIOTHEK.md). */
    object?: true;
    terrain?: true;
    freeElement?: true;
    /** Own colour, red green blue 0–1 (docs/OBJEKTBIBLIOTHEK.md, M2). */
    color?: [number, number, number];
    /** Window or door element face (docs/FENSTER_TUEREN.md, FT2); glass marks the pane. */
    opening?: "window" | "door";
    glass?: true;
  }[];
};

/** Shared renderer filters also accept disposable edit-preview geometry.
 * Eligibility always stays bound to the committed project, never the preview. */
export function visiblePlanGeometry(project: ModelGeometry, allows: (id: string) => boolean) {
  const walls = storeyOf(project).walls.filter((w) => allows(w.id));
  const wallIds = new Set(walls.map((w) => w.id));
  return {
    walls,
    references: storeyOf(project).references.filter((r) => allows(r.id)),
    slabs: (storeyOf(project).slabs ?? []).filter((s) => allows(s.id)),
    slabOpenings: (storeyOf(project).slabOpenings ?? []).filter((o) => allows(o.id)),
    roofs: (storeyOf(project).roofs ?? []).filter((r) => allows(r.id)),
    rooms: (storeyOf(project).rooms ?? []).filter((r) => allows(r.id)),
    columns: (storeyOf(project).columns ?? []).filter((c) => allows(c.id)),
    stairs: (storeyOf(project).stairs ?? []).filter((s) => allows(s.id)),
    railings: (storeyOf(project).railings ?? []).filter((r) => allows(r.id)),
    roofWindows: (storeyOf(project).roofWindows ?? []).filter((w) => allows(w.id)),
    objects: (storeyOf(project).objects ?? []).filter((o) => allows(o.id)),
    terrains: (storeyOf(project).terrains ?? []).filter((t) => allows(t.id)),
    freeElements: (storeyOf(project).freeElements ?? []).filter((e) => allows(e.id)),
    dimensions: (storeyOf(project).dimensions ?? []).filter((d) => allows(d.id)),
    texts: (storeyOf(project).texts ?? []).filter((t) => allows(t.id)),
    hatches: storeyOf(project).hatches.filter((h) => allows(h.id)),
    windows: storeyOf(project).windows.filter((w) => allows(w.id)),
    lines: (storeyOf(project).lines ?? []).filter((l) => allows(l.id)),
    openings: storeyOf(project).windows.filter((w) => wallIds.has(w.wallId)),
    // Like window openings: present on visible host walls; the symbol itself follows allows().
    doors: (storeyOf(project).doors ?? []).filter((d) => wallIds.has(d.wallId)),
  };
}
export function visibleSurfaces(
  solid: DisplaySurfaces,
  allows: (id: string) => boolean,
): DisplaySurfaces {
  return { faces: solid.faces.filter((f) => allows(f.wallId)), min: solid.min, max: solid.max };
}

// Per solid and visibility policy, with the project the policy was asked for.
const visibleBySolid = new WeakMap<
  DisplaySurfaces,
  WeakMap<LayerVisibilityPolicy, { project: Project; surfaces: DisplaySurfaces }>
>();
/**
 * The surfaces on visible layers, remembered per solid and visibility (docs/GROSSE_MODELLE.md,
 * F4): the 3D view asks for them on every camera move, and filtering 400,000 faces of a large
 * imported model took 40 ms each time. With every layer shown the solid itself is the answer.
 * Same faces as visibleSurfaces with isLayerVisible.
 */
export function visibleSurfacesFor(
  solid: DisplaySurfaces,
  project: Project,
  visibility: LayerVisibilityPolicy | undefined,
): DisplaySurfaces {
  if (!visibility) return solid;
  if (
    !visibility.context.hiddenLayerIds.length &&
    visibility.isCurrent(project, visibility.context)
  )
    return solid;
  let byPolicy = visibleBySolid.get(solid);
  if (!byPolicy) visibleBySolid.set(solid, (byPolicy = new WeakMap()));
  const known = byPolicy.get(visibility);
  if (known?.project === project) return known.surfaces;
  const surfaces = visibleSurfaces(solid, (id) => isLayerVisible(project, visibility, id));
  byPolicy.set(visibility, { project, surfaces });
  return surfaces;
}

/** One disposable display snapshot for plan primitives, normal picking and solid occlusion.
 * No filtered Project is created. Callers must rebuild on model/context changes.
 * Bounds remain those of the full model so hiding a layer does not refit the camera.
 */
export function createLayerDisplay(
  project: Project,
  policy: ReturnType<typeof createLayerVisibilityPolicy>,
  context: LayerVisibilityContext,
) {
  if (!policy.isCurrent(project, context)) throw new Error("Stale display visibility context");
  const allows = (id: string) => policy.evaluate(project, context, id).eligible;
  const plan = visiblePlanGeometry(project, allows);
  const surfaces = visibleSurfaces(buildSolid(project), allows);
  return {
    plan,
    surfaces,
    /** Use for DOM/keyboard hits too; an old element event must not revive a hidden target. */
    canPick(current: Project, currentContext: LayerVisibilityContext, id: string) {
      return policy.evaluate(current, currentContext, id).eligible;
    },
  };
}

/** New draft walls are display-only and inherit their actual layer, not committed picking eligibility. */
export function drawingWallVisibility(
  base: Project,
  draft: Project,
  policy?: LayerVisibilityPolicy,
) {
  const existing = new Set(storeyOf(base).walls.map((w) => w.id));
  const newWalls = new Map(
    storeyOf(draft)
      .walls.filter((w) => !existing.has(w.id))
      .map((w) => [w.id, w]),
  );
  // New hosted openings (windows, doors) follow their host wall and their own layer.
  const hosted = (p: Project) => [...storeyOf(p).windows, ...(storeyOf(p).doors ?? [])];
  const existingWindows = new Set(hosted(base).map((w) => w.id));
  const newWindows = new Map(
    hosted(draft)
      .filter((w) => !existingWindows.has(w.id))
      .map((w) => [w.id, w]),
  );
  return (id: string) => {
    const opening = newWindows.get(id);
    if (opening)
      return (
        isLayerVisible(base, policy, opening.wallId) &&
        (!policy ||
          (policy.isCurrent(base, policy.context) &&
            !policy.context.hiddenLayerIds.includes(opening.layerId)))
      );
    const reference = storeyOf(draft).references.find(
      (r) => r.id === id && !storeyOf(base).references.some((b) => b.id === id),
    );
    if (reference)
      return (
        !policy ||
        (policy.isCurrent(base, policy.context) &&
          !policy.context.hiddenLayerIds.includes(reference.layerId))
      );
    const wall = newWalls.get(id);
    if (!wall) return isLayerVisible(base, policy, id);
    return (
      !policy ||
      (policy.isCurrent(base, policy.context) &&
        !policy.context.hiddenLayerIds.includes(wall.layerId))
    );
  };
}
