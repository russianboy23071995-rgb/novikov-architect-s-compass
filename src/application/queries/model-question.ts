import type { Project } from "../../domain/project/schema.ts";
import { standardLayerId } from "../../domain/layers/model.ts";
import { roomArea } from "../../domain/elements/room/model.ts";
import type { ElementTarget } from "../selection/target.ts";
import { quantitySchedule, type QuantityKind } from "../quantities/schedule.ts";

/**
 * Model questions by text or voice (docs/MODELLFRAGEN.md, L17): a bounded German grammar,
 * evaluated locally and deterministically over the quantity schedule (L16) and the rooms.
 * A query only; the model is never changed. Every answer names its way of measuring and the
 * counted elements, so it can be checked and selected.
 */

type Storey = Project["storeys"][number];
type Measure = "count" | "length" | "area" | "volume";
type FilterKey = "width" | "height" | "length" | "thickness" | "area";
type Filter = { key: FilterKey; op: ">" | "<"; value: number; text: string };

/** One kind that can be asked for: its words, plural, measures and comparisons. */
type KindDefinition = {
  key: string;
  label: string;
  pattern: RegExp;
  /** Measures with the schedule column they sum and their way of measuring. */
  measures: Partial<Record<Measure, { column: string; label: string; method: string }>>;
  filters: FilterKey[];
  /** IFC classes of free elements that would belong here (noted, not counted). */
  ifc?: string[];
};

const COUNT = { column: "", label: "Anzahl", method: "Stückzahl" };
const WALL_MEASURES: KindDefinition["measures"] = {
  count: COUNT,
  length: { column: "length", label: "Länge", method: "Achslänge der Wände" },
  area: {
    column: "net",
    label: "Fläche netto",
    method: "Achslänge × Höhe abzüglich Fenster und Türen",
  },
  volume: { column: "volume", label: "Volumen", method: "Nettofläche × Wandstärke" },
};
const WALL_FILTERS: FilterKey[] = ["thickness", "length", "height"];

const KINDS: KindDefinition[] = [
  {
    key: "roofWindows",
    label: "Dachflächenfenster",
    pattern: /dach(?:flächen)?fenster/u,
    measures: { count: COUNT },
    filters: [],
  },
  {
    key: "exteriorWalls",
    label: "Außenwände",
    pattern: /au(?:ß|ss)enw[aä]nd/u,
    measures: WALL_MEASURES,
    filters: WALL_FILTERS,
    ifc: ["IfcWall", "IfcWallStandardCase"],
  },
  {
    key: "interiorWalls",
    label: "Innenwände",
    pattern: /innenw[aä]nd/u,
    measures: WALL_MEASURES,
    filters: WALL_FILTERS,
    ifc: ["IfcWall", "IfcWallStandardCase"],
  },
  {
    key: "walls",
    label: "Wände",
    pattern: /(?<![\p{L}])w[aä]nd|ma(?:u|ü)er/u,
    measures: WALL_MEASURES,
    filters: WALL_FILTERS,
    ifc: ["IfcWall", "IfcWallStandardCase"],
  },
  {
    key: "windows",
    label: "Fenster",
    pattern: /fenster/u,
    measures: {
      count: COUNT,
      area: { column: "area", label: "Fläche", method: "Rohbaubreite × Rohbauhöhe" },
    },
    filters: ["width", "height", "area"],
    ifc: ["IfcWindow"],
  },
  {
    key: "doors",
    label: "Türen",
    pattern: /(?<![\p{L}])t(?:ü|ue)r/u,
    measures: {
      count: COUNT,
      area: { column: "area", label: "Fläche", method: "Rohbaubreite × Rohbauhöhe" },
    },
    filters: ["width", "height", "area"],
    ifc: ["IfcDoor"],
  },
  {
    key: "columns",
    label: "Stützen",
    pattern: /st(?:ü|ue)tze|säule|pfeiler/u,
    measures: {
      count: COUNT,
      volume: { column: "volume", label: "Volumen", method: "Querschnittsfläche × Höhe" },
    },
    filters: ["height"],
    ifc: ["IfcColumn"],
  },
  {
    key: "slabs",
    label: "Decken",
    pattern: /(?<![\p{L}])decke|bodenplatte/u,
    measures: {
      count: COUNT,
      area: {
        column: "area",
        label: "Fläche",
        method: "Grundfläche des Umrisses ohne Deckendurchbrüche",
      },
      volume: { column: "volume", label: "Volumen", method: "Deckenfläche × Dicke" },
    },
    filters: ["thickness", "area"],
    ifc: ["IfcSlab"],
  },
  {
    key: "roofs",
    label: "Dächer",
    pattern: /(?<![\p{L}])d(?:a|ä)ch(?:er|s|es|fläche\p{L}*)?(?![\p{L}])/u,
    measures: {
      count: COUNT,
      area: { column: "area", label: "Dachfläche", method: "geneigte Oberseite der Dächer" },
      volume: { column: "volume", label: "Volumen", method: "Volumen der Dachkörper" },
    },
    filters: ["thickness", "area"],
    ifc: ["IfcRoof"],
  },
  {
    key: "stairs",
    label: "Treppen",
    pattern: /treppe/u,
    measures: {
      count: COUNT,
      volume: { column: "volume", label: "Volumen", method: "Volumen von Läufen und Podesten" },
    },
    filters: ["width"],
    ifc: ["IfcStair", "IfcStairFlight"],
  },
  {
    key: "rooms",
    label: "Räume",
    pattern: /(?<![\p{L}])r(?:ä|a)um(?:e|en|es)?(?![\p{L}])|zimmer|wohnfläche|raumfläche/u,
    measures: {
      count: COUNT,
      area: {
        column: "area",
        label: "Fläche",
        method: "Grundfläche der Raumpolygone, keine Wohnfläche nach WoFlV",
      },
    },
    filters: ["area"],
  },
  {
    key: "freeElements",
    label: "Freie Bauteile",
    pattern: /freie?[sn]?\s+bauteil/u,
    measures: { count: COUNT },
    filters: [],
  },
  {
    key: "railings",
    label: "Geländer",
    pattern: /geländer/u,
    measures: { count: COUNT },
    filters: [],
  },
  {
    key: "objects",
    label: "Objekte",
    pattern: /objekt|möbel/u,
    measures: { count: COUNT },
    filters: [],
  },
  {
    key: "storeys",
    label: "Geschosse",
    pattern:
      /(?<![\p{L}])(?:geschosse|geschossen|etagen|stockwerke)(?![\p{L}])|wie\s*viele\s+geschoss/u,
    measures: { count: COUNT },
    filters: [],
  },
];

