import type { Vector3 } from "../../geometry/projections/orthographic.ts";
import type { DisplaySurfaces } from "./layer-display.ts";
import type { ProjectionState } from "./projection-state.ts";
import { nearestWallSurface } from "./wall-depth.ts";
import { prepareWorldDepth } from "./world-depth.ts";

/** Numerical NDC-depth tolerance, not a world-space snapping radius or X-ray policy. */
export const ANCHOR_DEPTH_TOLERANCE = 1e-7;
export type AnchorVisibility = "visible" | "occluded" | "outside" | "invalid";

/** Classify against the solid belonging to the displayed snapshot.
 * Does not acquire references or determine whether hidden targets may be offered. */
export function classifyAnchorVisibility(
  solid: Pick<DisplaySurfaces, "faces">,
  projection: ProjectionState | null,
  anchor: Vector3,
): AnchorVisibility {
  return classify(projection, anchor, (x, y) =>
    nearestWallSurface(solid, projection!.project, x, y),
  );
}

/** Bind the same visibility policy to one prepared geometry/camera snapshot. */
export function prepareAnchorVisibility(
  solid: Pick<DisplaySurfaces, "faces">,
  projection: ProjectionState,
) {
  // Camera-independent index, built once per face list (Phase 2, L4); only the depth is needed.
  const depthAt = prepareWorldDepth(solid, projection.project);
  const query = (x: number, y: number) => {
    const depth = depthAt(x, y);
    return depth === null ? null : { depth };
  };
  // One answer per anchor and camera: consecutive pointer moves ask for the same wall corners.
  const known = new Map<string, AnchorVisibility>();
  return (anchor: Vector3) => {
    const key = `${anchor[0]},${anchor[1]},${anchor[2]}`;
    let result = known.get(key);
    if (result === undefined) known.set(key, (result = classify(projection, anchor, query)));
    return result;
  };
}

/** As prepareAnchorVisibility, but the index is built on the first query only: snap contexts
 * are created per model/camera snapshot and most of them never classify a candidate. */
export function lazyAnchorVisibility(
  solid: Pick<DisplaySurfaces, "faces">,
  projection: ProjectionState,
) {
  let prepared: ReturnType<typeof prepareAnchorVisibility> | null = null;
  return (anchor: Vector3) => (prepared ??= prepareAnchorVisibility(solid, projection))(anchor);
}
function classify(
  projection: ProjectionState | null,
  anchor: Vector3,
  query: (x: number, y: number) => { depth: number } | null,
): AnchorVisibility {
  if (!projection || !anchor.every(Number.isFinite)) return "invalid";
  const point = projection.project(anchor);
  if (!point.every(Number.isFinite)) return "invalid";
  if (point.some((value) => Math.abs(value) > 1)) return "outside";
  const surface = query(point[0], point[1]);
  return surface && point[2] - surface.depth > ANCHOR_DEPTH_TOLERANCE ? "occluded" : "visible";
}
