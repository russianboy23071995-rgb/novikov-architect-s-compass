/**
 * Tool dock (docs/OBERFLAECHE_MILCHGLAS.md, M4): the tool rail can be dragged by its grip. Near
 * the left edge of the stage it docks there upright (the former rail, it pushes the drawing
 * aside); anywhere else it floats as a horizontal bar over the drawing. The place is a per-machine
 * preference, not part of the project.
 */
export type DockOrientation = "vertical" | "horizontal";
export type ToolDock = { orientation: DockOrientation; x: number; y: number };

/** Dropping with the dock's left edge closer than this to the stage edge docks it upright. */
export const DOCK_LEFT_ZONE = 96;
/** Distance of the floating bar from the stage edges. */
export const DOCK_MARGIN = 8;
export const DEFAULT_TOOL_DOCK: ToolDock = { orientation: "vertical", x: 0, y: 0 };

type Size = { width: number; height: number };

/** Orientation for a dock whose left edge is at `x` (stage pixels). */
export function dockOrientationAt(x: number): DockOrientation {
  return x < DOCK_LEFT_ZONE ? "vertical" : "horizontal";
}

/**
 * Where the dock lands for a drag to `point` (its top-left, stage pixels): upright at the left
 * edge inside the zone, else a horizontal bar kept fully inside the stage.
 */
export function placeToolDock(point: { x: number; y: number }, stage: Size, bar: Size): ToolDock {
  if (dockOrientationAt(point.x) === "vertical") return { orientation: "vertical", x: 0, y: 0 };
  return {
    orientation: "horizontal",
    ...clampToStage(point, stage, bar),
  };
}

/** A horizontal bar stays inside the stage; the stage may have shrunk since it was stored. */
export function clampToStage(point: { x: number; y: number }, stage: Size, bar: Size) {
  const maxX = Math.max(DOCK_LEFT_ZONE, stage.width - bar.width - DOCK_MARGIN);
  const maxY = Math.max(DOCK_MARGIN, stage.height - bar.height - DOCK_MARGIN);
  return {
    x: Math.round(Math.min(maxX, Math.max(DOCK_LEFT_ZONE, point.x))),
    y: Math.round(Math.min(maxY, Math.max(DOCK_MARGIN, point.y))),
  };
}

/** Keyboard on the grip: arrows move the dock by 24 px (96 with Shift), like a drag. */
export function nudgeToolDock(
  dock: ToolDock,
  key: string,
  shift: boolean,
  stage: Size,
  bar: Size,
): ToolDock | null {
  const step = shift ? 96 : 24;
  const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
  const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
  if (!dx && !dy) return null;
  // Upright, the dock leaves the edge only to the right, at the start of the free zone.
  const from =
    dock.orientation === "vertical"
      ? { x: dx > 0 ? DOCK_LEFT_ZONE : 0, y: DOCK_MARGIN * 2 }
      : { x: dock.x + dx, y: dock.y + dy };
  if (dock.orientation === "vertical" && dx <= 0) return null;
  return placeToolDock(from, stage, bar);
}

/** Stored value back to a dock; anything unknown is the upright default. */
export function parseToolDock(raw: unknown): ToolDock {
  if (!raw || typeof raw !== "object") return DEFAULT_TOOL_DOCK;
  const value = raw as Partial<ToolDock>;
  if (value.orientation !== "horizontal") return DEFAULT_TOOL_DOCK;
  const finite = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : null);
  const x = finite(value.x),
    y = finite(value.y);
  if (x === null || y === null) return DEFAULT_TOOL_DOCK;
  return { orientation: "horizontal", x: Math.max(DOCK_LEFT_ZONE, x), y: Math.max(0, y) };
}
