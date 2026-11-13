import type { Project } from "../../domain/project/schema.ts";
import { describeCommands, type CommandContext } from "../commands/catalog.ts";
import { CommandError } from "../commands/errors.ts";
import { runCommand, type CommandRequest, type CommandState } from "../commands/run.ts";
import { staleAutoDimensions } from "../dimensions/auto.ts";
import { ringArea } from "../../geometry/polygons/overlap.ts";

/**
 * MCP connection (docs/MCP.md, part 1): what a connected AI may do with the open project. It
 * sees the command catalogue, reads the model and runs commands as a preview. Nothing here
 * changes the model: a preview is shown in the command bar, the user applies or cancels it.
 */

export type McpTool = { name: string; description: string; inputSchema: object };

const NO_INPUT = { type: "object", properties: {}, additionalProperties: false } as const;

export const MCP_TOOLS: readonly McpTool[] = [
  {
    name: "novikov_list_commands",
    description:
      "Die Befehle von NOVIKOV CAD als Katalog: Kennung, Titel, Beschreibung, Parameter mit Art und Einheit (Meter), mögliche Fehlercodes und ein Beispiel. Zuerst aufrufen.",
    inputSchema: NO_INPUT,
  },
  {
    name: "novikov_model_summary",
    description:
      "Das offene Projekt in Kürze: Modellstand (revision), Geschosse mit Anzahl der Bauteile und ob die automatische Bemaßung noch aktuell ist. Mit „storey“ zusätzlich die Wände, Fenster, Türen und Räume dieses Geschosses mit Kennung und Maßen (in Metern).",
    inputSchema: {
      type: "object",
      properties: {
        storey: { type: "string", description: "Kennung eines Geschosses für die Listen." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "novikov_preview_command",
    description:
      "Führt einen Befehl des Katalogs als Vorschau aus. NOVIKOV CAD prüft ihn und zeigt die Vorschau dem Nutzer; übernommen wird nur, wenn der Nutzer im Programm „Übernehmen“ klickt. Das Modell ändert sich durch diesen Aufruf nicht.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "Kennung aus novikov_list_commands." },
        params: { type: "object", description: "Parameter des Befehls; Längen in Metern." },
        revision: {
          type: "integer",
          description:
            "Modellstand aus novikov_model_summary. Weicht er ab, wird der Befehl mit VERALTET abgelehnt.",
        },
      },
      required: ["command"],
      additionalProperties: false,
    },
  },
  {
    name: "novikov_propose_command",
    description:
      "Schlägt einen Befehl des Katalogs zum Übernehmen vor. NOVIKOV CAD zeigt ihn als Vorschau; ausgeführt wird er nur, wenn der Nutzer dort „Übernehmen“ klickt. Die Antwort nennt den Status: uebernommen, abgelehnt, geaendert, veraltet oder – wenn der Nutzer noch nicht entschieden hat – offen mit einem Ticket für novikov_proposal_status. Ein neuer Vorschlag ersetzt einen offenen.",
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "Kennung aus novikov_list_commands." },
        params: { type: "object", description: "Parameter des Befehls; Längen in Metern." },
        revision: {
          type: "integer",
          description:
            "Modellstand aus novikov_model_summary. Weicht er ab, wird der Befehl mit VERALTET abgelehnt.",
        },
      },
      required: ["command"],
      additionalProperties: false,
    },
  },
  {
    name: "novikov_proposal_status",
    description:
      "Fragt nach, was aus einem Vorschlag geworden ist. Wartet kurz auf die Entscheidung des Nutzers und nennt dann den Status und den Modellstand.",
    inputSchema: {
      type: "object",
      properties: {
        ticket: { type: "string", description: "Ticket aus novikov_propose_command." },
      },
      required: ["ticket"],
      additionalProperties: false,
    },
  },
];

export type McpToolOutcome = {
  text: string;
  isError: boolean;
  /** A checked command to show the user as a proposal; the workspace waits for the decision
   * and answers with its status (docs/MCP.md, part 2). */
  propose?: {
    request: CommandRequest;
    title: string;
    /** The checked parameters: the preview of the command bar carries exactly these. */
    checked: Readonly<Record<string, unknown>>;
    info: Record<string, unknown>;
  };
  /** A question about an earlier proposal; the workspace knows the answer. */
  status?: { ticket: string };
  /** A checked command to show the user as a preview in the command bar. */
  show?: { request: CommandRequest; title: string };
};

/** Walls listed per storey at most; a larger storey says how many are left out. */
const WALL_LIMIT = 500;
const LISTS = [
  ["walls", "Wände"],
  ["windows", "Fenster"],
  ["doors", "Türen"],
  ["slabs", "Decken"],
  ["roofs", "Dächer"],
  ["rooms", "Räume"],
  ["columns", "Stützen"],
  ["stairs", "Treppen"],
] as const;
const round = (metres: number) => Math.round(metres * 1000) / 1000;

