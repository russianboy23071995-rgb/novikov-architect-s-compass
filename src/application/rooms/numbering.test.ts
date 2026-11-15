import test from "node:test";
import assert from "node:assert/strict";
import { createStandardProject } from "../projects/create.ts";
import { selectWorkingStorey } from "../storeys/working-storey.ts";
import { prepareProjectOpen } from "../project-files/operations.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import type { Project } from "../../domain/project/schema.ts";
import { addRoom, updateRoom } from "./actions.ts";
import { fixRoomNumbers, fixedRoomNumber, renumberRooms, ROOM_NUMBER_RULE } from "./numbering.ts";

// Fixed room numbers (docs/RAUMLISTE.md, R5).
const square = (x: number) => [
  { x, y: 0 },
  { x: x + 2, y: 0 },
  { x: x + 2, y: 2 },
  { x, y: 2 },
];
const numbers = (p: Project) => p.storeys.map((s) => (s.rooms ?? []).map((r) => r.number));
/** A state from before R5: numbers written past the actions. */
const withNumbers = (p: Project, free: Record<string, string>): Project => ({
  ...p,
  storeys: p.storeys.map((storey) => ({
    ...storey,
    rooms: storey.rooms?.map((room) => ({ ...room, number: free[room.id] ?? room.number })),
  })),
});

function building(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  p = addRoom(p, { id: "a", points: square(0), name: "Küche" });
  p = addRoom(p, { id: "b", points: square(3) });
  p = addRoom(p, { id: "c", points: square(6), name: "Bad" });
  p = selectWorkingStorey(p, p, "og");
  p = addRoom(p, { id: "d", points: square(0), name: "Schlafen" });
  return addRoom(p, { id: "e", points: square(3) });
}

test("the program gives the number; another form is refused, a change too", () => {
  const p = building();
  assert.deepEqual(numbers(p), [
    ["R-001", "R-002", "R-003"],
    ["R-004", "R-005"],
  ]);
  assert.equal(fixedRoomNumber(" r-012 "), "R-012");
  assert.equal(fixedRoomNumber("A1"), null);
  assert.equal(fixedRoomNumber("12"), null);
  assert.throws(() => addRoom(p, { id: "f", points: square(6), number: "A1" }), {
    message: ROOM_NUMBER_RULE,
  });
  // An R-number may still be given (import, paste); it is stored in its fixed spelling.
  const given = addRoom(p, { id: "f", points: square(6), number: " r-020 " });
  assert.equal(numbers(given)[1]!.at(-1), "R-020");
  assert.throws(() => updateRoom(p, "d", { number: "R-099" }), { message: ROOM_NUMBER_RULE });
  // Everything else changes as before, also when the present number is passed along.
  const renamed = updateRoom(p, "d", { name: "Kind", number: "R-004" });
  assert.equal(renamed.storeys[1]!.rooms![0]!.name, "Kind");
});

test("an older project: free numbers become the next free R-numbers, R-numbers stay", () => {
  const old = withNumbers(building(), { b: "A1", d: "12", e: "r-007" });
  const { project, renamed } = fixRoomNumbers(old);
  assert.deepEqual(numbers(project), [
    ["R-001", "R-008", "R-003"],
    ["R-009", "R-007"],
  ]);
  assert.deepEqual(renamed, [
    { storeyName: old.storeys[0]!.name, name: "", from: "A1", to: "R-008" },
    { storeyName: old.storeys[1]!.name, name: "Schlafen", from: "12", to: "R-009" },
  ]);
  // A project with fixed numbers is returned as it is.
  const fine = building();
  assert.equal(fixRoomNumbers(fine).project, fine);
  assert.deepEqual(fixRoomNumbers(fine).renamed, []);
});

test("opening a file fixes the numbers and names what was renamed", async () => {
  const json = serializeProject(withNumbers(building(), { c: "Bad 1" }));
  const opened = await prepareProjectOpen({
    name: "alt.json",
    size: json.length,
    text: async () => json,
  });
  assert.deepEqual(
    opened.renamedRooms.map((r) => [r.from, r.to, r.name]),
    [["Bad 1", "R-006", "Bad"]],
  );
  assert.deepEqual(numbers(opened.project)[0], ["R-001", "R-002", "R-006"]);
});

test("numbering anew: no gaps, storey by storey from the lowest, in the present order", () => {
  // R-002 was deleted, the upper storey was drawn first, one number is free.
  const p = withNumbers(building(), { a: "R-010", b: "R-003", c: "R-004", d: "R-001", e: "x" });
  const next = renumberRooms(p);
  assert.deepEqual(
    next.storeys.map((s) => s.rooms!.map((r) => [r.id, r.number])),
    [
      [
        ["a", "R-003"],
        ["b", "R-001"],
        ["c", "R-002"],
      ],
      [
        ["d", "R-004"],
        ["e", "R-005"],
      ],
    ],
  );
  // Already without gaps: the same project, so no undo step is made.
  assert.equal(renumberRooms(next), next);
  const empty = createStandardProject("q", "eg", "og");
  assert.equal(renumberRooms(empty), empty);
});
