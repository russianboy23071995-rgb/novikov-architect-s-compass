import type { Point, Project } from "../../domain/project/schema.ts";
import { storeyOf } from "../../domain/storeys/access.ts";
import { ELEMENT_KINDS, storeyElements } from "../../domain/elements/registry.ts";
import { snapshotWithWorkingStorey, validateLike } from "../../domain/project/owned-snapshot.ts";
import type { ElementTarget } from "../selection/target.ts";
import type { LayerVisibilityPolicy } from "../layers/visibility.ts";
import { addWall, updateWall } from "../walls/actions.ts";
import { updateWindow } from "../windows/actions.ts";
import { updateDoor } from "../doors/actions.ts";
import { updateSlab } from "../slabs/actions.ts";
import { updateColumn } from "../columns/actions.ts";
import { addRoom } from "../rooms/actions.ts";
import { enclosedRoomOutline } from "../rooms/enclosure.ts";
import { previewDeleteSelection } from "../elements/delete.ts";
import { beginSelectionMove, previewSelectionMove } from "../selection/move.ts";
import { defaultDrawingWall } from "../drawing/actions.ts";
import { previewAutoDimensions } from "../dimensions/auto.ts";
import { CommandError, type CommandErrorCode } from "./errors.ts";

/**
 * Catalogue of the shared command layer (docs/BEFEHLSSCHICHT.md, Phase 3): every command has a
 * stable name, a German description, typed parameters with units, its target and the error codes
 * it can give. Each one runs the existing checked action of the model, so text, voice, the
 * properties, the mouse and later an AI get the same rules and the same result.
 */

export type ParameterType =
  /** A length in metres, finite. */
  | "length"
  /** A coordinate in metres in the plan of the storey. */
  | "coordinate"
  /** An element id. */
  | "element"
  /** A storey id. */
  | "storey"
  /** A list of elements ({ kind, id }). */
  | "targets"
  | "text";

export type ParameterSpec = {
  name: string;
  label: string;
  type: ParameterType;
  /** "m" for lengths and coordinates; none for ids and text. */
  unit?: "m";
  required: boolean;
  /** Lower limit; `exclusive` when the value must be larger. */
  min?: { value: number; exclusive: boolean };
  max?: number;
  /** The value used when the parameter is left out. */
  default?: number | string;
};

export type CommandValue = number | string | readonly ElementTarget[];
export type CommandParams = Readonly<Record<string, CommandValue | undefined>>;

export type CommandContext = {
  /** Layer visibility of the view: commands on a selection act on visible elements only. */
  visibility?: LayerVisibilityPolicy | undefined;
  /** New id for a created element, e.g. `wall-<uuid>`. */
  newId: (kind: string) => string;
};

export type CommandOutcome = {
  result: Project;
  summary: string;
  /** Elements the command created, in order. */
  created: ElementTarget[];
  /** What the user should know beside the result, e.g. what was left out. */
  notes?: string[];
  /** What the user can clear up, with the elements it is about ("Wände zeigen"). */
  hints?: CommandHint[];
  /** Lines the plan shows with the preview: what the command took as its basis. */
  marks?: CommandMark[];
};
export type CommandHint = { text: string; targets: ElementTarget[] };
export type CommandMark = {
  storeyId: string;
  a: Point;
  b: Point;
  /** The element the line belongs to. */
  target?: ElementTarget | undefined;
};

export type CommandSpec = {
  id: string;
  title: string;
  description: string;
  /** Element kind the command acts on or creates; "selection" for a list of elements. */
  target: ElementTarget["kind"] | "selection";
  effect: "create" | "change" | "delete" | "move";
  parameters: readonly ParameterSpec[];
  errors: readonly CommandErrorCode[];
  example: CommandParams;
  run: (project: Project, params: CommandParams, context: CommandContext) => CommandOutcome;
};

