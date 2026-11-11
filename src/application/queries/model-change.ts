import type { Project } from "../../domain/project/schema.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { snapshotWithWorkingStorey, validateLike } from "../../domain/project/owned-snapshot.ts";
import { resolveStoreyLevels } from "../../domain/storeys/heights.ts";
import { openingLabel } from "../../domain/elements/wall/opening-marks.ts";
import {
  changedOpeningIds,
  openingOverlapHint,
} from "../../domain/elements/wall/opening-overlaps.ts";
import type { ElementTarget } from "../selection/target.ts";
import { isLayerVisible, type LayerVisibilityPolicy } from "../layers/visibility.ts";
import { previewDeleteSelection } from "../elements/delete.ts";
import { CommandError, toCommandError, type CommandErrorCode } from "../commands/errors.ts";
import { catalogResult } from "../commands/run.ts";
import {
  isModelQuestion,
  modelElements,
  phraseKind,
  phraseNamesSet,
  type ModelElementSet,
} from "./model-question.ts";

/**
 * Controlled model changes by text or voice (docs/MODELLAENDERUNGEN.md, L18): the elements are
 * named with the words of the model questions (L17), the change is one value or "löschen".
 * Every element goes through the existing checked action of its kind, exactly as in its
 * properties. The change is all or nothing (docs/BEFEHLSSCHICHT.md, PR-B2, user decision
 * 10.11.2026): when an element does not fit, the preview lists it with its reason and
 * "Übernehmen" changes nothing; only the explicit choice "Nur die passenden übernehmen" applies
 * the elements that fit. Applied as one Undo step after an explicit click, never automatically.
 */

type Storey = Project["storeys"][number];
type Property = "width" | "height" | "sill" | "thickness" | "depth" | "diameter";

/** Most elements one change may touch; more must be narrowed by storey or comparison. */
export const MODEL_CHANGE_LIMIT = 500;

const PROPERTIES: { key: Property; label: string; pattern: RegExp; min: number }[] = [
  // Brüstung first: "Brüstungshöhe" is not the height of the window.
  { key: "sill", label: "Brüstung", pattern: /brüstung\p{L}*/u, min: 0 },
  { key: "width", label: "Breite", pattern: /\p{L}*breite?(?!\p{L})/u, min: 0 },
  {
    key: "height",
    label: "Höhe",
    pattern: /\p{L}*höhe(?!\p{L})|(?<!\p{L})hoch(?!\p{L})/u,
    min: 0,
  },
  {
    key: "thickness",
    label: "Stärke",
    pattern: /\p{L}*(?:stärke|dicke)(?!\p{L})|(?<!\p{L})(?:stark|dick)(?!\p{L})/u,
    min: 0,
  },
  { key: "depth", label: "Tiefe", pattern: /\p{L}*tiefe?(?!\p{L})/u, min: 0 },
  { key: "diameter", label: "Durchmesser", pattern: /\p{L}*durchmesser\p{L}*/u, min: 0 },
];
const PROPERTY_LABEL = Object.fromEntries(PROPERTIES.map((p) => [p.key, p.label])) as Record<
  Property,
  string
>;

/** Which values each kind takes; the same fields its properties window offers. */
const CHANGEABLE: Record<string, Property[]> = {
  walls: ["thickness", "height"],
  exteriorWalls: ["thickness", "height"],
  interiorWalls: ["thickness", "height"],
  windows: ["width", "height", "sill"],
  doors: ["width", "height"],
  slabs: ["thickness"],
  columns: ["width", "depth", "diameter", "height"],
};

const SINGULAR: Record<ElementTarget["kind"], string> = {
  wall: "Wand",
  window: "Fenster",
  door: "Tür",
  column: "Stütze",
  slab: "Decke",
  roof: "Dach",
  stair: "Treppe",
  room: "Raum",
  railing: "Geländer",
  object: "Objekt",
  roofWindow: "Dachflächenfenster",
  freeElement: "Freies Bauteil",
} as Record<ElementTarget["kind"], string>;

export const MODEL_CHANGE_EXAMPLES = [
  "Alle Türen im UG auf 1 m Breite",
  "Außenwände im EG auf 36,5 cm Stärke",
  "Fenster im EG schmaler als 1 m auf 1,26 m Höhe",
  "Wandhöhe im OG auf 2,75 m",
  "Alle Innenwände im OG löschen",
] as const;

