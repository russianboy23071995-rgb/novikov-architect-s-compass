import test from "node:test";
import assert from "node:assert/strict";
import { initialWindow, parseWindowState } from "./window-state.ts";

// Desktop PR-D1 (docs/DESKTOP.md): window size and position between starts.
const screen = [{ x: 0, y: 0, width: 2560, height: 1400 }];

test("window state: stored window comes back when it is on a screen", () => {
  const stored = parseWindowState('{"x":150,"y":100,"width":1300,"height":800,"maximized":true}');
  assert.deepEqual(stored, { x: 150, y: 100, width: 1300, height: 800, maximized: true });
  assert.deepEqual(initialWindow(stored, screen), stored);
});

test("window state: off-screen or broken state falls back to a centred window", () => {
  const centred = { x: 560, y: 250, width: 1440, height: 900, maximized: false };
  const away = parseWindowState('{"x":9000,"y":9000,"width":1300,"height":800}');
  assert.deepEqual(initialWindow(away, screen), centred);
  for (const text of [null, "", "{", "[]", '{"x":"1"}', '{"x":0,"y":0,"width":200,"height":200}'])
    assert.equal(parseWindowState(text), null, String(text));
  assert.deepEqual(initialWindow(null, screen), centred);
  // A small screen gets a fitted window.
  assert.deepEqual(initialWindow(null, [{ x: 0, y: 0, width: 1280, height: 720 }]), {
    x: 0,
    y: 0,
    width: 1280,
    height: 720,
    maximized: false,
  });
});