const METRE = { unit: "m" } as const;
const POSITIVE = { min: { value: 0, exclusive: true }, max: 100 } as const;
const length = (name: string, label: string, required = false): ParameterSpec => ({
  name,
  label,
  type: "length",
  ...METRE,
  required,
  ...POSITIVE,
});
const coordinate = (name: string, label: string): ParameterSpec => ({
  name,
  label,
  type: "coordinate",
  ...METRE,
  required: true,
  min: { value: -100000, exclusive: false },
  max: 100000,
});
const element = (label: string): ParameterSpec => ({
  name: "id",
  label,
  type: "element",
  required: true,
});
const storey: ParameterSpec = {
  name: "storey",
  label: "Geschoss (ohne Angabe das Arbeitsgeschoss)",
  type: "storey",
  required: false,
};

const UPDATE_ERRORS = ["ZIEL_FEHLT", "WERT_UNGUELTIG", "GESCHOSS_OFFEN", "PASST_NICHT"] as const;

type Storey = Project["storeys"][number];

/** The storey that holds the element; ZIEL_FEHLT when there is none. */
function storeyHolding(project: Project, target: ElementTarget): Storey {
  const found = project.storeys.find((s) =>
    storeyElements(s, target.kind).some((e: { id: string }) => e.id === target.id),
  );
  if (!found)
    throw new CommandError(
      "ZIEL_FEHLT",
      `${ELEMENT_LABEL[target.kind] ?? "Bauteil"} ${target.id} gibt es nicht.`,
      "id",
    );
  return found;
}

/**
 * Run an action of the working storey on another storey and return to the user's working
 * storey: the result is the same validated model as when the user had switched by hand.
 */
function onStorey(project: Project, storeyId: string, action: (p: Project) => Project): Project {
  if (!project.storeys.some((s) => s.id === storeyId))
    throw new CommandError("ZIEL_FEHLT", `Geschoss ${storeyId} gibt es nicht.`, "storey");
  if (storeyOf(project).id === storeyId) return action(project);
  const changed = action(snapshotWithWorkingStorey(project, storeyId));
  const restored: Record<string, unknown> = { ...changed };
  if (project.workingStoreyId === undefined) delete restored["workingStoreyId"];
  else restored["workingStoreyId"] = project.workingStoreyId;
  return validateLike(changed, restored);
}

const ELEMENT_LABEL: Partial<Record<ElementTarget["kind"], string>> = {
  wall: "Wand",
  window: "Fenster",
  door: "Tür",
  slab: "Decke",
  column: "Stütze",
  room: "Raum",
};

const num = (params: CommandParams, name: string) => params[name] as number | undefined;
const format = (n: number) => `${n.toLocaleString("de-DE", { maximumFractionDigits: 3 })} m`;

/** The given values of the listed parameters, as changes with the model's field names. */
function changesOf(params: CommandParams, fields: Record<string, string>) {
  const changes: Record<string, number> = {};
  for (const [parameter, field] of Object.entries(fields)) {
    const value = num(params, parameter);
    if (value !== undefined) changes[field] = value;
  }
  if (!Object.keys(changes).length)
    throw new CommandError(
      "PARAMETER_FEHLT",
      `Bitte mindestens einen Wert nennen: ${Object.keys(fields).join(", ")}.`,
    );
  return changes;
}

const changed = (changes: Record<string, number>, labels: Record<string, string>) =>
  Object.entries(changes)
    .map(([field, value]) => `${labels[field] ?? field} ${format(value)}`)
    .join(", ");

