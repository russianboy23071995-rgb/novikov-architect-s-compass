import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PROJECT_FILE_LIMIT as APP_LIMIT } from "../src/interop/project-file/size.ts";
import { CHANNELS } from "./bridge-types.ts";
import {
  addRecent,
  backupPath,
  describeFileError,
  parseRecent,
  PROJECT_FILE_LIMIT,
  readProjectText,
  RECENT_LIMIT,
  withJsonExtension,
  writeFileSafely,
} from "./files.ts";

// Desktop PR-D2 (docs/DESKTOP.md): real project files.
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), "novikov-files-"));

test("safe writing: new file, then the previous state is kept as .bak, no leftovers", async () => {
  const dir = folder();
  try {
    const target = path.join(dir, "Projekt.json");
    await writeFileSafely(target, '{"v":1}');
    assert.equal(fs.readFileSync(target, "utf8"), '{"v":1}');
    assert.ok(!fs.existsSync(backupPath(target)), "no backup for a new file");
    await writeFileSafely(target, '{"v":2} äöü');
    assert.equal(fs.readFileSync(target, "utf8"), '{"v":2} äöü');
    assert.equal(fs.readFileSync(backupPath(target), "utf8"), '{"v":1}');
    assert.deepEqual(fs.readdirSync(dir).sort(), ["Projekt.json", "Projekt.json.bak"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("safe writing: a failing write leaves the old file and no temporary file", async () => {
  const dir = folder();
  try {
    const target = path.join(dir, "Projekt.json");
    fs.writeFileSync(target, "alt");
    // A folder where the backup should go makes the backup step fail before the replace.
    fs.mkdirSync(backupPath(target));
    await assert.rejects(writeFileSafely(target, "neu"));
    assert.equal(fs.readFileSync(target, "utf8"), "alt");
    assert.deepEqual(fs.readdirSync(dir).sort(), ["Projekt.json", "Projekt.json.bak"]);
    await assert.rejects(writeFileSafely(path.join(dir, "fehlt", "x.json"), "x"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("reading: same size limit as the app", async () => {
  assert.equal(PROJECT_FILE_LIMIT, APP_LIMIT);
  const dir = folder();
  try {
    const file = path.join(dir, "a.json");
    fs.writeFileSync(file, "{}");
    assert.deepEqual(await readProjectText(file), { size: 2, text: "{}" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("recent list: newest first, no duplicates, limited, broken entries dropped", () => {
  const abs = (n: string) => path.resolve(`/projekte/${n}.json`);
  let list = addRecent([], abs("a"));
  list = addRecent(list, abs("b"));
  list = addRecent(list, abs("a"));
  assert.deepEqual(
    list.map((r) => r.name),
    ["a.json", "b.json"],
  );
  for (let i = 0; i < 15; i++) list = addRecent(list, abs(`p${i}`));
  assert.equal(list.length, RECENT_LIMIT);
  assert.equal(list[0]!.name, "p14.json");
  assert.deepEqual(parseRecent(JSON.stringify(list)), list);
  for (const text of [null, "", "{", "{}", '[{"path":"relativ.json"}]', "[1]"])
    assert.deepEqual(parseRecent(text), [], String(text));
});

test("recent list: the client date is kept, a broken one dropped (CL3)", () => {
  const abs = (name: string) => path.resolve(os.tmpdir(), `${name}.json`);
  const list = addRecent([], abs("a"), "2026-12-06T08:42:00.000Z");
  assert.equal(list[0]!.openedAt, "2026-12-06T08:42:00.000Z");
  assert.deepEqual(parseRecent(JSON.stringify(list)), list);
  const old = parseRecent(JSON.stringify([{ path: abs("b") }, { path: abs("c"), openedAt: "x" }]));
  assert.deepEqual(old, [
    { path: abs("b"), name: "b.json" },
    { path: abs("c"), name: "c.json" },
  ]);
});

test("file names and messages", () => {
  assert.equal(withJsonExtension("C:/x/Plan"), "C:/x/Plan.json");
  assert.equal(withJsonExtension("C:/x/Plan.JSON"), "C:/x/Plan.JSON");
  const error = (code: string) => Object.assign(new Error(code), { code });
  assert.match(describeFileError(error("ENOSPC")), /voll/);
  assert.match(describeFileError(error("EACCES")), /Berechtigung/);
  assert.match(describeFileError(error("EBUSY")), /anderen Programm/);
  assert.equal(describeFileError(new Error("x")), "x");
});

test("bridge: the sandboxed preload uses exactly the shared channel names", () => {
  const preload = fs.readFileSync(new URL("./preload.ts", import.meta.url), "utf8");
  const used = [...preload.matchAll(/"(novikov:[a-z-]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual([...new Set(used)], Object.values(CHANNELS).sort());
});
