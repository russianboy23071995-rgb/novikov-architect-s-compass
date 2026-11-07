import type { DrawingLine, Point } from "../../domain/project/schema.ts";
import { segmentDistance } from "./selection-shapes.ts";

/** Part of a block of plan lines in paint order: a shared path or one patterned line. */
export type LinePaint<L extends DrawingLine = DrawingLine> =
  | {
      kind: "bundle";
      key: string;
      color: string;
      penWidth: number;
      dashed: boolean;
      /** Subpaths of every line of the run, one `M … L …` each. */
      d: string;
    }
  | { kind: "single"; key: string; line: L };

/** Look that decides whether two plain lines can share one path. */
function lookKey(line: DrawingLine) {
  return `${line.color}|${line.penWidth}|${line.style === "dashed" ? "dashed" : "plain"}`;
}

/**
 * Paint parts of a block of plan lines (docs/DXF_IMPORT.md, Geschwindigkeit): each run of
 * consecutive lines with the same colour, pen and dash becomes one path of subpaths. The paint
 * order of the block stays, and a dash pattern restarts at every line as before (SVG restarts
 * it at every subpath). A line with its own pattern stays a part of its own.
 */
export function lineBundles<L extends DrawingLine>(
  lines: readonly L[],
  pathOf: (line: L) => string,
): LinePaint<L>[] {
  const paint: LinePaint<L>[] = [];
  let look: string | null = null;
  let parts: string[] = [];
  let first: L | null = null;
  const close = () => {
    if (first)
      paint.push({
        kind: "bundle",
        key: `${paint.length}:${look}`,
        color: first.color,
        penWidth: first.penWidth,
        dashed: first.style === "dashed",
        d: parts.join(" "),
      });
    first = null;
    look = null;
    parts = [];
  };
  for (const line of lines) {
    if (line.style === "custom") {
      close();
      paint.push({ kind: "single", key: line.id, line });
      continue;
    }
    const key = lookKey(line);
    if (key !== look) {
      close();
      look = key;
      first = line;
    }
    parts.push(pathOf(line));
  }
  close();
  return paint;
}

/**
 * The line of a block nearest to a plan point (model metres), or null when none lies within
 * `tolerance`. On equal distance the later line wins, as it is drawn on top.
 */
export function nearestLine<L extends Pick<DrawingLine, "points">>(
  lines: readonly L[],
  point: Point,
  tolerance: number,
): L | null {
  let best: L | null = null;
  let bestDistance = tolerance;
  for (const line of lines) {
    for (let i = 1; i < line.points.length; i++) {
      const distance = segmentDistance(point, line.points[i - 1]!, line.points[i]!);
      if (distance <= bestDistance) {
        best = line;
        bestDistance = distance;
      }
    }
  }
  return best;
}
