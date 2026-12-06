import test from "node:test";
import assert from "node:assert/strict";
import {
  filterRecent,
  openedAtText,
  projectFolder,
  projectTitle,
  shortFolder,
  stepSelection,
} from "./client-list.ts";

// Client list (docs/CLIENT.md, CL2/CL3).
const list = [
  { path: "C:\\Projekte\\Haus Meier\\Entwurf.json", name: "Entwurf.json" },
  { path: "C:\\Projekte\\Schule\\Bestand.json", name: "Bestand.json" },
  { path: "/Users/a/Villa.JSON", name: "Villa.JSON" },
];

test("client list: title and folder", () => {
  assert.equal(projectTitle(list[0]!), "Entwurf");
  assert.equal(projectTitle(list[2]!), "Villa");
  assert.equal(projectFolder(list[0]!.path), "C:\\Projekte\\Haus Meier");
  assert.equal(projectFolder(list[2]!.path), "/Users/a");
  assert.equal(projectFolder("Plan.json"), "");
});

test("client list: search over name and folder, every word", () => {
  assert.equal(filterRecent(list, "").length, 3);
  assert.deepEqual(
    filterRecent(list, "meier").map((f) => f.name),
    ["Entwurf.json"],
  );
  assert.deepEqual(
    filterRecent(list, "PROJEKTE bestand").map((f) => f.name),
    ["Bestand.json"],
  );
  assert.equal(filterRecent(list, "garage").length, 0);
});

test("client list: date text", () => {
  const now = new Date(2026, 11, 6, 15, 0);
  assert.equal(openedAtText(new Date(2026, 11, 6, 9, 5).toISOString(), now), "Heute, 09:05");
  assert.equal(openedAtText(new Date(2026, 11, 5, 22, 30).toISOString(), now), "Gestern, 22:30");
  assert.equal(openedAtText(new Date(2026, 10, 3, 8, 0).toISOString(), now), "03.11.2026");
  assert.equal(openedAtText(undefined, now), "");
  assert.equal(openedAtText("kaputt", now), "");
});

test("client list: arrow keys stay inside the list", () => {
  assert.equal(stepSelection(-1, 3, 1), 0);
  assert.equal(stepSelection(-1, 3, -1), 2);
  assert.equal(stepSelection(2, 3, 1), 2);
  assert.equal(stepSelection(0, 3, -1), 0);
  assert.equal(stepSelection(0, 0, 1), -1);
});

test("client list: a long folder is shortened in the middle", () => {
  assert.equal(shortFolder("C:\\Projekte\\Haus"), "C:\\Projekte\\Haus");
  const long = "C:\\Users\\a\\AppData\\Local\\Temp\\sehr\\lang\\Projekte\\Haus Meier";
  assert.equal(shortFolder(long, 30), "C:\\…\\Projekte\\Haus Meier");
  assert.equal(shortFolder("/Users/a/b/c/d/e/f/g/Projekte/Villa", 20), "/…/Projekte/Villa");
});