const MEASURE_UNITS: Record<Measure, { unit: string; digits: number }> = {
  count: { unit: "", digits: 0 },
  length: { unit: "m", digits: 2 },
  area: { unit: "m²", digits: 2 },
  volume: { unit: "m³", digits: 3 },
};

const FILTER_WORDS: Record<string, { key: FilterKey; op: ">" | "<"; label: string }> = {
  breiter: { key: "width", op: ">", label: "Breite" },
  schmaler: { key: "width", op: "<", label: "Breite" },
  höher: { key: "height", op: ">", label: "Höhe" },
  niedriger: { key: "height", op: "<", label: "Höhe" },
  länger: { key: "length", op: ">", label: "Länge" },
  kürzer: { key: "length", op: "<", label: "Länge" },
  dicker: { key: "thickness", op: ">", label: "Stärke" },
  stärker: { key: "thickness", op: ">", label: "Stärke" },
  dünner: { key: "thickness", op: "<", label: "Stärke" },
  größer: { key: "area", op: ">", label: "Fläche" },
  kleiner: { key: "area", op: "<", label: "Fläche" },
};
const FILTER_PATTERN = new RegExp(
  `(${Object.keys(FILTER_WORDS).join("|")})\\s+als\\s+(\\d+(?:[.,]\\d+)?)\\s*(mm|cm|m²|m2|qm|m)?`,
  "gu",
);

export const MODEL_QUESTION_EXAMPLES = [
  "Wie viele Fenster hat das OG?",
  "Wie lang sind die Außenwände im EG?",
  "Wie groß ist die Raumfläche im Erdgeschoss?",
  "Wie viele Türen sind breiter als 90 cm?",
  "Volumen der Decken?",
] as const;

/**
 * Machine-readable catalogue of what can be asked (A11, Q4): kinds, their measures and
 * comparisons, units and examples. The bar shows its examples; a later AI provider can read
 * it instead of guessing.
 */
