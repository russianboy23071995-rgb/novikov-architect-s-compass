import type { ScreenInsets } from "../../rendering/viewport/plan-camera.ts";

/**
 * Floating glass palettes over one continuous drawing surface (user decision 31.10.2026,
 * docs/GLAS_PALETTEN.md): tool properties on top across the whole width, tool rail on the left and
 * navigator on the right, both below it (UI1).
 * The insets are the part of the stage the palettes cover; drawing fits and view controls stay
 * inside the rest.
 */
export const PALETTE_GAP = 8;
/**
 * Variante 2 (docs/OBERFLAECHE_MILCHGLAS.md, V1): the whole window is the drawing sheet; header,
 * properties, rail, navigator and status bar float over it, 16 px from the window edge.
 */
export const CHROME_MARGIN = 16;
/** Two header rows of 36 px, a hairline between and the glass rim. */
export const HEADER_HEIGHT = 75;
/** Top of the properties bar and the navigator: header 12 px from the top, then one gap. */
export const CHROME_TOP = 12 + HEADER_HEIGHT + PALETTE_GAP;
/** One row of fields, labels beside them (V3). */
export const PROPERTIES_HEIGHT = 44;
/** The floating status strip at the bottom (20 px, 8 px from the edge, one gap above). */
export const STATUS_SPACE = 36;
/** Narrow as in Variante 2 (V4); still widened by dragging its left edge. */
export const NAVIGATOR_WIDTH = { min: 180, max: 560, initial: 220 } as const;

export function clampNavigatorWidth(width: number): number {
  if (!Number.isFinite(width)) return NAVIGATOR_WIDTH.initial;
  return Math.round(Math.max(NAVIGATOR_WIDTH.min, Math.min(NAVIGATOR_WIDTH.max, width)));
}

export function paletteInsets(layout: {
  rail: boolean;
  railCollapsed: boolean;
  /** False when the tool dock floats as a horizontal bar: it covers no column (M4). */
  railDocked?: boolean;
  navigator: boolean;
  navigatorWidth: number;
}): ScreenInsets {
  const railWidth = layout.railCollapsed ? 52 : 76;
  return {
    left: layout.rail && layout.railDocked !== false ? CHROME_MARGIN + railWidth + PALETTE_GAP : 0,
    top: CHROME_TOP + PROPERTIES_HEIGHT + PALETTE_GAP,
    right: layout.navigator
      ? CHROME_MARGIN + clampNavigatorWidth(layout.navigatorWidth) + PALETTE_GAP
      : 0,
    bottom: STATUS_SPACE,
  };
}
