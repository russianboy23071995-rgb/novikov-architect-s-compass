import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  APP_ORIGIN,
  contentType,
  isExternalLink,
  isInsideApp,
  rendererFile,
  SHELL,
} from "./protocol.ts";

// Desktop PR-D1 (docs/DESKTOP.md): the program serves only its own files.
const root = path.resolve("desktop-dist/renderer");

test("desktop protocol: files inside the program folder, routes get the app shell", () => {
  assert.equal(rendererFile(root, `${APP_ORIGIN}/`), path.join(root, SHELL));
  assert.equal(rendererFile(root, `${APP_ORIGIN}/projekt/plan`), path.join(root, SHELL));
  assert.equal(
    rendererFile(root, `${APP_ORIGIN}/assets/index-x.js`),
    path.join(root, "assets", "index-x.js"),
  );
  assert.equal(
    rendererFile(root, `${APP_ORIGIN}/assets/a%20b.wasm?v=1`),
    path.join(root, "assets", "a b.wasm"),
  );
});

test("desktop protocol: nothing outside the program folder or from other addresses", () => {
  for (const url of [
    `${APP_ORIGIN}/..%2F..%2Fpackage.json`,
    `${APP_ORIGIN}/assets/..%5C..%5Cmain.js`,
    `${APP_ORIGIN}/C:%5CWindows%5Cwin.ini`,
    `${APP_ORIGIN}/a%00.js`,
    `${APP_ORIGIN}/%E0%A4%A.js`,
    "novikov://other/index.js",
    "file:///C:/Windows/win.ini",
    "not a url",
  ])
    assert.equal(rendererFile(root, url), null, url);
  // Encoded dots are already resolved by the address itself and stay at the folder root.
  assert.equal(
    rendererFile(root, `${APP_ORIGIN}/%2e%2e/%2e%2e/main.js`),
    path.join(root, "main.js"),
  );
});

test("desktop protocol: content types for the built app", () => {
  assert.equal(contentType("a/x.WASM"), "application/wasm");
  assert.equal(contentType("x.js"), "text/javascript; charset=utf-8");
  assert.equal(contentType("_shell.html"), "text/html; charset=utf-8");
  assert.equal(contentType("x.unknown"), "application/octet-stream");
});

test("desktop protocol: navigation stays in the app, external links only https and mail", () => {
  assert.ok(isInsideApp(`${APP_ORIGIN}/x`, null));
  assert.ok(!isInsideApp("https://example.com/", null));
  assert.ok(isInsideApp("http://localhost:8080/a", "http://localhost:8080"));
  assert.ok(!isInsideApp(`${APP_ORIGIN}/`, "http://localhost:8080"));
  assert.ok(isExternalLink("https://example.com"));
  assert.ok(isExternalLink("mailto:a@b.de"));
  for (const url of ["http://example.com", "file:///C:/x", "javascript:alert(1)", "ms-settings:x"])
    assert.ok(!isExternalLink(url), url);
});