export const MODEL_QUESTION_CATALOG = {
  kinds: KINDS.map((k) => ({
    key: k.key,
    label: k.label,
    measures: Object.entries(k.measures).map(([measure, m]) => ({
      measure: measure as Measure,
      label: m.label,
      unit: MEASURE_UNITS[measure as Measure].unit,
      method: m.method,
    })),
    filters: k.filters,
  })),
  filters: Object.entries(FILTER_WORDS).map(([word, f]) => ({ word, ...f })),
  storeys: "Geschossname oder Kurzform (EG, OG, UG, DG); ohne Angabe das ganze Projekt",
  examples: MODEL_QUESTION_EXAMPLES,
} as const;

export type ModelAnswer = {
  question: string;
  /** E.g. "Anzahl Fenster im OG". */
  title: string;
  amount: number;
  unit: string;
  /** Amount with unit, German decimals. */
  value: string;
  method: string;
  /** Per storey, when more than one storey is asked for. */
  perStorey: { storeyId: string; name: string; value: string }[];
  /** The counted elements, to select them. */
  targets: ElementTarget[];
  notes: string[];
};

const QUESTION_START =
  /^(?:wie|wieviel|welche[rsnm]?|was|gibt\s+es|zeig|liste|anzahl|summe|gesamt|zähl|zaehl|nenne|berechne|ermittle)(?![\p{L}])/u;

/** Whether text is a question to the model rather than a command for the selection. */
export function isModelQuestion(text: string): boolean {
  const t = text.trim().toLowerCase();
  return t.endsWith("?") || QUESTION_START.test(t);
}

const STOREY_ALIASES: [RegExp, string][] = [
  [/erdgeschoss\p{L}*/gu, "eg"],
  [/obergeschoss\p{L}*/gu, "og"],
  [/(?:untergeschoss|kellergeschoss|keller)\p{L}*/gu, "ug"],
  [/dachgeschoss\p{L}*/gu, "dg"],
  [/(?<![\p{L}])erste[nsmr]?(?![\p{L}])/gu, "1"],
  [/(?<![\p{L}])zweite[nsmr]?(?![\p{L}])/gu, "2"],
  [/(?<![\p{L}])dritte[nsmr]?(?![\p{L}])/gu, "3"],
];
const SHORT_STOREYS = new Set(["eg", "og", "ug", "dg"]);

function normalized(text: string) {
  let t = text.toLowerCase().replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü");
  // "ue" also stands in "steuer", "neue": only the words we look for are affected.
  t = t.replace(/aussen/g, "außen").replace(/gröss/g, "größ");
  for (const [pattern, short] of STOREY_ALIASES) t = t.replace(pattern, short);
  return t;
}
const tokens = (text: string): string[] => [...(text.match(/[\p{L}\p{N}]+/gu) ?? [])];

/** Storeys named in the question; none means the whole project. */
function askedStoreys(project: Project, text: string): Storey[] {
  const words = tokens(text);
  const used = new Set<number>();
  const found = new Set<Storey>();
  const named = project.storeys
    .map((storey) => ({ storey, words: tokens(normalized(storey.name)) }))
    .filter((s) => s.words.length > 0)
    .sort((a, b) => b.words.length - a.words.length);
  for (const { storey, words: name } of named)
    for (let i = 0; i + name.length <= words.length; i++)
      if (name.every((w, k) => words[i + k] === w && !used.has(i + k))) {
        found.add(storey);
        for (let k = 0; k < name.length; k++) used.add(i + k);
      }
  // "OG" for "1. Obergeschoss" when only one storey carries it.
  words.forEach((word, i) => {
    if (used.has(i) || !SHORT_STOREYS.has(word)) return;
    const owners = named.filter((s) => s.words.includes(word));
    if (owners.length === 1) {
      found.add(owners[0]!.storey);
      used.add(i);
      return;
    }
    const list = project.storeys.map((s) => s.name).join(", ");
    throw new Error(
      owners.length
        ? `„${word.toUpperCase()}“ ist mehrdeutig. Bitte das Geschoss genau nennen: ${list}.`
        : `Ein Geschoss „${word.toUpperCase()}“ gibt es im Projekt nicht. Vorhanden: ${list}.`,
    );
  });
  return project.storeys.filter((s) => found.has(s));
}

/** The storeys a sentence names, by name or short form (EG, OG, UG, DG); none when it names
 * none. Throws with the list of storeys for an unknown or ambiguous short form. */
export function storeysNamed(project: Project, text: string): Storey[] {
  return askedStoreys(project, normalized(text));
}

