// Desktop PR-D2 (docs/DESKTOP.md): names and result shapes of the requests between the app and
// the program. The app keeps its own copy of these types (src/interop/desktop/bridge.ts).

export const CHANNELS = {
  openProject: "novikov:open-project",
  openRecent: "novikov:open-recent",
  save: "novikov:save",
  saveAs: "novikov:save-as",
  recent: "novikov:recent",
  document: "novikov:document",
  saveRequest: "novikov:save-request",
  closeAfterSave: "novikov:close-after-save",
  // MCP connection (docs/MCP.md)
  mcpStatus: "novikov:mcp-status",
  mcpEnable: "novikov:mcp-enable",
  mcpRenew: "novikov:mcp-renew",
  mcpCall: "novikov:mcp-call",
  mcpAnswer: "novikov:mcp-answer",
} as const;

export type OpenedFile = { path: string; name: string; size: number; text: string };
export type FileResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** MCP connection (docs/MCP.md): what the settings show. */
export type McpStatus = {
  enabled: boolean;
  running: boolean;
  url: string;
  token: string;
  error: string | null;
  /** Full path of the bridge for AI programs that start a local tool as a program
   * (docs/MCP.md, part 3); null where the program does not carry it. */
  bridge: string | null;
};
/** A request of a connected AI, passed to the app; the app answers with the same id. */
export type McpCall =
  { id: number; kind: "list" } | { id: number; kind: "call"; name: string; args: unknown };