/** Machine-readable catalogue of the changes (A11): kinds, values, units and limits. */
export const MODEL_CHANGE_CATALOG = {
  kinds: Object.entries(CHANGEABLE).map(([kind, values]) => ({
    kind,
    values: values.map((v) => ({ value: v, label: PROPERTY_LABEL[v], unit: "m" })),
  })),
  units: ["mm", "cm", "m"],
  delete: "„löschen“ für jedes Bauteil außer Geschossen; Fenster und Türen gehen mit ihrer Wand",
  scope:
    "Bauteil, Geschoss und Vergleich wie bei den Modellfragen; mit Auswahl nur, wenn „alle“, ein Geschoss oder ein Vergleich genannt ist",
  limit: MODEL_CHANGE_LIMIT,
  apply:
    "nur nach Klick auf „Übernehmen“, ein Schritt im Verlauf; ganz oder gar nicht – passt ein Element nicht, nur über die ausdrückliche Wahl „Nur die passenden übernehmen“",
  examples: MODEL_CHANGE_EXAMPLES,
} as const;

export type ModelChangeItem = {
  target: ElementTarget;
  storeyId: string;
  label: string;
  /** E.g. "0,885 → 1 m" or "wird gelöscht". */
  change: string;
};

export type ModelChangePreview = {
  base: Project;
  visibility: LayerVisibilityPolicy | undefined;
  text: string;
  /** E.g. "Breite der Türen im UG auf 1 m". */
  title: string;
  items: ModelChangeItem[];
  perStorey: { storeyId: string; name: string; count: number }[];
  /** Elements that do not take the change, with the reason; the change is then not complete. */
  skipped: { label: string; reason: string; code: CommandErrorCode }[];
  /** Every named element takes the change: only then "Übernehmen" applies it. */
  complete: boolean;
  notes: string[];
  /** The changed elements, to show them. */
  targets: ElementTarget[];
  result: Project;
  summary: string;
};

const DELETE = /(?<!\p{L})(?:löschen|entfernen|lösche|entferne)(?!\p{L})/u;
const VALUE = /(?<!\p{L})auf\s+(-?\d+(?:[.,]\d+)?)\s*(mm|cm|m)?(?![\p{L}\p{N}²])/gu;
const SET_WORDS = /(?<!\p{L})(?:alle|allen|sämtliche[n]?|jede[nrs]?|ganze[nm]?)(?!\p{L})/u;

const lower = (text: string) =>
  text.trim().toLowerCase().replace(/ae/g, "ä").replace(/oe/g, "ö").replace(/ue/g, "ü");

/** Whether text is a change of named model elements (not a question, not "Auswahl …"). */
export function isModelChange(text: string): boolean {
  const t = lower(text);
  if (!t || isModelQuestion(text) || /^(?:auswahl|referenz)(?!\p{L})/u.test(t)) return false;
  if (!DELETE.test(t) && !new RegExp(VALUE.source, "u").test(t)) return false;
  return phraseKind(t) !== null;
}

/** Whether the change names a set beyond the selection: "alle", a storey or a comparison. */
export function changeNamesSet(project: Project, text: string): boolean {
  const t = lower(text);
  return SET_WORDS.test(t) || phraseNamesSet(project, t);
}

const format = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 3 });

const help = () => `Beispiele: ${MODEL_CHANGE_EXAMPLES.slice(0, 3).join(" · ")}`;

type Parsed =
  | { action: "delete"; phrase: string }
  | { action: "set"; phrase: string; property: Property; value: number; shown: string };