function readFilters(text: string): { filters: Filter[]; rest: string } {
  const filters: Filter[] = [];
  const rest = text.replace(FILTER_PATTERN, (_, word: string, number: string, unit?: string) => {
    const f = FILTER_WORDS[word]!;
    const n = Number(number.replace(",", "."));
    const area = f.key === "area";
    const value = unit === "cm" ? n / 100 : unit === "mm" ? n / 1000 : n;
    const shown = `${n.toLocaleString("de-DE")} ${unit === "cm" || unit === "mm" ? unit : area ? "m²" : "m"}`;
    filters.push({ key: f.key, op: f.op, value, text: `${f.label} ${f.op} ${shown}` });
    return " ";
  });
  return { filters, rest };
}

function readMeasure(text: string): Measure {
  if (/volumen|kubik|m³|m3(?![\p{N}])|rauminhalt/u.test(text)) return "volume";
  if (/fläche|quadratmeter|(?<![\p{L}])qm(?![\p{L}])|m²|m2(?![\p{N}])|wie\s+groß/u.test(text))
    return "area";
  if (/länge|wie\s+lang|laufmeter|(?<![\p{L}])lfm(?![\p{L}])/u.test(text)) return "length";
  return "count";
}

type Row = { storeyId: string; target: ElementTarget | null; cells: Record<string, unknown> };

const SCHEDULE_KINDS: Partial<Record<string, [QuantityKind, ElementTarget["kind"]]>> = {
  walls: ["walls", "wall"],
  exteriorWalls: ["walls", "wall"],
  interiorWalls: ["walls", "wall"],
  windows: ["windows", "window"],
  doors: ["doors", "door"],
  columns: ["columns", "column"],
  slabs: ["slabs", "slab"],
  roofs: ["roofs", "roof"],
  stairs: ["stairs", "stair"],
};
const LIST_KINDS: Partial<Record<string, ElementTarget["kind"]>> = {
  roofWindows: "roofWindow",
  freeElements: "freeElement",
  railings: "railing",
  objects: "object",
};
const FILTER_COLUMNS: Record<FilterKey, string> = {
  width: "width",
  height: "height",
  length: "length",
  thickness: "thickness",
  area: "area",
};

function rowsOf(project: Project, kind: KindDefinition): Row[] {
  const scheduled = SCHEDULE_KINDS[kind.key];
  if (scheduled) {
    const [list, target] = scheduled;
    let rows: Row[] = quantitySchedule(project)[list].groups.flatMap((g) =>
      g.rows.map((r) => ({
        storeyId: r.storeyId!,
        target: { kind: target, id: r.elementId! } as ElementTarget,
        cells: r.cells,
      })),
    );
    if (kind.key === "exteriorWalls" || kind.key === "interiorWalls") {
      const layer = standardLayerId(
        project.layers,
        kind.key === "exteriorWalls" ? "exterior-wall" : "interior-wall",
      );
      const layerOf = new Map(
        project.storeys.flatMap((s) => s.walls.map((w) => [w.id, w.layerId] as const)),
      );
      rows = rows.filter((r) => layer !== undefined && layerOf.get(r.target!.id) === layer);
    }
    return rows;
  }
  if (kind.key === "rooms")
    return project.storeys.flatMap((s) =>
      (s.rooms ?? []).map((room) => ({
        storeyId: s.id,
        target: { kind: "room", id: room.id } as ElementTarget,
        cells: { area: roomArea(room) },
      })),
    );
  if (kind.key === "storeys")
    return project.storeys.map((s) => ({ storeyId: s.id, target: null, cells: {} }));
  const list = LIST_KINDS[kind.key]!;
  return project.storeys.flatMap((s) =>
    (((s as Record<string, unknown>)[listName(list)] as { id: string }[] | undefined) ?? []).map(
      (e) => ({
        storeyId: s.id,
        target: { kind: list, id: e.id } as ElementTarget,
        cells: {},
      }),
    ),
  );
}
const listName = (kind: ElementTarget["kind"]) =>
  ({
    roofWindow: "roofWindows",
    freeElement: "freeElements",
    railing: "railings",
    object: "objects",
  })[kind as "roofWindow"];

