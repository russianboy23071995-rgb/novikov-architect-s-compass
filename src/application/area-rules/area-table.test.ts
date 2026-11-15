import test from "node:test";
import assert from "node:assert/strict";
import {
  AREA_TABLE_WIDTHS,
  areaTableFileName,
  figure,
  partLine,
  roomAreaTable,
} from "./area-table.ts";
import { lineValue, readAreaRows } from "./area-table-reader.ts";
import { columnName, crc32, writeXlsx } from "../../interop/xlsx/writer.ts";
import { createStandardProject } from "../projects/create.ts";
import { addRoom } from "../rooms/actions.ts";
import type { Project } from "../../domain/project/schema.ts";

// Raumliste als Excel (docs/RAUMLISTE.md, R2): the sheet in the layout of the template, read
// back with the rules of the program it is made for.
const ring = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }));
const rect = (x: number, y: number, w: number, h: number) =>
  ring([x, y], [x + w, y], [x + w, y + h], [x, y + h]);

function building(): Project {
  let p: Project = createStandardProject("p", "eg", "og");
  const rooms: [string, string, { x: number; y: number }[], object?][] = [
    ["R-001", "Heizraum", rect(0, 0, 1.6203, 4.42), { use: "none" }],
    // 1,83 × 4,74 and a strip of 0,27 × 4,51, as in the template.
    [
      "R-002",
      "Keller 2",
      ring([10, 0], [12.1, 0], [12.1, 4.51], [11.83, 4.51], [11.83, 4.74], [10, 4.74]),
      { use: "none" },
    ],
    ["R-003", "Terrasse", rect(20, 0, 2.53, 4.03), { use: "outdoor" }],
    ["R-004", "Wohnen / Essen", rect(30, 0, 3.99, 4.42)],
    ["R-005", "Erker", ring([40, 0], [44, 0], [44, 3], [40, 2])],
    ["R-006", "Flur", rect(50, 0, 2, 2)],
    ["R-007", "", rect(60, 0, 2, 2)],
  ];
  for (const [number, name, points, livingArea] of rooms)
    p = addRoom(p, {
      id: `raum-${number}`,
      number,
      name,
      points,
      ...(livingArea ? { livingArea } : {}),
    } as Parameters<typeof addRoom>[1]);
  // States from before R5 can carry free numbers; the actions no longer write them.
  const free: Record<string, string> = { "R-004": "4", "R-006": "A1" };
  return {
    ...p,
    storeys: p.storeys.map((storey) => ({
      ...storey,
      rooms: storey.rooms?.map((room) => ({ ...room, number: free[room.number] ?? room.number })),
    })),
  };
}

test("the table lists every room; what the reader cannot take is named and left out", () => {
  const table = roomAreaTable(building());
  assert.deepEqual(
    table.rooms.map((r) => [r.number, r.problem === null]),
    [
      ["4", true],
      ["A1", false],
      ["R-001", true],
      ["R-002", true],
      ["R-003", true],
      ["R-005", true],
      ["R-007", true],
    ],
  );
  assert.match(table.rooms.find((r) => r.number === "A1")!.problem!, /Raumnummer/);
  // A room without a name is listed as „Raum“ (R5): the reader needs a description.
  assert.equal(table.rooms.find((r) => r.number === "R-007")!.sheetName, "Raum");
  assert.deepEqual(table.rows.find((row) => row[0] === "R-007")!.slice(0, 2), ["R-007", "Raum"]);
  // The sum is the sum of the rooms in the sheet.
  const listed = table.rooms.filter((r) => r.problem === null);
  assert.equal(
    table.total,
    Math.round(listed.reduce((sum, r) => sum + r.sheet.area, 0) * 10000) / 10000,
  );
  assert.equal(figure(7.1615), "7,1615");
  assert.equal(figure(12), "12,0000");
});