function modelSummary(state: CommandState, storeyId: string | undefined) {
  const project: Project = state.project;
  const layerName = new Map(project.layers.map((layer) => [layer.id, layer.name]));
  const detail =
    storeyId === undefined ? undefined : project.storeys.find((s) => s.id === storeyId);
  if (storeyId !== undefined && !detail)
    throw new CommandError("ZIEL_FEHLT", `Geschoss ${storeyId} gibt es nicht.`, "storey");
  return {
    projekt: project.id,
    revision: state.revision,
    einheit: "Meter",
    geschosse: project.storeys.map((storey) => {
      const dimensions = storey.dimensions ?? [];
      const automatic = dimensions.filter((d) => d.auto).length;
      return {
        id: storey.id,
        name: storey.name,
        hoehe: storey.height ?? null,
        bauteile: Object.fromEntries(
          LISTS.map(([list, label]) => [
            label,
            (storey[list] as readonly unknown[] | undefined)?.length ?? 0,
          ]),
        ),
        masskettenAutomatisch: automatic,
        masskettenVonHand: dimensions.length - automatic,
        bemassungAktuell: automatic ? staleAutoDimensions(project, storey.id) === null : null,
      };
    }),
    ...(detail
      ? {
          waende: detail.walls.slice(0, WALL_LIMIT).map((wall) => ({
            id: wall.id,
            start: { x: round(wall.start.x), y: round(wall.start.y) },
            ende: { x: round(wall.end.x), y: round(wall.end.y) },
            staerke: round(wall.thickness),
            hoehe: round(wall.height),
            ebene: layerName.get(wall.layerId) ?? wall.layerId,
          })),
          ...(detail.walls.length > WALL_LIMIT
            ? { weitereWaende: detail.walls.length - WALL_LIMIT }
            : {}),
          // Part 2: what further commands need as targets.
          fenster: detail.windows.slice(0, WALL_LIMIT).map((w) => ({
            id: w.id,
            wand: w.wallId,
            breite: round(w.width),
            hoehe: round(w.height),
            bruestung: round(w.sillHeight),
            lage: round(w.position),
            ...(w.mark ? { position: w.mark } : {}),
          })),
          tueren: (detail.doors ?? []).slice(0, WALL_LIMIT).map((d) => ({
            id: d.id,
            wand: d.wallId,
            breite: round(d.width),
            hoehe: round(d.height),
            lage: round(d.position),
            ...(d.mark ? { position: d.mark } : {}),
          })),
          raeume: (detail.rooms ?? []).slice(0, WALL_LIMIT).map((r) => ({
            id: r.id,
            name: r.name ?? "",
            flaeche: Math.round(ringArea(r.points) * 100) / 100,
          })),
        }
      : {}),
  };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Run one tool on the present model. Never throws: errors come back as text with their code. */
export function runMcpTool(
  name: string,
  args: unknown,
  state: CommandState,
  context: CommandContext,
): McpToolOutcome {
  const json = (value: unknown): McpToolOutcome => ({
    text: JSON.stringify(value, null, 1),
    isError: false,
  });
  try {
    const input = isObject(args) ? args : {};
    switch (name) {
      case "novikov_list_commands":
        return json({ befehle: describeCommands() });
      case "novikov_model_summary": {
        const storey = input["storey"];
        if (storey !== undefined && typeof storey !== "string")
          throw new CommandError("WERT_UNGUELTIG", "Geschoss: bitte als Text.", "storey");
        return json(modelSummary(state, storey));
      }
      case "novikov_proposal_status": {
        const ticket = input["ticket"];
        if (typeof ticket !== "string" || !ticket)
          throw new CommandError("PARAMETER_FEHLT", "Ticket fehlt.", "ticket");
        return { text: "", isError: false, status: { ticket } };
      }
      case "novikov_preview_command":
      case "novikov_propose_command": {
        const command = input["command"];
        if (typeof command !== "string" || !command)
          throw new CommandError("PARAMETER_FEHLT", "Befehl fehlt.", "command");
        const params = input["params"] ?? {};
        if (!isObject(params))
          throw new CommandError("WERT_UNGUELTIG", "Parameter: bitte als Objekt.", "params");
        const revision = input["revision"];
        if (revision !== undefined && (typeof revision !== "number" || !Number.isInteger(revision)))
          throw new CommandError(
            "WERT_UNGUELTIG",
            "Modellstand: bitte als ganze Zahl.",
            "revision",
          );
        const request: CommandRequest = {
          command,
          params,
          ...(revision !== undefined ? { revision } : {}),
        };
        const preview = runCommand(state, request, context);
        if (name === "novikov_propose_command")
          return {
            text: "",
            isError: false,
            // The bar checks the command again on the model it then sees.
            propose: {
              request: { command, params },
              title: preview.title,
              checked: preview.params,
              info: {
                ergebnis: preview.summary,
                hinweise: [...preview.notes, ...preview.hints.map((hint) => hint.text)],
                neueBauteile: preview.created.length,
              },
            },
          };
        return {
          ...json({
            vorschau: preview.title,
            ergebnis: preview.summary,
            hinweise: [...preview.notes, ...preview.hints.map((hint) => hint.text)],
            neueBauteile: preview.created.length,
            revision: state.revision,
            status:
              "Die Vorschau ist in NOVIKOV CAD zu sehen. Übernommen wird erst, wenn der Nutzer dort „Übernehmen“ klickt.",
          }),
          // The bar checks the command again on the model it then sees.
          show: { request: { command, params }, title: preview.title },
        };
      }
      default:
        throw new CommandError("BEFEHL_UNBEKANNT", `Werkzeug ${name} gibt es nicht.`);
    }
  } catch (error) {
    const failure =
      error instanceof CommandError
        ? { code: error.code, meldung: error.message, parameter: error.parameter ?? null }
        : {
            code: "PASST_NICHT",
            meldung: error instanceof Error ? error.message : "Anfrage fehlgeschlagen.",
            parameter: null,
          };
    return { text: JSON.stringify({ fehler: failure }, null, 1), isError: true };
  }
}
