import type { Project } from "../../domain/project/schema.ts";
import { storeyAbove } from "../../domain/storeys/access.ts";
import { storeyCeilingSources } from "../../domain/elements/room/heights.ts";
import {
  roomAreaSheet,
  roomSimpleSheet,
  type AreaPart,
  type DeductionHatch,
  type RoomAreaSheet,
} from "./area-sheet.ts";
import { storeyAreaBlockers } from "./woflv.ts";

/**
 * Raumliste mit Rechenweg (docs/RAUMLISTE.md, R2): every room of the project with its area
 * schedule, and the same as the rows of the Excel sheet other CAD programs export. The reader
 * the sheet is made for looks at the first three columns:
 *
 *   A  key: „Nr.“, room number, „1:“, „Fläche“, „Schraffurabzug“, „Summe …“
 *   B  room name or the line `a * b`
 *   C  area of the room
 *
 * Columns E and F carry „=“ and the value of a line, as in the template.
 */

export type AreaTableRoom = {
  storeyId: string;
  storeyName: string;
  roomId: string;
  number: string;
  name: string;
  sheet: RoomAreaSheet;
  /** Why the reader could not take the room; such a room is left out of the sheet. */
  problem: string | null;
  /** The description in the sheet: the name, or „Raum“ for a room without one (R5). */
  sheetName: string;
};

export type AreaTable = {
  rooms: AreaTableRoom[];
  /** Sum of the areas of the rooms in the sheet. */
  total: number;
  rows: string[][];
};

/**
 * „woflv“: heights, kind of room, columns and stairs give the deductions (R1). „simple“: only
 * hatches marked „Abziehen von Raumfläche“ do (R6).
 */
export type AreaTableMode = "woflv" | "simple";

/** Description of a room without a name in the sheet. */
export const UNNAMED_ROOM = "Raum";

/** A room number the reader takes for one: R-001, E-02, or one to four digits. */
export const READABLE_NUMBER = /^(?:[RE]-\d+|\d{1,4})$/i;

/** 7.1615 → „7,1615“: four decimals with a comma, as text. */
export const figure = (value: number) => value.toFixed(4).replace(".", ",");
/** A line as the sheet states it: „4,0000 * 5,0000“, „2,0000 * 1,5000 / 2“. */
export const partLine = (part: Pick<AreaPart, "a" | "b" | "half" | "area">) =>
  `${figure(part.a)} * ${figure(part.b)}${part.half ? " / 2" : ""}`;
const round4 = (value: number) => Math.round(value * 10000) / 10000;

/** Rows of one room: its head, the lines, the sums, the deductions, the rounding correction. */
function roomRows(room: AreaTableRoom): string[][] {
  const { sheet } = room;
  const lines = (parts: readonly AreaPart[]) =>
    parts.map((part, i) => [`${i + 1}:`, partLine(part), "", "", "=", figure(part.area)]);
  const sum = (label: string, value: number) => [label, "", "", "", "", figure(value)];
  const rows = [
    [room.number, room.sheetName, figure(sheet.area)],
    ["Fläche"],
    ...lines(sheet.parts),
    sum("Summe:", sheet.sum),
  ];
  for (const deduction of sheet.deductions)
    rows.push(
      ["Schraffurabzug"],
      ...lines(deduction.parts),
      sum(`Summe (${deduction.percent.toLocaleString("de-DE")}%)`, deduction.sum),
    );
  rows.push(sum("Rundungskorrektur:", sheet.correction));
  return rows;
}

/**
 * Every room of the project, storey by storey and by number, with its schedule; and the sheet.
 * A room the reader could not take (number in another form; only in states from before R5) is
 * listed with the reason and left out of the sheet: its lines would otherwise be read as lines
 * of the room before it.
 */
export function roomAreaTable(project: Project, mode: AreaTableMode = "woflv"): AreaTable {
  const rooms: AreaTableRoom[] = project.storeys.flatMap((storey) => {
    if (!storey.rooms?.length) return [];
    const sources = storeyCeilingSources(storey, storeyAbove(project, storey.id));
    const blockers = storeyAreaBlockers(storey);
    const hatches: DeductionHatch[] = (storey.hatches ?? []).flatMap((hatch) =>
      hatch.areaDeduction ? [{ points: hatch.points, ...hatch.areaDeduction }] : [],
    );
    return [...storey.rooms]
      .sort((a, b) => a.number.localeCompare(b.number, "de", { numeric: true }))
      .map((room): AreaTableRoom => {
        const number = room.number.trim(),
          name = room.name.trim();
        return {
          storeyId: storey.id,
          storeyName: storey.name,
          roomId: room.id,
          number,
          name,
          sheet:
            mode === "simple"
              ? roomSimpleSheet(room, hatches)
              : roomAreaSheet(room, sources, blockers),
          problem: READABLE_NUMBER.test(number)
            ? null
            : "Die Raumnummer hat nicht die Form R-001 oder 1 bis 4 Ziffern.",
          // The reader needs a description: a room without a name is listed as „Raum“.
          sheetName: name || UNNAMED_ROOM,
        };
      });
  });
  const listed = rooms.filter((room) => room.problem === null);
  const total = round4(listed.reduce((sum, room) => sum + room.sheet.area, 0));
  const info = project.projectInfo;
  const rows: string[][] = [
    ["Berechnung der Wohnfläche"],
    [
      mode === "simple"
        ? "vereinfacht: Grundflächen der Räume, Abzüge nach gekennzeichneten Schraffuren"
        : 'gemäß "Verordnung zur Berechnung der Wohnfläche" vom 01.01.2004 (WoFlV)',
    ],
    ["1. Bauvorhaben"],
    [info?.name ?? "", "", "", info?.address ?? ""],
    ["2. Beauftragung durch"],
    [info?.client ?? ""],
    ["3. Planung durch"],
    [info?.author ?? ""],
    ["4. Bezeichnung der Wohnung"],
    [""],
    ["5. Berechnung (basierend auf einem CAD-Modell)"],
    ["Nr.", "Raumbeschreibung", "Fläche [m²]"],
    [""],
    ...listed.flatMap(roomRows),
    ["Summe Wohnfläche [m²]", "", figure(total)],
  ];
  return { rooms, total, rows };
}

/**
 * File name the export proposes (R3). The reader takes the name of the file as the address of
 * the object, so the address of the project comes first, then its name. The simplified list adds
 * „ (vereinfacht)“, the file for the WoFlV program ends in „.woflv.json“
 * (docs/WOFLV_SCHNITTSTELLE.md, WS6).
 */
export function areaTableFileName(
  project: Project,
  options: { mode?: AreaTableMode; extension?: ".xlsx" | ".woflv.json" } = {},
): string {
  const info = project.projectInfo;
  const base = (info?.address ?? info?.name ?? "")
    // Characters a file name on Windows cannot carry, and control characters.
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)
    .replace(/[. ]+$/, "");
  const simple = options.mode === "simple" ? " (vereinfacht)" : "";
  return `${base || "NOVIKOV-Raumliste"}${simple}${options.extension ?? ".xlsx"}`;
}

/** Column widths of the template, in characters. */
export const AREA_TABLE_WIDTHS = [18, 30.7, 12, 3, 3, 12] as const;
