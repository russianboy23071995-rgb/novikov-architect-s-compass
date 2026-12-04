import test from "node:test";
import assert from "node:assert/strict";
import { pickUniverseTile } from "./universe-tile.ts";
import { planScaleBar } from "../../rendering/viewport/plan-camera.ts";

// docs/EASTER_EGG.md: the falling tile is a major grid tile wholly in view.
test("every tile chosen lies on the major grid and wholly inside the view", () => {
  const camera = { center: { x: 3.3, y: -1.7 }, pixelsPerMetre: 60 };
  const view = { width: 1200, height: 800 };
  const t = planScaleBar(60).metres * 5;
  for (let k = 0; k < 50; k++) {
    const r = k / 50;
    const tile = pickUniverseTile(camera, view, () => r);
    assert.ok(Math.abs(tile.size - t * 60) < 1e-9);
    assert.ok(tile.left >= 8 && tile.top >= 8);
    assert.ok(tile.left + tile.size <= view.width - 8 && tile.top + tile.size <= view.height - 8);
    // Back from the screen to the plan: the corner is a multiple of the tile size.
    const x = (tile.left - view.width / 2) / 60 + camera.center.x;
    const y = (tile.top - view.height / 2) / 60 - camera.center.y;
    assert.ok(Math.abs(x / t - Math.round(x / t)) < 1e-9);
    assert.ok(Math.abs(y / t - Math.round(y / t)) < 1e-9);
  }
});

test("a tile larger than the view: the one under the centre", () => {
  const camera = { center: { x: 0.5, y: -0.5 }, pixelsPerMetre: 2000 };
  const view = { width: 300, height: 200 };
  const tile = pickUniverseTile(camera, view, () => 0);
  assert.ok(tile.left <= view.width / 2 && tile.left + tile.size >= view.width / 2);
  assert.ok(tile.top <= view.height / 2 && tile.top + tile.size >= view.height / 2);
});
