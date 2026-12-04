import {
  planScaleBar,
  type PlanCamera,
  type ViewSize,
} from "../../rendering/viewport/plan-camera.ts";

/** Screen box of a grid tile in the plan view, in CSS pixels (docs/EASTER_EGG.md). */
export type Tile = { left: number; top: number; size: number };

/**
 * A major grid tile (five grid steps, as drawn by BimPlan) lying wholly inside the view, chosen
 * at random; if none fits (very large tiles), the one under the centre of the view.
 */
export function pickUniverseTile(
  camera: PlanCamera,
  view: ViewSize,
  random: () => number = Math.random,
): Tile {
  const ppm = camera.pixelsPerMetre;
  const t = planScaleBar(ppm).metres * 5;
  const size = t * ppm;
  // Screen position of the grid point (svg x, svg y); svg y is the model y negated.
  const sx = (x: number) => (x - camera.center.x) * ppm + view.width / 2;
  const sy = (y: number) => (y + camera.center.y) * ppm + view.height / 2;
  const margin = 8;
  const halfW = view.width / 2 / ppm,
    halfH = view.height / 2 / ppm;
  const tiles: Tile[] = [];
  const i0 = Math.ceil((camera.center.x - halfW) / t),
    i1 = Math.floor((camera.center.x + halfW) / t) - 1;
  const j0 = Math.ceil((-camera.center.y - halfH) / t),
    j1 = Math.floor((-camera.center.y + halfH) / t) - 1;
  for (let i = i0; i <= i1 && tiles.length < 400; i++)
    for (let j = j0; j <= j1 && tiles.length < 400; j++) {
      const left = sx(i * t),
        top = sy(j * t);
      if (
        left >= margin &&
        top >= margin &&
        left + size <= view.width - margin &&
        top + size <= view.height - margin
      )
        tiles.push({ left, top, size });
    }
  if (tiles.length) return tiles[Math.min(tiles.length - 1, Math.floor(random() * tiles.length))]!;
  const i = Math.floor(camera.center.x / t),
    j = Math.floor(-camera.center.y / t);
  return { left: sx(i * t), top: sy(j * t), size };
}