test("the sheet has the layout of the template", () => {
  const { rows } = roomAreaTable(building());
  assert.equal(rows[0]![0], "Berechnung der Wohnfläche");
  assert.deepEqual(rows[11], ["Nr.", "Raumbeschreibung", "Fläche [m²]"]);
  const at = rows.findIndex((row) => row[0] === "R-001");
  assert.deepEqual(rows.slice(at, at + 5), [
    ["R-001", "Heizraum", "7,1617"],
    ["Fläche"],
    ["1:", "1,6203 * 4,4200", "", "", "=", "7,1617"],
    ["Summe:", "", "", "", "", "7,1617"],
    ["Rundungskorrektur:", "", "", "", "", "0,0000"],
  ]);
  // The terrace: its lines, then the same lines as deduction with the share that does not count.
  const terrace = rows.findIndex((row) => row[0] === "R-003");
  assert.deepEqual(rows.slice(terrace, terrace + 8), [
    ["R-003", "Terrasse", "2,5490"],
    ["Fläche"],
    ["1:", "2,5300 * 4,0300", "", "", "=", "10,1959"],
    ["Summe:", "", "", "", "", "10,1959"],
    ["Schraffurabzug"],
    ["1:", "2,5300 * 4,0300", "", "", "=", "10,1959"],
    ["Summe (75%)", "", "", "", "", "7,6469"],
    ["Rundungskorrektur:", "", "", "", "", "0,0000"],
  ]);
  // A sloping wall: a rectangle and a triangle.
  const bay = rows.findIndex((row) => row[0] === "R-005");
  assert.deepEqual(
    rows
      .slice(bay + 2, bay + 4)
      .map((row) => row[1])
      .sort(),
    ["1,0000 * 4,0000 / 2", "2,0000 * 4,0000"],
  );
  assert.deepEqual(rows.at(-1), [
    "Summe Wohnfläche [m²]",
    "",
    figure(roomAreaTable(building()).total),
  ]);
  // Rooms the reader cannot take have no rows at all.
  assert.ok(!rows.some((row) => row[0] === "A1" || row[1] === "Flur"));
});

test("read back with the rules of the WoFlV program: every room, line and area", () => {
  const table = roomAreaTable(building());
  const read = readAreaRows(table.rows)!;
  const listed = table.rooms.filter((r) => r.problem === null);
  assert.deepEqual(
    read.map((r) => [r.number, r.name, r.area]),
    listed.map((r) => [r.number, r.sheetName, r.sheet.area]),
  );
  for (const [i, room] of read.entries()) {
    const sheet = listed[i]!.sheet;
    assert.equal(room.lines.filter((l) => !l.deduction).length, sheet.parts.length);
    assert.equal(
      room.lines.filter((l) => l.deduction).length,
      sheet.deductions.reduce((sum, d) => sum + d.parts.length, 0),
    );
    // Every line is a formula the program can show, and the plain lines give the gross area.
    for (const line of room.lines)
      assert.ok(Number.isFinite(lineValue(line.formula)), line.formula);
    const gross = room.lines
      .filter((l) => !l.deduction)
      .reduce((sum, l) => sum + lineValue(l.formula), 0);
    assert.ok(Math.abs(gross - sheet.gross) < 0.0005 * Math.max(1, sheet.parts.length));
  }
  // The terrace keeps its lines apart from its deduction.
  const terrace = read.find((r) => r.number === "R-003")!;
  assert.deepEqual(terrace.lines, [
    { formula: "2,5300 * 4,0300", deduction: false },
    { formula: "2,5300 * 4,0300", deduction: true },
  ]);
  // Without the head row nothing is read; figures in either notation are.
  assert.equal(readAreaRows(table.rows.slice(12)), null);
  assert.equal(lineValue("2,00 * 1,50 / 2"), 1.5);
  assert.ok(Math.abs(lineValue("3.5 * 4.2") - 14.7) < 1e-9);
  assert.ok(Number.isNaN(lineValue("Wohnen")));
});

/** A stored ZIP as its files; the sheet of an .xlsx as rows of text. */
function unzip(bytes: Uint8Array): Map<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const end = bytes.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  const files = new Map<string, string>();
  let at = view.getUint32(end + 16, true);
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    assert.equal(view.getUint32(at, true), 0x02014b50);
    assert.equal(view.getUint16(at + 10, true), 0, "stored, not compressed");
    const size = view.getUint32(at + 24, true),
      nameLength = view.getUint16(at + 28, true),
      local = view.getUint32(at + 42, true);
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
    assert.equal(view.getUint32(local, true), 0x04034b50);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    assert.equal(crc32(data), view.getUint32(at + 16, true), name);
    files.set(name, decoder.decode(data));
    at += 46 + nameLength;
  }
  return files;
}
const unescape = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
function sheetRows(files: Map<string, string>): string[][] {
  const strings = [
    ...files.get("xl/sharedStrings.xml")!.matchAll(/<si><t[^>]*>([\s\S]*?)<\/t><\/si>/g),
  ].map((m) => unescape(m[1]!));
  const rows: string[][] = [];
  for (const row of files
    .get("xl/worksheets/sheet1.xml")!
    .matchAll(/<row r="(\d+)">([\s\S]*?)<\/row>/g)) {
    const cells: string[] = [];
    for (const cell of row[2]!.matchAll(/<c r="([A-Z]+)\d+" t="s"><v>(\d+)<\/v><\/c>/g)) {
      let column = 0;
      for (const letter of cell[1]!) column = column * 26 + letter.charCodeAt(0) - 64;
      cells[column - 1] = strings[Number(cell[2])]!;
    }
    rows[Number(row[1]) - 1] = [...cells].map((c) => c ?? "");
  }
  return [...rows].map((r) => r ?? []);
}

