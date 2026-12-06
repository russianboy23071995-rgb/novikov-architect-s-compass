import test from "node:test";
import assert from "node:assert/strict";
import { touchpadSwipe, wheelGesture } from "./wheel-gesture.ts";

// TP1–TP3: mouse wheel zooms, a touchpad swipe pans, a pinch zooms smoothly.
const base = { deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false };

test("wheel: a mouse notch zooms as before (Windows 100, Mac legacy 120)", () => {
  const windows = wheelGesture({ ...base, deltaY: 100, wheelDeltaY: -120 }, 800);
  assert.equal(windows.kind, "zoom");
  assert.ok(Math.abs((windows as { factor: number }).factor - Math.exp(-0.2)) < 1e-12);
  assert.equal(wheelGesture({ ...base, deltaY: -4, wheelDeltaY: 120 }, 800).kind, "zoom");
  assert.equal(wheelGesture({ ...base, deltaY: -4.000244, wheelDeltaY: 240 }, 800).kind, "zoom");
  assert.equal(wheelGesture({ ...base, deltaY: 3, deltaMode: 1 }, 800).kind, "zoom");
});

test("wheel: a two-finger swipe pans in both directions", () => {
  assert.deepEqual(wheelGesture({ ...base, deltaX: 12, deltaY: -5, wheelDeltaY: 15 }, 800), {
    kind: "pan",
    x: -12,
    y: 5,
  });
  // Straight up and down: the touchpad's legacy value is three times the pixels.
  assert.equal(touchpadSwipe({ ...base, deltaY: 7, wheelDeltaY: -21 }), true);
  assert.equal(touchpadSwipe({ ...base, deltaY: 2.5 }), true);
  assert.equal(touchpadSwipe({ ...base, deltaY: 40 }), false);
});

test("wheel: a pinch zooms about 1 % per pixel, Ctrl + mouse wheel as before", () => {
  const pinch = wheelGesture({ ...base, deltaY: -3.5, ctrlKey: true }, 800);
  assert.equal(pinch.kind, "zoom");
  assert.ok(Math.abs((pinch as { factor: number }).factor - Math.exp(0.035)) < 1e-12);
  const notch = wheelGesture({ ...base, deltaY: 100, ctrlKey: true, wheelDeltaY: -120 }, 800);
  assert.ok(Math.abs((notch as { factor: number }).factor - Math.exp(-0.2)) < 1e-12);
});