function parse(text: string): Parsed {
  let t = lower(text);
  const deleting = DELETE.test(t);
  const values = [...t.matchAll(VALUE)];
  if (deleting && values.length)
    throw new Error("Bitte entweder einen Wert setzen oder löschen, nicht beides.");
  if (deleting) return { action: "delete", phrase: t.replace(DELETE, " ") };
  if (values.length !== 1) throw new Error(`Bitte genau einen Wert mit „auf“ nennen. ${help()}`);
  const [whole, number, unit] = values[0]!;
  if (!unit) throw new Error("Bitte die Einheit nennen: mm, cm oder m.");
  const raw = Number(number!.replace(",", "."));
  const value = raw / { m: 1, cm: 100, mm: 1000 }[unit as "m" | "cm" | "mm"];
  t = t.replace(whole, " ");
  const found: Property[] = [];
  for (const p of PROPERTIES)
    if (p.pattern.test(t)) {
      found.push(p.key);
      // The word may also carry the kind ("Türbreite"): keep the kind, drop the value word.
      t = t.replace(p.pattern, (word) =>
        word.replace(
          /(?:brüstung\p{L}*|breite?|höhe|hoch|stärke|dicke|stark|dick|tiefe?|durchmesser\p{L}*)$/u,
          " ",
        ),
      );
    }
  if (found.length > 1)
    throw new Error(
      `Bitte nur einen Wert ändern, nicht ${found.map((p) => PROPERTY_LABEL[p]).join(" und ")}.`,
    );
  if (!Number.isFinite(value) || value < 0)
    throw new Error("Das Maß muss eine Zahl und darf nicht negativ sein.");
  if (value > 100) throw new Error("Das Maß ist größer als 100 m. Bitte die Einheit prüfen.");
  const shown = `${raw.toLocaleString("de-DE", { maximumFractionDigits: 3 })} ${unit}`;
  return { action: "set", phrase: t, property: found[0] as Property, value, shown };
}

type Change = { changes: Record<string, unknown>; before: number; note?: string };

/** The checked change for one element, or the reason it cannot take the value. */
function changeFor(
  storey: Storey,
  target: ElementTarget,
  cells: Record<string, unknown>,
  property: Property,
  value: number,
): Change | { skip: string } | "same" {
  const same = (before: number) => Math.abs(before - value) < 1e-9;
  if (property !== "sill" && value <= 0) return { skip: "Das Maß muss größer als null sein." };
  if (target.kind === "wall") {
    const wall = storey.walls.find((w) => w.id === target.id)!;
    if (property === "thickness") {
      if (same(wall.thickness)) return "same";
      if (wall.assemblyId)
        return { skip: "hat einen Wandaufbau; die Stärke kommt aus dem Aufbau." };
      return { changes: { thickness: value }, before: wall.thickness };
    }
    const shown = typeof cells["height"] === "number" ? (cells["height"] as number) : wall.height;
    if (same(shown) && !wall.topBinding) return "same";
    return {
      changes: { height: value },
      before: shown,
      ...(wall.topBinding ? { note: "binding" } : {}),
    };
  }
  if (target.kind === "window") {
    const w = storey.windows.find((o) => o.id === target.id)!;
    const key = property === "sill" ? "sillHeight" : (property as "width" | "height");
    return same(w[key]) ? "same" : { changes: { [key]: value }, before: w[key] };
  }
  if (target.kind === "door") {
    const d = (storey.doors ?? []).find((o) => o.id === target.id)!;
    const key = property as "width" | "height";
    return same(d[key]) ? "same" : { changes: { [key]: value }, before: d[key] };
  }
  if (target.kind === "slab") {
    const s = (storey.slabs ?? []).find((o) => o.id === target.id)!;
    return same(s.thickness) ? "same" : { changes: { thickness: value }, before: s.thickness };
  }
  if (target.kind === "column") {
    const c = (storey.columns ?? []).find((o) => o.id === target.id)!;
    if (property === "height") {
      const shown = typeof cells["height"] === "number" ? (cells["height"] as number) : c.height;
      if (c.height !== undefined && same(c.height)) return "same";
      return {
        changes: { height: value },
        before: shown ?? Number.NaN,
        ...(c.topBinding ? { note: "binding" } : {}),
      };
    }
    if (property === "diameter") {
      if (c.shape.kind !== "circle") return { skip: "ist rechteckig; bitte Breite oder Tiefe." };
      return same(c.shape.diameter)
        ? "same"
        : { changes: { shape: { ...c.shape, diameter: value } }, before: c.shape.diameter };
    }
    if (c.shape.kind !== "rectangle") return { skip: "ist rund; bitte Durchmesser." };
    const key = property as "width" | "depth";
    return same(c.shape[key])
      ? "same"
      : { changes: { shape: { ...c.shape, [key]: value } }, before: c.shape[key] };
  }
  return { skip: "lässt sich so nicht ändern." };
}

