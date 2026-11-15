/**
 * A plain Excel file (docs/RAUMLISTE.md, R2): one sheet of text cells, written without any
 * package. An .xlsx file is a ZIP archive of XML parts; the parts are stored uncompressed, which
 * every reader accepts and keeps the writer small and its output the same on every run.
 */

export type XlsxSheet = {
  name: string;
  /** Rows of cells; null or "" leaves a cell out. All cells are text, like the template. */
  rows: readonly (readonly (string | null)[])[];
  /** Column widths in characters, first column first. */
  widths?: readonly number[];
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Text for XML: the five entities; characters XML 1.0 does not allow are dropped. */
const xml = (text: string) =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** Column letters: 0 → A, 25 → Z, 26 → AA. */
export function columnName(index: number): string {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

/** A sheet name Excel accepts: no \ / ? * [ ] :, at most 31 characters, never empty. */
const sheetName = (name: string) =>
  name
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 31) || "Tabelle1";

const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELS = "http://schemas.openxmlformats.org/package/2006/relationships";
const DOC = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

function parts(sheet: XlsxSheet): [string, string][] {
  // Shared strings: every different text once, cells point at it.
  const strings: string[] = [];
  const index = new Map<string, number>();
  const ref = (text: string) => {
    let at = index.get(text);
    if (at === undefined) {
      at = strings.length;
      strings.push(text);
      index.set(text, at);
    }
    return at;
  };
  let cells = 0;
  const rows = sheet.rows
    .map((row, r) => {
      const filled = row
        .map((cell, c) =>
          cell === null || cell === ""
            ? ""
            : (cells++, `<c r="${columnName(c)}${r + 1}" t="s"><v>${ref(cell)}</v></c>`),
        )
        .join("");
      return filled ? `<row r="${r + 1}">${filled}</row>` : "";
    })
    .join("");
  const widest = Math.max(1, ...sheet.rows.map((row) => row.length));
  const cols = sheet.widths?.length
    ? `<cols>${sheet.widths
        .map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`)
        .join("")}</cols>`
    : "";
  return [
    [
      "[Content_Types].xml",
      `${HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
        "</Types>",
    ],
    [
      "_rels/.rels",
      `${HEADER}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${DOC}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${HEADER}<workbook xmlns="${MAIN}" xmlns:r="${DOC}"><sheets><sheet name="${xml(sheetName(sheet.name))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${HEADER}<Relationships xmlns="${RELS}">` +
        `<Relationship Id="rId1" Type="${DOC}/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="${DOC}/styles" Target="styles.xml"/>` +
        `<Relationship Id="rId3" Type="${DOC}/sharedStrings" Target="sharedStrings.xml"/>` +
        "</Relationships>",
    ],
    [
      "xl/styles.xml",
      `${HEADER}<styleSheet xmlns="${MAIN}">` +
        '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>' +
        "</styleSheet>",
    ],
    [
      "xl/sharedStrings.xml",
      `${HEADER}<sst xmlns="${MAIN}" count="${cells}" uniqueCount="${strings.length}">${strings
        .map((text) => `<si><t xml:space="preserve">${xml(text)}</t></si>`)
        .join("")}</sst>`,
    ],
    [
      "xl/worksheets/sheet1.xml",
      `${HEADER}<worksheet xmlns="${MAIN}"><dimension ref="A1:${columnName(widest - 1)}${Math.max(1, sheet.rows.length)}"/>${cols}<sheetData>${rows}</sheetData></worksheet>`,
    ],
  ];
}

/** The file as bytes. The same sheet gives the same bytes: no clock, no random ids. */
export function writeXlsx(sheet: XlsxSheet): Uint8Array {
  const encoder = new TextEncoder();
  const files = parts(sheet).map(([name, text]) => {
    const data = encoder.encode(text);
    return { name: encoder.encode(name), data, crc: crc32(data) };
  });
  const size =
    files.reduce((sum, f) => sum + 30 + f.name.length + f.data.length + 46 + f.name.length, 0) + 22;
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  let at = 0;
  const u16 = (value: number) => (view.setUint16(at, value, true), (at += 2));
  const u32 = (value: number) => (view.setUint32(at, value >>> 0, true), (at += 4));
  const bytes = (data: Uint8Array) => (out.set(data, at), (at += data.length));
  // 1 January 1980, the first day a ZIP entry can carry.
  const DATE = 0x21;
  const offsets: number[] = [];
  for (const file of files) {
    offsets.push(at);
    u32(0x04034b50);
    u16(20); // version needed
    u16(0x0800); // names are UTF-8
    u16(0); // stored
    u16(0);
    u16(DATE);
    u32(file.crc);
    u32(file.data.length);
    u32(file.data.length);
    u16(file.name.length);
    u16(0);
    bytes(file.name);
    bytes(file.data);
  }
  const directory = at;
  files.forEach((file, i) => {
    u32(0x02014b50);
    u16(20); // made by
    u16(20); // version needed
    u16(0x0800);
    u16(0);
    u16(0);
    u16(DATE);
    u32(file.crc);
    u32(file.data.length);
    u32(file.data.length);
    u16(file.name.length);
    u16(0); // extra
    u16(0); // comment
    u16(0); // disk
    u16(0); // internal attributes
    u32(0); // external attributes
    u32(offsets[i]!);
    bytes(file.name);
  });
  const directorySize = at - directory;
  u32(0x06054b50);
  u16(0);
  u16(0);
  u16(files.length);
  u16(files.length);
  u32(directorySize);
  u32(directory);
  u16(0);
  return out;
}