const amountText = (amount: number, measure: Measure) => {
  const { unit, digits } = MEASURE_UNITS[measure];
  const n = (amount + Math.sign(amount) * 1e-9).toLocaleString("de-DE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return unit ? `${n} ${unit}` : n;
};

const help = () => `Beispiele: ${MODEL_QUESTION_EXAMPLES.slice(0, 3).join(" · ")}`;

/**
 * Answer a question about the model. Throws an Error with a German message and examples when
 * the question is not understood or asks for something the kind does not have.
 */
export function answerModelQuestion(project: Project, question: string): ModelAnswer {
  const text = normalized(question.trim());
  const storeys = askedStoreys(project, text);
  const { filters, rest } = readFilters(text);
  const kind = KINDS.find((k) => k.pattern.test(rest));
  if (!kind) throw new Error(`Frage nicht verstanden: Bauteil fehlt. ${help()}`);
  return answer(project, question, storeys, filters, rest, kind);
}

/** The elements a phrase names (L18): kind, storeys and comparisons as for questions. */
export type ModelElementSet = {
  kind: { key: string; label: string };
  storeyIds: string[];
  /** E.g. "im Erdgeschoss" or "im ganzen Projekt". */
  scope: string;
  /** E.g. " (Breite > 1 m)" or "". */
  filterText: string;
  /** With the schedule values (e.g. the resolved wall height) for showing "before". */
  elements: { storeyId: string; target: ElementTarget; cells: Record<string, unknown> }[];
  notes: string[];
};

/** The kind a phrase names, or null (L18: tells change commands from other text). */
export function phraseKind(phrase: string): { key: string; label: string } | null {
  const { rest } = readFilters(normalized(phrase.trim()));
  const kind = KINDS.find((k) => k.pattern.test(rest));
  return kind ? { key: kind.key, label: kind.label } : null;
}

/** Whether a phrase names a storey or a comparison, i.e. a set beyond the selection. */
export function phraseNamesSet(project: Project, phrase: string): boolean {
  const text = normalized(phrase.trim());
  if (readFilters(text).filters.length) return true;
  try {
    return askedStoreys(project, text).length > 0;
  } catch {
    // An unknown or ambiguous storey is still a named storey; the change explains it.
    return true;
  }
}

/**
 * The elements a phrase names, with the same words for kind, storey and comparison as a
 * question (docs/MODELLAENDERUNGEN.md). Throws with a German message when the kind is missing
 * or a comparison does not fit it. Never changes the model.
 */
export function modelElements(project: Project, phrase: string): ModelElementSet {
  const text = normalized(phrase.trim());
  const storeys = askedStoreys(project, text);
  const { filters, rest } = readFilters(text);
  const kind = KINDS.find((k) => k.pattern.test(rest));
  if (!kind) throw new Error("Bauteil fehlt.");
  if (kind.key === "storeys") throw new Error("Geschosse lassen sich so nicht ändern.");
  checkFilters(kind, filters);
  const notes: string[] = [];
  const rows = filteredRows(project, kind, storeys, filters, notes);
  return {
    kind: { key: kind.key, label: kind.label },
    storeyIds: storeys.map((s) => s.id),
    scope: scopeText(storeys, kind),
    filterText: filters.length ? ` (${filters.map((f) => f.text).join(", ")})` : "",
    elements: rows.flatMap((r) =>
      r.target ? [{ storeyId: r.storeyId, target: r.target, cells: r.cells }] : [],
    ),
    notes,
  };
}

function checkFilters(kind: KindDefinition, filters: Filter[]) {
  for (const f of filters)
    if (!kind.filters.includes(f.key))
      throw new Error(
        `${kind.label} lassen sich nicht nach ${f.text.split(" ")[0]} filtern${
          kind.filters.length
            ? `, nur nach ${kind.filters.map((k) => FILTER_LABELS[k]).join(", ")}`
            : ""
        }.`,
      );
}

function filteredRows(
  project: Project,
  kind: KindDefinition,
  storeys: Storey[],
  filters: Filter[],
  notes: string[],
): Row[] {
  const inScope = (r: Row) => !storeys.length || storeys.some((s) => s.id === r.storeyId);
  let rows = rowsOf(project, kind).filter(inScope);
  for (const f of filters) {
    const column = FILTER_COLUMNS[f.key];
    const missing = rows.filter((r) => typeof r.cells[column] !== "number").length;
    if (missing) notes.push(`${missing} ohne ${FILTER_LABELS[f.key]} nicht geprüft.`);
    rows = rows.filter((r) => {
      const v = r.cells[column];
      return typeof v === "number" && (f.op === ">" ? v > f.value + 1e-9 : v < f.value - 1e-9);
    });
  }
  return rows;
}

function scopeText(storeys: Storey[], kind: KindDefinition) {
  const names = storeys.map((s) => s.name);
  return names.length
    ? `im ${names.length > 1 ? `${names.slice(0, -1).join(", ")} und ${names.at(-1)}` : names[0]}`
    : kind.key === "storeys"
      ? "im Projekt"
      : "im ganzen Projekt";
}

function answer(
  project: Project,
  question: string,
  storeys: Storey[],
  filters: Filter[],
  rest: string,
  kind: KindDefinition,
): ModelAnswer {
  const measure = readMeasure(rest);
  if (measure !== "count" && !kind.measures[measure]) {
    const offered = Object.keys(kind.measures)
      .map((m) => (m === "count" ? "Anzahl" : (kind.measures[m as Measure]!.label ?? m)))
      .join(", ");
    throw new Error(`Für ${kind.label} kann ich angeben: ${offered}.`);
  }
  checkFilters(kind, filters);
  let definition = kind.measures[measure]!;
  if (kind.key === "roofs" && measure === "area" && /grundfläche/u.test(rest))
    definition = {
      column: "planArea",
      label: "Grundfläche",
      method: "Dachfläche in der Draufsicht",
    };
  if (
    measure === "area" &&
    (kind.key === "walls" || kind.key === "exteriorWalls" || kind.key === "interiorWalls") &&
    /brutto/u.test(rest)
  )
    definition = { column: "gross", label: "Fläche brutto", method: "Achslänge × Höhe" };
  if (kind.key === "storeys" && storeys.length)
    throw new Error("Bei der Frage nach Geschossen bitte kein Geschoss nennen.");

  const notes: string[] = [];
  const rows = filteredRows(project, kind, storeys, filters, notes);
  let counted = rows;
  if (measure !== "count") {
    counted = rows.filter((r) => typeof r.cells[definition.column] === "number");
    const missing = rows.length - counted.length;
    if (missing)
      notes.push(
        `${missing} ${kind.label} ohne ${definition.label} (Geschosshöhe unbekannt) nicht mitgezählt.`,
      );
  }
  const sum = (list: Row[]) =>
    measure === "count"
      ? list.length
      : list.reduce((t, r) => t + (r.cells[definition.column] as number), 0);
  const amount = sum(counted);

  if (kind.ifc) {
    const free = project.storeys
      .filter((s) => !storeys.length || storeys.includes(s))
      .flatMap((s) => s.freeElements ?? [])
      .filter((e) => kind.ifc!.includes(e.ifcType)).length;
    if (free)
      notes.push(
        `Dazu ${free} Freie${free === 1 ? "s" : ""} Bauteil${free === 1 ? "" : "e"} aus ${kind.ifc.join("/")}, nicht mitgezählt.`,
      );
  }

  const scope = scopeText(storeys, kind);
  const subject =
    measure === "count" ? `Anzahl ${kind.label}` : `${definition.label} der ${kind.label}`;
  const filterText = filters.length ? ` (${filters.map((f) => f.text).join(", ")})` : "";
  const shownStoreys = (storeys.length ? storeys : project.storeys).filter((s) =>
    counted.some((r) => r.storeyId === s.id),
  );
  const method = [
    measure === "count" ? COUNT.method : definition.method,
    kind.key === "exteriorWalls"
      ? "Außenwand = Wand auf der Ebene „Außenwand“"
      : kind.key === "interiorWalls"
        ? "Innenwand = Wand auf der Ebene „Innenwand“"
        : "",
    filters.length ? `nur ${filters.map((f) => f.text).join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("; ");
  return {
    question: question.trim(),
    title: `${subject} ${scope}${filterText}`,
    amount,
    unit: MEASURE_UNITS[measure].unit,
    value: amountText(amount, measure),
    method,
    perStorey:
      kind.key === "storeys" || shownStoreys.length < 2
        ? []
        : shownStoreys.map((s) => ({
            storeyId: s.id,
            name: s.name,
            value: amountText(sum(counted.filter((r) => r.storeyId === s.id)), measure),
          })),
    targets: counted.flatMap((r) => (r.target ? [r.target] : [])),
    notes,
  };
}

const FILTER_LABELS: Record<FilterKey, string> = {
  width: "Breite",
  height: "Höhe",
  length: "Länge",
  thickness: "Stärke",
  area: "Fläche",
};