/** One element through the update command of its kind in the catalogue (docs/BEFEHLSSCHICHT.md,
 * PR-B3): the same rules and error codes as the properties, text and voice. */
function update(project: Project, target: ElementTarget, changes: Record<string, unknown>) {
  const { sillHeight, shape, ...rest } = changes as {
    sillHeight?: number;
    shape?:
      { kind: "circle"; diameter: number } | { kind: "rectangle"; width: number; depth: number };
  } & Record<string, unknown>;
  const params: Record<string, unknown> = { id: target.id, ...rest };
  if (sillHeight !== undefined) params["sill"] = sillHeight;
  if (shape?.kind === "circle") params["diameter"] = shape.diameter;
  if (shape?.kind === "rectangle")
    Object.assign(params, { width: shape.width, depth: shape.depth });
  if (!["wall", "window", "door", "slab", "column"].includes(target.kind))
    throw new CommandError("WERT_UNGUELTIG", "Bauteil lässt sich so nicht ändern.");
  return catalogResult(project, `${target.kind}.update`, params);
}

const reasonOf = (target: ElementTarget, error: unknown) => {
  const command = toCommandError(error, target.kind);
  return {
    reason: command.message.replace(/^Änderung nicht möglich: /u, ""),
    code: command.code,
  };
};

/** Short, stable name of an element in its storey list. */
function labelOf(storey: Storey, target: ElementTarget): string {
  if (target.kind === "window" || target.kind === "door") {
    const list = target.kind === "window" ? storey.windows : (storey.doors ?? []);
    // The position number when there is one, else the place in the storey list.
    const index = list.findIndex((o) => o.id === target.id);
    const opening = list[index];
    return `${SINGULAR[target.kind]} ${opening?.mark !== undefined ? openingLabel(opening) : index + 1}`;
  }
  const lists: Record<string, readonly { id: string }[] | undefined> = {
    wall: storey.walls,
    slab: storey.slabs,
    column: storey.columns,
    roof: storey.roofs,
    stair: storey.stairs,
    room: storey.rooms,
    railing: storey.railings,
    object: storey.objects,
    roofWindow: storey.roofWindows,
    freeElement: storey.freeElements,
  };
  const index = (lists[target.kind] ?? []).findIndex((e) => e.id === target.id);
  return `${SINGULAR[target.kind] ?? target.kind} ${index >= 0 ? index + 1 : target.id}`;
}

/**
 * Preview a change of named model elements. Throws with a German message and examples when
 * the text is not understood, names nothing or exceeds the limit; elements that cannot take
 * the value are listed with their reason and stay unchanged.
 */