/** One "change" command for an element kind with its checked update action. */
function updateCommand(
  kind: "wall" | "window" | "door" | "slab",
  title: string,
  fields: Record<string, { field: string; label: string; zero?: true }>,
  update: (project: Project, id: string, changes: Record<string, number>) => Project,
  example: CommandParams,
): CommandSpec {
  const label = ELEMENT_LABEL[kind]!;
  return {
    id: `${kind}.update`,
    title,
    description: `Ändert Maße eines Bauteils (${label}) mit denselben Regeln wie die Eigenschaften. Nicht genannte Werte bleiben.`,
    target: kind,
    effect: "change",
    parameters: [
      element(label),
      ...Object.entries(fields).map(([name, f]) =>
        // The sill may be zero (floor-level window); every other measure must be positive.
        f.zero
          ? { ...length(name, f.label), min: { value: 0, exclusive: false } }
          : length(name, f.label),
      ),
    ],
    errors: UPDATE_ERRORS,
    example,
    run(project, params) {
      const target = { kind, id: params["id"] as string } as ElementTarget;
      const holder = storeyHolding(project, target);
      const changes = changesOf(
        params,
        Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, f.field])),
      );
      const result = onStorey(project, holder.id, (p) => update(p, target.id, changes));
      const labels = Object.fromEntries(Object.values(fields).map((f) => [f.field, f.label]));
      return {
        result,
        summary: `${label} (${holder.name}): ${changed(changes, labels)}.`,
        created: [],
      };
    },
  };
}

