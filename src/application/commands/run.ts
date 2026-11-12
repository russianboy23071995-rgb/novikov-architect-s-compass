import type { Project } from "../../domain/project/schema.ts";
import { isOwnedProjectSnapshot } from "../../domain/project/owned-snapshot.ts";
import { elementKinds } from "../../domain/elements/registry.ts";
import type { ElementTarget } from "../selection/target.ts";
import {
  commandSpec,
  type CommandContext,
  type CommandHint,
  type CommandMark,
  type CommandParams,
  type CommandSpec,
  type CommandValue,
  type ParameterSpec,
} from "./catalog.ts";
import { CommandError, toCommandError } from "./errors.ts";

/**
 * The one runner of the command layer (docs/BEFEHLSSCHICHT.md): checks the model revision and
 * the parameters against the catalogue, runs the command's checked action and returns the
 * complete result as a preview. Applying is a separate, explicit step and gives exactly that
 * result as one model state, i.e. one Undo step when the caller commits it.
 */

/** The model a command is prepared for: the present snapshot and its revision. */
export type CommandState = { project: Project; revision: number };

export type CommandRequest = {
  command: string;
  params: Readonly<Record<string, unknown>>;
  /** The revision the caller saw; without it the current one is taken. */
  revision?: number;
};

export type CommandPreview = {
  command: string;
  title: string;
  params: CommandParams;
  base: Project;
  baseRevision: number;
  result: Project;
  summary: string;
  created: ElementTarget[];
  notes: string[];
  hints: CommandHint[];
  marks: CommandMark[];
};

const KINDS = new Set<string>(elementKinds);

function checkValue(spec: ParameterSpec, value: unknown): CommandValue {
  const wrong = (why: string) =>
    new CommandError("WERT_UNGUELTIG", `${spec.label}: ${why}`, spec.name);
  switch (spec.type) {
    case "length":
    case "coordinate": {
      if (typeof value !== "number" || !Number.isFinite(value))
        throw wrong("bitte eine Zahl in Metern.");
      if (spec.min && (spec.min.exclusive ? value <= spec.min.value : value < spec.min.value))
        throw wrong(
          spec.min.exclusive && spec.min.value === 0
            ? "muss größer als null sein."
            : `darf nicht kleiner als ${spec.min.value} m sein.`,
        );
      if (spec.max !== undefined && value > spec.max)
        throw wrong(`ist größer als ${spec.max} m. Bitte die Einheit prüfen.`);
      return value;
    }
    case "element":
    case "storey":
    case "text":
      if (typeof value !== "string" || (spec.type !== "text" && !value.trim()))
        throw wrong("bitte als Text.");
      return value;
    case "targets": {
      if (!Array.isArray(value) || !value.length) throw wrong("bitte mindestens ein Element.");
      return value.map((t: unknown) => {
        const target = t as { kind?: unknown; id?: unknown };
        if (
          typeof target !== "object" ||
          target === null ||
          typeof target.kind !== "string" ||
          !KINDS.has(target.kind) ||
          typeof target.id !== "string"
        )
          throw wrong("jedes Element braucht Art und Id.");
        return { kind: target.kind, id: target.id } as ElementTarget;
      });
    }
  }
}

/** Parameters checked against the catalogue: unknown names, missing values, types and limits.
 * Left-out parameters with a default get it; the result is what the command runs with. */
export function checkCommandParams(
  spec: CommandSpec,
  params: Readonly<Record<string, unknown>>,
): CommandParams {
  const known = new Set(spec.parameters.map((p) => p.name));
  const unknown = Object.keys(params).filter((name) => !known.has(name));
  if (unknown.length)
    throw new CommandError(
      "WERT_UNGUELTIG",
      `Unbekannte Werte für „${spec.title}“: ${unknown.join(", ")}. Möglich: ${[...known].join(", ")}.`,
      unknown[0],
    );
  const checked: Record<string, CommandValue> = {};
  for (const parameter of spec.parameters) {
    const value = params[parameter.name];
    if (value === undefined || value === null) {
      if (parameter.default !== undefined) checked[parameter.name] = parameter.default;
      else if (parameter.required)
        throw new CommandError(
          "PARAMETER_FEHLT",
          `${parameter.label} fehlt für „${spec.title}“.`,
          parameter.name,
        );
      continue;
    }
    checked[parameter.name] = checkValue(parameter, value);
  }
  return Object.freeze(checked);
}

function stale(state: CommandState, revision: number): CommandError {
  return new CommandError(
    "VERALTET",
    `Das Modell hat sich geändert (Stand ${revision} → ${state.revision}). Bitte den Befehl erneut prüfen.`,
  );
}

// Previews this module produced, with the result it produced them with.
const issued = new WeakMap<CommandPreview, Project>();

/** Check and run a command; throws a CommandError with code and German message. */
export function runCommand(
  state: CommandState,
  request: CommandRequest,
  context: CommandContext,
): CommandPreview {
  const spec = commandSpec(request.command);
  if (request.revision !== undefined && request.revision !== state.revision)
    throw stale(state, request.revision);
  const params = checkCommandParams(spec, request.params);
  let outcome;
  try {
    outcome = spec.run(state.project, params, context);
  } catch (error) {
    throw toCommandError(error, spec.target);
  }
  if (outcome.result === state.project)
    throw new CommandError("WERT_UNGUELTIG", `${spec.title}: Es ändert sich nichts.`);
  const preview: CommandPreview = {
    command: spec.id,
    title: spec.title,
    params,
    base: state.project,
    baseRevision: state.revision,
    result: outcome.result,
    summary: outcome.summary,
    created: outcome.created,
    notes: outcome.notes ?? [],
    hints: outcome.hints ?? [],
    marks: outcome.marks ?? [],
  };
  issued.set(preview, outcome.result);
  return preview;
}

/**
 * The model to commit for a preview: only on the same model and revision it was prepared for.
 * The own, validated result is used as is; anything else is checked and run again with the same
 * ids for created elements.
 */
export function applyCommand(
  state: CommandState,
  preview: CommandPreview,
  context: Omit<CommandContext, "newId">,
): Project {
  if (state.revision !== preview.baseRevision || state.project !== preview.base)
    throw stale(state, preview.baseRevision);
  const own = issued.get(preview);
  if (own && own === preview.result && isOwnedProjectSnapshot(own)) return own;
  const ids = preview.created.map((c) => c.id);
  return runCommand(
    state,
    { command: preview.command, params: preview.params, revision: preview.baseRevision },
    {
      ...context,
      newId: () => {
        const id = ids.shift();
        if (!id) throw new CommandError("VERALTET", "Die Vorschau passt nicht mehr zum Befehl.");
        return id;
      },
    },
  ).result;
}

/**
 * The checked result of one catalog command on the present model, for adapters that show their
 * own preview (the text and voice commands of a selection, model-wide changes): the same rules,
 * parameter checks and error codes as every other way. Throws a CommandError.
 */
export function catalogResult(
  project: Project,
  command: string,
  params: Readonly<Record<string, unknown>>,
  context: Omit<CommandContext, "newId"> = {},
): Project {
  return runCommand({ project, revision: 0 }, { command, params }, { ...context, newId: noIds })
    .result;
}

/** For commands that change, delete or move: they create nothing. */
export function noIds(): never {
  throw new CommandError("WERT_UNGUELTIG", "Dieser Befehl legt keine Elemente an.");
}