export function previewModelChange(
  project: Project,
  visibility: LayerVisibilityPolicy | undefined,
  text: string,
): ModelChangePreview {
  const parsed = parse(text);
  let set: ModelElementSet;
  try {
    set = modelElements(project, parsed.phrase);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    throw new Error(
      message === "Bauteil fehlt."
        ? `Änderung nicht verstanden: Bauteil fehlt. ${help()}`
        : message,
    );
  }
  const kind = set.kind;
  if (parsed.action === "set") {
    const offered = CHANGEABLE[kind.key];
    if (!offered)
      throw new Error(
        `${kind.label} lassen sich per Text nur löschen. Werte ändern: Wände, Fenster, Türen, Decken, Stützen.`,
      );
    if (!parsed.property || !offered.includes(parsed.property))
      throw new Error(
        `Für ${kind.label} kann ich setzen: ${offered.map((p) => PROPERTY_LABEL[p]).join(", ")}. Zum Beispiel: ${kind.label} auf 1 m ${PROPERTY_LABEL[offered[0]!]}.`,
      );
  }
  const notes = [...set.notes];
  const hidden = set.elements.filter((e) => !isLayerVisible(project, visibility, e.target.id));
  if (hidden.length) notes.push(`${hidden.length} auf ausgeblendeten Ebenen bleiben unverändert.`);
  const elements = set.elements.filter((e) => isLayerVisible(project, visibility, e.target.id));
  if (!elements.length)
    throw new Error(
      `Keine ${kind.label} ${set.scope}${set.filterText} gefunden. Nichts zu ändern.`,
    );
  if (elements.length > MODEL_CHANGE_LIMIT)
    throw new Error(
      `${elements.length} ${kind.label} sind mehr als ${MODEL_CHANGE_LIMIT} auf einmal. Bitte nach Geschoss oder Vergleich einschränken.`,
    );

  const levels = resolveStoreyLevels(project.storeys, project.groundStoreyId);
  const items: ModelChangeItem[] = [];
  const skipped: ModelChangePreview["skipped"] = [];
  let unchanged = 0;
  let released = 0;
  let current = project;
  const overlaps: string[] = [];
  for (const storey of project.storeys) {
    const own = elements.filter((e) => e.storeyId === storey.id);
    if (!own.length) continue;
    if (levels.find((l) => l.storeyId === storey.id)?.elevation === null) {
      for (const e of own)
        skipped.push({
          label: `${storey.name}: ${labelOf(storey, e.target)}`,
          reason: "Geschosshöhe nicht festgelegt.",
          code: "GESCHOSS_OFFEN",
        });
      continue;
    }
    current = snapshotWithWorkingStorey(current, storey.id);
    const before = storeyOf(current);
    if (parsed.action === "delete") {
      const removed = previewDeleteSelection(
        current,
        own.map((e) => e.target),
        undefined,
      );
      current = removed.result;
      for (const e of own)
        items.push({
          target: e.target,
          storeyId: storey.id,
          label: labelOf(storey, e.target),
          change: "wird gelöscht",
        });
      // "n Elemente löschen; 2 Fenster/Türen der Wände werden mitgelöscht; …"
      const follow = removed.summary.split("; ").slice(1).join("; ");
      if (follow) notes.push(`${storey.name}: ${follow}`);
      continue;
    }
    for (const e of own) {
      const label = labelOf(storey, e.target);
      const change = changeFor(storeyOf(current), e.target, e.cells, parsed.property, parsed.value);
      if (change === "same") {
        unchanged++;
        continue;
      }
      if ("skip" in change) {
        skipped.push({
          label: `${storey.name}: ${label}`,
          reason: change.skip,
          code: "PASST_NICHT",
        });
        continue;
      }
      try {
        current = update(current, e.target, change.changes);
      } catch (error) {
        skipped.push({ label: `${storey.name}: ${label}`, ...reasonOf(e.target, error) });
        continue;
      }
      if (change.note === "binding") released++;
      items.push({
        target: e.target,
        storeyId: storey.id,
        label,
        change: `${Number.isFinite(change.before) ? format(change.before) : "gebunden"} → ${format(parsed.value)} m`,
      });
    }
    const after = storeyOf(current);
    const hint = openingOverlapHint(after, changedOpeningIds(before, after));
    if (hint) overlaps.push(`${storey.name}: ${hint}`);
  }
  if (unchanged)
    notes.push(
      `${unchanged} ${unchanged === 1 ? "hat" : "haben"} bereits ${parsed.action === "set" ? parsed.shown : ""}.`,
    );
  if (released)
    notes.push(
      `${released} ${released === 1 ? "verliert seine" : "verlieren ihre"} Geschossbindung und ${released === 1 ? "erhält" : "erhalten"} eine feste Höhe.`,
    );
  notes.push(...overlaps);
  if (!items.length)
    throw new Error(
      [
        `Nichts zu ändern bei ${kind.label} ${set.scope}${set.filterText}.`,
        ...skipped.slice(0, 3).map((s) => `${s.label}: ${s.reason}`),
        ...notes,
      ].join(" "),
    );
  // Back to the working storey the user had; the snapshot stays validated and owned.
  const restored: Record<string, unknown> = { ...current };
  if (project.workingStoreyId === undefined) delete restored["workingStoreyId"];
  else restored["workingStoreyId"] = project.workingStoreyId;
  const result = validateLike(current, restored);

  const title =
    parsed.action === "delete"
      ? `${kind.label} ${set.scope}${set.filterText} löschen`
      : `${PROPERTY_LABEL[parsed.property]} der ${kind.label} ${set.scope}${set.filterText} auf ${parsed.shown}`;
  const perStorey = project.storeys
    .map((s) => ({
      storeyId: s.id,
      name: s.name,
      count: items.filter((i) => i.storeyId === s.id).length,
    }))
    .filter((s) => s.count > 0);
  const count = `${items.length} ${items.length === 1 ? "Element" : "Elemente"}`;
  const verb = items.length === 1 ? "wird" : "werden";
  const summary = skipped.length
    ? `${title}: ${skipped.length} von ${items.length + skipped.length} ${kind.label} ${skipped.length === 1 ? "passt" : "passen"} nicht. Ganz oder gar nicht: Es ändert sich nichts, außer mit „Nur die passenden übernehmen“; ${count} ${items.length === 1 ? "ließe" : "ließen"} sich einzeln ändern.`
    : `${title}: ${count} ${verb} ${parsed.action === "delete" ? "gelöscht" : "geändert"}.`;
  const preview: ModelChangePreview = {
    base: project,
    visibility,
    text,
    title,
    items,
    perStorey,
    skipped,
    complete: skipped.length === 0,
    notes,
    targets: items.map((i) => i.target),
    result,
    summary,
  };
  issued.set(preview, { text, result });
  return preview;
}

