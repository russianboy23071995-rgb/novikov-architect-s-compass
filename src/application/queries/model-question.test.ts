import test from "node:test";
import assert from "node:assert/strict";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import { importIfcWalls, type ImportedFree } from "../walls/ifc-walls.ts";
import { quantitySchedule } from "../quantities/schedule.ts";
import {
  answerModelQuestion,
  isModelQuestion,
  MODEL_QUESTION_CATALOG,
  MODEL_QUESTION_EXAMPLES,
} from "./model-question.ts";

// docs/MODELLFRAGEN.md (L17): questions about the model, answered from the quantity schedule.
const wall = (storey: number, x0: number, y0: number, x1: number, y1: number) => ({
  storey,
  start: { x: x0, y: y0 },
  end: { x: x1, y: y1 },
  thickness: 0.24,
  bottom: storey * 3,
  top: storey * 3 + 2.5,
});
const stair: ImportedFree = {
  storey: 0,
  name: "Treppe",
  type: "IfcStair",
  parts: [
    {
      color: "#888888",
      opacity: 1,
      positions: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 1]),
      indices: new Uint32Array([0, 1, 2]),
    },
  ],
};
/** EG: a 10 × 6 m box and one inner wall, two windows, two doors; OG: the box. Two rooms. */
function project() {
  const box = (s: number) => [
    wall(s, 0, 0, 10, 0),
    wall(s, 10, 0, 10, 6),
    wall(s, 10, 6, 0, 6),
    wall(s, 0, 6, 0, 0),
  ];
  const { project } = importIfcWalls(
    createStandardProject("p", "eg", "og"),
    {
      storeys: [
        { name: "EG", elevation: 0 },
        { name: "OG", elevation: 3 },
      ],
      walls: [...box(0), wall(0, 5, 0, 5, 6), ...box(1)],
      openings: [
        { kind: "window", wall: 0, centre: { x: 2, y: 0 }, bottom: 0.9, width: 1.2, height: 1.3 },
        { kind: "window", wall: 2, centre: { x: 7, y: 6 }, bottom: 0.9, width: 0.8, height: 1.3 },
        { kind: "window", wall: 5, centre: { x: 3, y: 0 }, bottom: 3.9, width: 1, height: 1 },
        { kind: "door", wall: 1, centre: { x: 10, y: 3 }, bottom: 0, width: 1.01, height: 2.135 },
        { kind: "door", wall: 4, centre: { x: 5, y: 2 }, bottom: 0, width: 0.885, height: 2.01 },
      ],
      free: [stair],
    },
    "q",
  );
  const square = (x: number) => [
    { x, y: 0 },
    { x: x + 5, y: 0 },
    { x: x + 5, y: 6 },
    { x, y: 6 },
  ];
  return addRoom(addRoom(project, { id: "r1", points: square(0) }), {
    id: "r2",
    points: square(5),
  });
}

test("model question: questions told apart from selection commands", () => {
  assert.ok(isModelQuestion("Wie viele Fenster hat das OG?"));
  assert.ok(isModelQuestion("welche türen sind breiter als 1 m"));
  assert.ok(isModelQuestion("Volumen der Decken?"));
  assert.ok(!isModelQuestion("Wandlänge auf 6 m"));
  assert.ok(!isModelQuestion("Auswahl um 2 m bei 90 Grad verschieben"));
  assert.ok(!isModelQuestion("Fenster zentrieren"));
});

test("model question: counts per storey and for the whole project", () => {
  const p = project();
  const og = answerModelQuestion(p, "Wie viele Fenster hat das OG?");
  assert.equal(og.amount, 1);
  assert.equal(og.title, "Anzahl Fenster im 1. Obergeschoss");
  assert.equal(og.targets.length, 1);
  assert.equal(og.targets[0]!.kind, "window");
  const all = answerModelQuestion(p, "wieviele fenster gibt es");
  assert.equal(all.amount, 3);
  assert.equal(all.title, "Anzahl Fenster im ganzen Projekt");
  assert.deepEqual(
    all.perStorey.map((s) => [s.name, s.value]),
    [
      ["Erdgeschoss", "2"],
      ["1. Obergeschoss", "1"],
    ],
  );
  assert.equal(answerModelQuestion(p, "Anzahl Türen im Erdgeschoss?").amount, 2);
  assert.equal(answerModelQuestion(p, "Wie viele Wände hat das EG?").amount, 5);
  assert.equal(answerModelQuestion(p, "Wie viele Geschosse hat das Haus?").amount, 2);
  assert.equal(answerModelQuestion(p, "Wie viele Räume gibt es?").amount, 2);
  assert.equal(answerModelQuestion(p, "Wie viele Freie Bauteile?").amount, 1);
  // Kinds without elements answer 0.
  assert.equal(answerModelQuestion(p, "Wie viele Stützen?").amount, 0);
});

