import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BRAND_N_PATH } from "./brand-mark.ts";

// LO1/LO2 (docs/INSTALLER.md): toolbar and favicon carry the same N as desktop/build/logo.svg.
const read = (file: string) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const logo = read("../../../desktop/build/logo.svg");

test("brand mark: the toolbar N is the N of logo.svg", () => {
  const n = /<path id="n"[^>]*\bd="([^"]+)"/.exec(logo);
  assert.ok(n);
  assert.equal(BRAND_N_PATH, n[1]);
});

test("brand mark: the favicon is the white tile with the same N", () => {
  const favicon = read("../../../public/favicon.svg");
  assert.ok(favicon.includes(`d="${BRAND_N_PATH}"`));
  assert.match(favicon, /fill="#ffffff"/);
  assert.doesNotMatch(favicon, /<script|href=/);
});