// Previews this module produced, with the text and result it produced them for.
const issued = new WeakMap<ModelChangePreview, { text: string; result: Project }>();

/** Same model content: only the working storey (a view setting) may differ. */
function sameContent(a: Project, b: Project): boolean {
  if (a === b) return true;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.delete("workingStoreyId");
  for (const key of keys)
    if ((a as Record<string, unknown>)[key] !== (b as Record<string, unknown>)[key]) return false;
  return true;
}

/** A preview stays valid while the model and visibility are unchanged. Showing the elements
 * may switch the working storey; that is a view setting and keeps the preview. */
export function modelChangeIsCurrent(
  project: Project,
  visibility: LayerVisibilityPolicy | undefined,
  preview: ModelChangePreview,
): boolean {
  return sameContent(project, preview.base) && sameVisibility(visibility, preview.visibility);
}
/** Same hidden layers in the same scope; a new policy for a new snapshot is fine. */
function sameVisibility(
  a: LayerVisibilityPolicy | undefined,
  b: LayerVisibilityPolicy | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const [x, y] = [a.context, b.context];
  return (
    JSON.stringify(x.scope) === JSON.stringify(y.scope) &&
    x.hiddenLayerIds.length === y.hiddenLayerIds.length &&
    x.hiddenLayerIds.every((id) => y.hiddenLayerIds.includes(id))
  );
}

/** How much of a preview to apply: everything (the default), or explicitly only what fits. */
export type ModelChangeScope = "all" | "fitting";

/**
 * Apply a preview as one model state (one Undo step). All or nothing: with "all" a preview in
 * which an element does not fit is rejected and nothing changes; "fitting" is the user's explicit
 * choice to apply only the elements that fit. The own, unchanged result is used as is;
 * after a switch of the working storey the same text is checked again on the current model,
 * so the user's working storey stays. Anything else must be checked again.
 */
export function applyModelChange(
  project: Project,
  visibility: LayerVisibilityPolicy | undefined,
  preview: ModelChangePreview,
  scope: ModelChangeScope = "all",
): Project {
  if (!modelChangeIsCurrent(project, visibility, preview))
    throw new CommandError(
      "VERALTET",
      "Modell oder Sichtbarkeit geändert. Bitte Änderung erneut prüfen.",
    );
  if (scope === "all" && preview.skipped.length)
    throw new CommandError(
      "PASST_NICHT",
      [
        `Nichts geändert: ${preview.skipped.length} von ${preview.items.length + preview.skipped.length} passen nicht.`,
        ...preview.skipped.slice(0, 3).map((s) => `${s.label}: ${s.reason}`),
        preview.skipped.length > 3 ? `… und ${preview.skipped.length - 3} weitere.` : "",
        "Auswahl einschränken oder ausdrücklich nur die passenden übernehmen.",
      ]
        .filter(Boolean)
        .join(" "),
    );
  const own = issued.get(preview);
  if (project === preview.base && own && own.text === preview.text && own.result === preview.result)
    return own.result;
  const fresh = previewModelChange(project, visibility, preview.text);
  // Checked again: the same all-or-nothing rule holds for the fresh result.
  if (scope === "all" && fresh.skipped.length) return applyModelChange(project, visibility, fresh);
  return fresh.result;
}
