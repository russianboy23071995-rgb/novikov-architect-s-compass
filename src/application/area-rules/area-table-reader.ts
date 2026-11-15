/**
 * The reading rules of the WoFlV program the sheet is made for (docs/RAUMLISTE.md), as the user
 * described them on 14.11.2026. NOVIKOV reads its own sheet back with them: what this reader
 * finds is what that program will find. It looks at the first three columns only.
 */

export type ReadLine = { formula: string; deduction: boolean };
export type ReadRoom = { number: string; name: string; area: number; lines: ReadLine[] };

const text = (cell: string | null | undefined) => (cell ?? "").trim();
/** „7,1615“ or „7.1615“ as a number; NaN when it is none. */
const number = (cell: string) => {
  const value = cell.replace(/\s/g, "");
  return Number(value.includes(",") ? value.replace(/\./g, "").replace(",", ".") : value);
};
const ROOM = /^(?:[RE]-\d+|\d{1,4}$)/i;
const LINE = /^\d+:$/;
const END = /Summe Wohnfläche|Summe Nutzfläche|Wohnungen in dem/;

/** The rooms of one sheet; null when the head row „Nr. | Raumbeschreibung“ is not found. */
export function readAreaRows(
  rows: readonly (readonly (string | null | undefined)[])[],
): ReadRoom[] | null {
  const head = rows
    .slice(0, 40)
    .findIndex(
      (row) =>
        text(row[0]).replace(/\./g, "").toLowerCase() === "nr" &&
        text(row[1]).toLowerCase().includes("raumbeschreibung"),
    );
  if (head < 0) return null;
  const rooms: ReadRoom[] = [];
  let deduction = false;
  for (const row of rows.slice(head + 1)) {
    const [a, b, c] = [text(row[0]), text(row[1]), text(row[2])];
    if (END.test(a)) break;
    if (/^(?:Summe|Rundungskorrektur)/.test(a)) continue;
    if (a === "Schraffurabzug") deduction = true;
    else if (a === "Fläche") deduction = false;
    else if (LINE.test(a)) {
      if (b && rooms.length) rooms.at(-1)!.lines.push({ formula: b, deduction });
    } else if (ROOM.test(a) && b) {
      rooms.push({ number: a, name: b, area: number(c), lines: [] });
      deduction = false;
    }
  }
  return rooms;
}

/** The value of a line: `a * b` or `a * b / 2`, figures with a comma. NaN for anything else. */
export function lineValue(formula: string): number {
  const match = /^\s*([\d.,]+)\s*\*\s*([\d.,]+)\s*(?:\/\s*([\d.,]+)\s*)?$/.exec(formula);
  if (!match) return NaN;
  return (number(match[1]!) * number(match[2]!)) / (match[3] ? number(match[3]) : 1);
}
