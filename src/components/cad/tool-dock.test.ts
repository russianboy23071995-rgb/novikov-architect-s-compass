import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_TOOL_DOCK,
  DOCK_LEFT_ZONE,
  clampToStage,
  dockOrientationAt,
  nudgeToolDock,
  parseToolDock,
  placeToolDock,
} from "./tool-dock.ts";

const stage = { width: 1200, height: 700 };
const bar = { width: 820, height: 48 };

test("the left zone docks upright, beyond it the dock floats horizontally", () => {
  assert.equal(dockOrientationAt(0), "vertical");
  assert.equal(dockOrientationAt(DOCK_LEFT_ZONE - 1), "vertical");
  assert.equal(dockOrientationAt(DOCK_LEFT_ZONE), "horizontal");
  assert.deepEqual(placeToolDock({ x: 40, y: 300 }, stage, bar), DEFAULT_TOOL_DOCK);
  assert.deepEqual(placeToolDock({ x: 200, y: 600 }, stage, bar), {
    orientation: "horizontal",
    x: 200,
    y: 600,
  });
});

test("a floating bar stays inside the stage", () => {
  assert.deepEqual(clampToStage({ x: 900, y: 900 }, stage, bar), { x: 372, y: 644 });
  assert.deepEqual(clampToStage({ x: 120, y: -50 }, stage, bar), { x: 120, y: 8 });
  // A stage narrower than the bar keeps it at the zone edge instead of a negative place.
  assert.deepEqual(clampToStage({ x: 300, y: 10 }, { width: 600, height: 700 }, bar), {
    x: DOCK_LEFT_ZONE,
    y: 10,
  });
});

test("arrow keys move the dock; left from the zone edge docks it upright again", () => {
  assert.deepEqual(nudgeToolDock(DEFAULT_TOOL_DOCK, "ArrowRight", false, stage, bar), {
    orientation: "horizontal",
    x: DOCK_LEFT_ZONE,
    y: 16,
  });
  assert.equal(nudgeToolDock(DEFAULT_TOOL_DOCK, "ArrowLeft", false, stage, bar), null);
  const floating = { orientation: "horizontal" as const, x: 110, y: 200 };
  assert.deepEqual(nudgeToolDock(floating, "ArrowDown", true, stage, bar), {
    orientation: "horizontal",
    x: 110,
    y: 296,
  });
  assert.deepEqual(nudgeToolDock(floating, "ArrowLeft", false, stage, bar), DEFAULT_TOOL_DOCK);
  assert.equal(nudgeToolDock(floating, "Enter", false, stage, bar), null);
});

test("stored values are checked", () => {
  assert.deepEqual(parseToolDock(null), DEFAULT_TOOL_DOCK);
  assert.deepEqual(parseToolDock({ orientation: "vertical", x: 5, y: 5 }), DEFAULT_TOOL_DOCK);
  assert.deepEqual(parseToolDock({ orientation: "horizontal", x: "a", y: 3 }), DEFAULT_TOOL_DOCK);
  assert.deepEqual(parseToolDock({ orientation: "horizontal", x: 10, y: -4 }), {
    orientation: "horizontal",
    x: DOCK_LEFT_ZONE,
    y: 0,
  });
});
