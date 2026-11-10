// Desktop shell (docs/DESKTOP.md): remembers window size and position between starts. A stored
// position on a monitor that is gone falls back to a centred default window.

export type Rect = { x: number; y: number; width: number; height: number };
export type WindowState = Rect & { maximized: boolean };

export const MIN_WIDTH = 1024;
export const MIN_HEIGHT = 640;
const DEFAULT_WIDTH = 1440;
const DEFAULT_HEIGHT = 900;

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function parseWindowState(text: string | null): WindowState | null {
  if (!text) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const { x, y, width, height, maximized } = v;
  if (!finite(x) || !finite(y) || !finite(width) || !finite(height)) return null;
  if (width < MIN_WIDTH || height < MIN_HEIGHT) return null;
  return { x, y, width, height, maximized: maximized === true };
}

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/**
 * The stored window if at least a quarter of it lies on a current work area, otherwise a default
 * window centred on the primary work area (fitted when the screen is smaller).
 */
export function initialWindow(stored: WindowState | null, workAreas: readonly Rect[]): WindowState {
  const primary = workAreas[0] ?? { x: 0, y: 0, width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT };
  if (stored) {
    const visible = workAreas.reduce((sum, area) => sum + overlap(stored, area), 0);
    if (visible >= (stored.width * stored.height) / 4) return stored;
  }
  const width = Math.min(DEFAULT_WIDTH, primary.width),
    height = Math.min(DEFAULT_HEIGHT, primary.height);
  return {
    x: Math.round(primary.x + (primary.width - width) / 2),
    y: Math.round(primary.y + (primary.height - height) / 2),
    width,
    height,
    maximized: false,
  };
}