const COMMANDS: readonly CommandSpec[] = [
  {
    id: "wall.create",
    title: "Wand anlegen",
    description:
      "Legt eine gerade Wand von einem Punkt zu einem anderen an, Achse in der Mitte; Ecken und T-Anschlüsse an vorhandene Wände entstehen wie beim Zeichnen mit der Maus.",
    target: "wall",
    effect: "create",
    parameters: [
      storey,
      coordinate("startX", "Anfang X"),
      coordinate("startY", "Anfang Y"),
      coordinate("endX", "Ende X"),
      coordinate("endY", "Ende Y"),
      { ...length("thickness", "Stärke"), default: defaultDrawingWall.thickness },
      { ...length("height", "Höhe"), default: defaultDrawingWall.height },
    ],
    errors: ["ZIEL_FEHLT", "PARAMETER_FEHLT", "WERT_UNGUELTIG", "GESCHOSS_OFFEN", "PASST_NICHT"],
    example: { startX: 0, startY: 0, endX: 5, endY: 0, thickness: 0.24 },
    run(project, params, context) {
      const start: Point = { x: num(params, "startX")!, y: num(params, "startY")! };
      const end: Point = { x: num(params, "endX")!, y: num(params, "endY")! };
      const wallLength = Math.hypot(end.x - start.x, end.y - start.y);
      if (wallLength < 0.01)
        throw new CommandError(
          "WERT_UNGUELTIG",
          "Anfang und Ende der Wand müssen mindestens 1 cm auseinander liegen.",
          "endX",
        );
      const thickness = num(params, "thickness")!;
      const height = num(params, "height")!;
      const id = context.newId("wall");
      const storeyId = (params["storey"] as string | undefined) ?? storeyOf(project).id;
      const result = onStorey(project, storeyId, (p) =>
        addWall(p, { id, start, end, thickness, height, bodyOffset: thickness / 2 }),
      );
      const name = result.storeys.find((s) => s.id === storeyId)!.name;
      return {
        result,
        summary: `Wand (${name}) von (${start.x}; ${start.y}) nach (${end.x}; ${end.y}): Länge ${format(wallLength)}, Stärke ${format(thickness)}, Höhe ${format(height)}.`,
        created: [{ kind: "wall", id }],
      };
    },
  },
  {
    id: "room.create",
    title: "Raum anlegen",
    description:
      "Legt einen Raum in dem von Wänden umschlossenen Bereich an, der den Punkt enthält, wie ein Klick mit dem Raumwerkzeug. Ohne Nummer die nächste freie R-Nummer.",
    target: "room",
    effect: "create",
    parameters: [
      storey,
      coordinate("x", "Punkt im Raum X"),
      coordinate("y", "Punkt im Raum Y"),
      { name: "name", label: "Raumname", type: "text", required: false },
    ],
    errors: ["ZIEL_FEHLT", "PARAMETER_FEHLT", "WERT_UNGUELTIG", "GESCHOSS_OFFEN", "PASST_NICHT"],
    example: { x: 2, y: 3, name: "Küche" },
    run(project, params, context) {
      const point = { x: num(params, "x")!, y: num(params, "y")! };
      const id = context.newId("room");
      const name = params["name"] as string | undefined;
      const storeyId = (params["storey"] as string | undefined) ?? storeyOf(project).id;
      let outline: Point[] = [];
      const result = onStorey(project, storeyId, (p) => {
        try {
          outline = enclosedRoomOutline(p, point);
        } catch (error) {
          throw new CommandError(
            "PASST_NICHT",
            error instanceof Error ? error.message : String(error),
            "x",
          );
        }
        return addRoom(p, { id, points: outline, ...(name ? { name } : {}) });
      });
      const room = result.storeys.find((s) => s.id === storeyId)!.rooms?.find((r) => r.id === id);
      return {
        result,
        summary: `Raum ${room?.number ?? ""}${name ? ` „${name}“` : ""} mit ${outline.length} Ecken angelegt.`,
        created: [{ kind: "room", id }],
      };
    },
  },
  updateCommand(
    "wall",
    "Wand ändern",
    {
      thickness: { field: "thickness", label: "Stärke" },
      height: { field: "height", label: "Höhe" },
    },
    (p, id, c) => updateWall(p, id, c),
    { id: "wall-1", thickness: 0.24 },
  ),
  updateCommand(
    "window",
    "Fenster ändern",
    {
      width: { field: "width", label: "Breite" },
      height: { field: "height", label: "Höhe" },
      sill: { field: "sillHeight", label: "Brüstung", zero: true },
    },
    (p, id, c) => updateWindow(p, id, c),
    { id: "window-1", width: 1.26 },
  ),
  updateCommand(
    "door",
    "Tür ändern",
    {
      width: { field: "width", label: "Breite" },
      height: { field: "height", label: "Höhe" },
    },
    (p, id, c) => updateDoor(p, id, c),
    { id: "door-1", width: 1 },
  ),
  updateCommand(
    "slab",
    "Decke ändern",
    { thickness: { field: "thickness", label: "Stärke" } },
    (p, id, c) => updateSlab(p, id, c),
    { id: "slab-1", thickness: 0.2 },
  ),
  {
    id: "column.update",
    title: "Stütze ändern",
    description:
      "Ändert Maße einer Stütze: Breite und Tiefe bei rechteckigen, Durchmesser bei runden; eine Höhe löst die Geschossbindung.",
    target: "column",
    effect: "change",
    parameters: [
      element("Stütze"),
      length("width", "Breite"),
      length("depth", "Tiefe"),
      length("diameter", "Durchmesser"),
      length("height", "Höhe"),
    ],
    errors: UPDATE_ERRORS,
    example: { id: "column-1", width: 0.3, depth: 0.3 },
    run(project, params) {
      const target = { kind: "column", id: params["id"] as string } as const;
      const holder = storeyHolding(project, target);
      const column = (holder.columns ?? []).find((c) => c.id === target.id)!;
      const values = changesOf(params, {
        width: "width",
        depth: "depth",
        diameter: "diameter",
        height: "height",
      });
      const changes: Record<string, unknown> = {};
      if (values["height"] !== undefined) changes["height"] = values["height"];
      const shape = column.shape;
      if (values["diameter"] !== undefined) {
        if (shape.kind !== "circle")
          throw new CommandError(
            "WERT_UNGUELTIG",
            "Die Stütze ist rechteckig: bitte Breite oder Tiefe.",
            "diameter",
          );
        changes["shape"] = { ...shape, diameter: values["diameter"] };
      }
      if (values["width"] !== undefined || values["depth"] !== undefined) {
        if (shape.kind !== "rectangle")
          throw new CommandError(
            "WERT_UNGUELTIG",
            "Die Stütze ist rund: bitte Durchmesser.",
            values["width"] !== undefined ? "width" : "depth",
          );
        changes["shape"] = {
          ...shape,
          ...(values["width"] !== undefined ? { width: values["width"] } : {}),
          ...(values["depth"] !== undefined ? { depth: values["depth"] } : {}),
        };
      }
      const result = onStorey(project, holder.id, (p) => updateColumn(p, target.id, changes));
      const labels = { width: "Breite", depth: "Tiefe", diameter: "Durchmesser", height: "Höhe" };
      return {
        result,
        summary: `Stütze (${holder.name}): ${changed(values, labels)}.`,
        created: [],
      };
    },
  },
  {
    id: "selection.delete",
    title: "Elemente löschen",
    description:
      "Löscht sichtbare Elemente eines Geschosses; Fenster und Türen gehen mit ihrer Wand, Deckendurchbrüche mit ihrer Decke, Anschlüsse werden gelöst.",
    target: "selection",
    effect: "delete",
    parameters: [{ name: "targets", label: "Elemente", type: "targets", required: true }],
    errors: ["PARAMETER_FEHLT", "WERT_UNGUELTIG", "AUSWAHL_UNGUELTIG"],
    example: { targets: [{ kind: "wall", id: "wall-1" }] },
    run(project, params, context) {
      const targets = params["targets"] as readonly ElementTarget[];
      const { result, summary } = previewDeleteSelection(project, targets, context.visibility);
      return { result, summary, created: [] };
    },
  },
  {
    id: "selection.move",
    title: "Elemente verschieben",
    description:
      "Verschiebt sichtbare Elemente um einen Vektor; Fenster und Türen folgen ihrer Wand, Anschlüsse zu nicht verschobenen Wänden werden gelöst.",
    target: "selection",
    effect: "move",
    parameters: [
      { name: "targets", label: "Elemente", type: "targets", required: true },
      {
        name: "dx",
        label: "Verschiebung X",
        type: "coordinate",
        ...METRE,
        required: true,
        min: { value: -100000, exclusive: false },
        max: 100000,
      },
      {
        name: "dy",
        label: "Verschiebung Y",
        type: "coordinate",
        ...METRE,
        required: true,
        min: { value: -100000, exclusive: false },
        max: 100000,
      },
    ],
    errors: ["PARAMETER_FEHLT", "WERT_UNGUELTIG", "AUSWAHL_UNGUELTIG", "PASST_NICHT"],
    example: { targets: [{ kind: "wall", id: "wall-1" }], dx: 1, dy: 0 },
    run(project, params, context) {
      const targets = params["targets"] as readonly ElementTarget[];
      const dx = num(params, "dx")!,
        dy = num(params, "dy")!;
      if (dx === 0 && dy === 0)
        throw new CommandError("WERT_UNGUELTIG", "Die Verschiebung ist null.", "dx");
      const origin = { x: 0, y: 0 };
      const session = beginSelectionMove(project, targets, origin, context.visibility);
      const result = previewSelectionMove(
        session,
        project,
        targets,
        { x: dx, y: dy },
        context.visibility,
      );
      return {
        result,
        summary: `${targets.length} ${targets.length === 1 ? "Element" : "Elemente"} um ${format(dx)} in X und ${format(dy)} in Y verschieben.`,
        created: [],
      };
    },
  },
  {
    id: "dimension.auto",
    title: "Gebäude bemaßen",
    description:
      "Bemaßt das Gebäude oder ein Geschoss automatisch: je Seite von innen nach außen Vorsprünge, Öffnungen (Rohbaumaße), Wandstärken und Räume, Gesamtmaß. Ersetzt die früher automatisch erzeugten Maßketten; von Hand gezeichnete oder bearbeitete bleiben.",
    target: "dimension",
    effect: "create",
    parameters: [
      {
        name: "storey",
        label: "Geschoss (ohne Angabe alle Geschosse)",
        type: "storey",
        required: false,
      },
      {
        name: "exclude",
        label: "Wände, die nicht zur Gebäudehülle zählen",
        type: "targets",
        required: false,
      },
      ...(["Bottom", "Top", "Left", "Right"] as const).map((side): ParameterSpec => ({
        name: `include${side}`,
        label: `Wände, deren Fläche nach ${{ Bottom: "unten", Top: "oben", Left: "links", Right: "rechts" }[side]} zusätzlich bemaßt wird`,
        type: "targets",
        required: false,
      })),
      {
        name: "hull",
        label:
          'Gebäudehülle: "reset" verwirft die gespeicherte Wandauswahl. Ohne Angabe und ohne Wandlisten gilt die gespeicherte Auswahl; Wandlisten ersetzen sie',
        type: "text",
        required: false,
      },
    ],
    errors: ["ZIEL_FEHLT", "WERT_UNGUELTIG", "PASST_NICHT"],
    example: { exclude: [{ kind: "wall", id: "wall-1" }] },
    run(project, params, context) {
      const storeyId = params["storey"] as string | undefined;
      if (storeyId !== undefined && !project.storeys.some((s) => s.id === storeyId))
        throw new CommandError("ZIEL_FEHLT", `Geschoss ${storeyId} gibt es nicht.`, "storey");
      const wallIds = new Set(project.storeys.flatMap((s) => s.walls.map((w) => w.id)));
      const wallsOf = (name: string) => {
        const targets = (params[name] as readonly ElementTarget[] | undefined) ?? [];
        for (const target of targets)
          if (target.kind !== "wall" || !wallIds.has(target.id))
            throw new CommandError("ZIEL_FEHLT", `Wand ${target.id} gibt es nicht.`, name);
        return targets.map((target) => target.id);
      };
      const hull = params["hull"] as string | undefined;
      if (hull !== undefined && hull !== "reset")
        throw new CommandError("WERT_UNGUELTIG", 'Gebäudehülle: nur "reset" ist möglich.', "hull");
      const lists = ["exclude", "includeBottom", "includeTop", "includeLeft", "includeRight"];
      // Wall lists or "reset" replace the stored correction; without them it is used (PR-D1).
      const given = hull === "reset" || lists.some((name) => params[name] !== undefined);
      const auto = previewAutoDimensions(
        project,
        {
          storeyId,
          ...(given
            ? {
                walls: {
                  excluded: wallsOf("exclude"),
                  included: (["bottom", "top", "left", "right"] as const).flatMap((side) =>
                    wallsOf(`include${side[0]!.toUpperCase()}${side.slice(1)}`).map((wallId) => ({
                      wallId,
                      side,
                    })),
                  ),
                },
              }
            : {}),
        },
        context.newId,
      );
      return {
        result: auto.result,
        summary: auto.summary,
        created: auto.created,
        notes: auto.notes,
        hints: auto.hints,
        // The Kubatur: every wall face taken as the outside of the building.
        marks: auto.faces.flatMap((s) =>
          s.faces.map((face) => ({
            storeyId: s.storeyId,
            a: face.a,
            b: face.b,
            target: { kind: "wall" as const, id: face.wallId },
          })),
        ),
      };
    },
  },
];

const BY_ID = new Map(COMMANDS.map((c) => [c.id, c]));

export function commandSpecs(): readonly CommandSpec[] {
  return COMMANDS;
}

export function commandSpec(id: string): CommandSpec {
  const spec = BY_ID.get(id);
  if (!spec)
    throw new CommandError(
      "BEFEHL_UNBEKANNT",
      `Befehl „${id}“ gibt es nicht. Vorhanden: ${COMMANDS.map((c) => c.id).join(", ")}.`,
    );
  return spec;
}

/** The catalogue as plain data (A11): what an AI or a tool may call, without the code. */
export function describeCommands() {
  return COMMANDS.map(({ run: _run, ...spec }) => ({
    ...spec,
    errors: [...spec.errors],
    parameters: spec.parameters.map((p) => ({ ...p })),
  }));
}