test("the Excel file: a valid archive, the same bytes each time, the rows read back", () => {
  const table = roomAreaTable(building());
  const sheet = { name: "WoFlV", rows: table.rows, widths: AREA_TABLE_WIDTHS };
  const bytes = writeXlsx(sheet);
  assert.deepEqual(writeXlsx(sheet), bytes);
  // An .xlsx file starts like any ZIP archive.
  assert.deepEqual([...bytes.subarray(0, 4)], [0x50, 0x4b, 0x03, 0x04]);
  const files = unzip(bytes);
  assert.deepEqual([...files.keys()].sort(), [
    "[Content_Types].xml",
    "_rels/.rels",
    "xl/_rels/workbook.xml.rels",
    "xl/sharedStrings.xml",
    "xl/styles.xml",
    "xl/workbook.xml",
    "xl/worksheets/sheet1.xml",
  ]);
  assert.match(files.get("xl/workbook.xml")!, /<sheet name="WoFlV" sheetId="1" r:id="rId1"\/>/);
  // Every part is well-formed enough to have one root element that closes.
  for (const [name, text] of files) {
    const root = /<([A-Za-z]+)[ >]/.exec(text.replace(/^<\?xml[^>]*\?>\s*/, ""))![1]!;
    assert.ok(text.trimEnd().endsWith(`</${root}>`), name);
  }
  // What the file holds is the table, cell for cell (empty cells at the end of a row dropped).
  const trimmed = (rows: string[][]) =>
    rows.map((row) => {
      const cells = [...row];
      while (cells.length && !cells.at(-1)) cells.pop();
      return cells;
    });
  assert.deepEqual(trimmed(sheetRows(files)), trimmed(table.rows));
  // And the reader of the WoFlV program finds the same rooms in the file as in the table.
  assert.deepEqual(readAreaRows(sheetRows(files)), readAreaRows(table.rows));
});

test("text in cells survives: quotes, ampersands, umlauts, leading spaces; names are safe", () => {
  const rows = [
    ['gemäß "Verordnung" & <Anhang>', "  Küche / Bad  ", "Größe m²"],
    [],
    ["", "", "x"],
  ];
  const files = unzip(writeXlsx({ name: "A/B: [Test] * ?", rows }));
  assert.deepEqual(sheetRows(files), [rows[0], [], ["", "", "x"]]);
  assert.match(files.get("xl/workbook.xml")!, /<sheet name="A B {3}Test"/);
  assert.equal(columnName(0), "A");
  assert.equal(columnName(25), "Z");
  assert.equal(columnName(26), "AA");
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  // An empty sheet is still a file Excel opens.
  assert.ok(unzip(writeXlsx({ name: "", rows: [] })).has("xl/worksheets/sheet1.xml"));
});

// R3: the list proposes a file name, and shows the lines as the sheet states them.
test("the file name is the address of the project, then its name, without forbidden characters", () => {
  const p = createStandardProject("p", "eg", "og");
  const named = (projectInfo: Project["projectInfo"]) => areaTableFileName({ ...p, projectInfo });
  assert.equal(named(undefined), "NOVIKOV-Raumliste.xlsx");
  assert.equal(named({ name: "Haus Meier" }), "Haus Meier.xlsx");
  assert.equal(
    named({ name: "Haus Meier", address: "Musterweg 3d, 22179 Hamburg" }),
    "Musterweg 3d, 22179 Hamburg.xlsx",
  );
  assert.equal(named({ name: 'Bau: "Nord" / Süd?  A*B.' }), "Bau Nord Süd A B.xlsx");
  assert.equal(named({ name: "x".repeat(200) }), "x".repeat(120) + ".xlsx");
  assert.equal(named({ name: "..." }), "NOVIKOV-Raumliste.xlsx");
});

test("a line reads as in the sheet", () => {
  assert.equal(partLine({ a: 4, b: 5, half: false, area: 20 }), "4,0000 * 5,0000");
  assert.equal(partLine({ a: 2, b: 1.5, half: true, area: 1.5 }), "2,0000 * 1,5000 / 2");
});
