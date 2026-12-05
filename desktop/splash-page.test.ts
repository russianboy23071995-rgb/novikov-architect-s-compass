import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { splashHtml, supportsAcrylic } from "./splash-page.ts";

// Start screen LG3 (docs/INSTALLER.md).
const logo = fs.readFileSync(new URL("./build/logo.svg", import.meta.url), "utf8");

test("splash: the page carries the logo inline and loads nothing", () => {
  const page = splashHtml(logo, true);
  assert.match(page, /<svg[^>]*viewBox="167\.5 147 340 340"/);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /<script|<!--|src=/);
  assert.match(page, /rgba\(252,253,254,0\.86\)/);
  assert.match(splashHtml(logo, false), /background:#ffffff/);
});

test("splash: a logo with script or links is refused", () => {
  for (const bad of [
    "<p>x</p>",
    '<svg onload="x()"/>',
    "<svg><script>x</script></svg>",
    '<svg><a href="x"/></svg>',
  ])
    assert.throws(() => splashHtml(bad, false), /SVG/);
});

test("splash: acrylic only on Windows 11 22H2 and later", () => {
  assert.equal(supportsAcrylic("win32", "10.0.26300"), true);
  assert.equal(supportsAcrylic("win32", "10.0.22621"), true);
  assert.equal(supportsAcrylic("win32", "10.0.19045"), false);
  assert.equal(supportsAcrylic("darwin", "24.0.0"), false);
  assert.equal(supportsAcrylic("win32", "x"), false);
});