test("model question: lengths, areas and volumes match the element list", () => {
  const p = project();
  const schedule = quantitySchedule(p);
  const length = answerModelQuestion(p, "Wie lang sind die Wände im EG?");
  const eg = schedule.walls.groups.find((g) => g.storeyId === "eg")!;
  assert.ok(Math.abs(length.amount - eg.sums["length"]!) < 1e-9);
  assert.equal(length.unit, "m");
  assert.match(length.method, /Achslänge/);
  const net = answerModelQuestion(p, "Wandfläche im ganzen Haus?");
  assert.ok(Math.abs(net.amount - schedule.walls.sums["net"]!) < 1e-9);
  const gross = answerModelQuestion(p, "Wandfläche brutto?");
  assert.ok(Math.abs(gross.amount - schedule.walls.sums["gross"]!) < 1e-9);
  const windows = answerModelQuestion(p, "Wie groß ist die Fensterfläche?");
  assert.ok(Math.abs(windows.amount - (1.2 * 1.3 + 0.8 * 1.3 + 1)) < 1e-9);
  assert.equal(windows.value, "3,60 m²");
  const rooms = answerModelQuestion(p, "Wie groß ist die Raumfläche im Erdgeschoss?");
  assert.equal(rooms.value, "60,00 m²");
  assert.match(rooms.method, /keine Wohnfläche/);
  assert.equal(answerModelQuestion(p, "Volumen der Wände?").unit, "m³");
});

test("model question: exterior and interior walls, comparisons", () => {
  const p = project();
  const exterior = answerModelQuestion(p, "Wie lang sind die Außenwände im EG?");
  assert.equal(exterior.targets.length, 4);
  assert.match(exterior.method, /Ebene „Außenwand“/);
  assert.equal(answerModelQuestion(p, "wie viele innenwaende im eg").amount, 1);
  const wide = answerModelQuestion(p, "Welche Türen sind breiter als 90 cm?");
  assert.equal(wide.amount, 1);
  assert.equal(wide.title, "Anzahl Türen im ganzen Projekt (Breite > 90 cm)");
  assert.equal(answerModelQuestion(p, "Wie viele Fenster sind schmaler als 1,1 m?").amount, 2);
  assert.equal(answerModelQuestion(p, "Wie viele Räume sind größer als 20 m²?").amount, 2);
  assert.equal(answerModelQuestion(p, "Wie viele Wände sind länger als 8 m?").amount, 4);
});

test("model question: free elements noted, honest errors with examples", () => {
  const p = project();
  const stairs = answerModelQuestion(p, "Wie viele Treppen hat das EG?");
  assert.equal(stairs.amount, 0);
  assert.deepEqual(stairs.notes, [
    "Dazu 1 Freies Bauteil aus IfcStair/IfcStairFlight, nicht mitgezählt.",
  ]);
  assert.throws(() => answerModelQuestion(p, "Wie viele Sachen gibt es?"), /Beispiele: Wie viele/);
  assert.throws(
    () => answerModelQuestion(p, "Wie viele Fenster hat das DG?"),
    /„DG“ gibt es im Projekt nicht/,
  );
  assert.throws(
    () => answerModelQuestion(p, "Volumen der Fenster?"),
    /Für Fenster kann ich angeben: Anzahl, Fläche/,
  );
  assert.throws(
    () => answerModelQuestion(p, "Welche Räume sind breiter als 2 m?"),
    /nicht nach Breite filtern/,
  );
  // The answer never changes the model.
  const before = JSON.stringify(p);
  answerModelQuestion(p, "Wandfläche?");
  assert.equal(JSON.stringify(p), before);
});

test("model question: the catalogue lists kinds, measures and working examples", () => {
  const windows = MODEL_QUESTION_CATALOG.kinds.find((k) => k.key === "windows")!;
  assert.deepEqual(
    windows.measures.map((m) => [m.measure, m.unit]),
    [
      ["count", ""],
      ["area", "m²"],
    ],
  );
  const p = project();
  for (const example of MODEL_QUESTION_EXAMPLES) {
    assert.ok(isModelQuestion(example), example);
    assert.doesNotThrow(() => answerModelQuestion(p, example), example);
  }
});
