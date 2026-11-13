// MCP connection (docs/MCP.md): the messages of the Model Context Protocol the program answers.
// Pure: no network, no Electron. Tools are not defined here; the app names and runs them
// (src/application/mcp/tools.ts), the program only passes them on.

/** Protocol revisions the program speaks, newest first. */
export const MCP_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"] as const;

export type McpTool = { name: string; description: string; inputSchema: object };
export type McpToolResult = { text: string; isError: boolean };
/** What answers for the tools: the open project in the app. */
export type McpToolHost = {
  list(): Promise<McpTool[]>;
  call(name: string, args: unknown): Promise<McpToolResult>;
};

export type McpReply =
  /** A JSON-RPC response to send as application/json. */
  | { status: 200; body: object }
  /** Accepted without a body (notifications and responses of the client). */
  | { status: 202 }
  /** Not a message of the protocol. */
  | { status: 400; body: object };

const CODES = {
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
  internal: -32603,
} as const;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** One message of the client in, one reply out. Never throws. */
export async function handleMcpMessage(
  message: unknown,
  host: McpToolHost,
  server: { name: string; title: string; version: string },
): Promise<McpReply> {
  const fail = (id: unknown, code: number, text: string): McpReply => ({
    status: id === undefined ? 400 : 200,
    body: { jsonrpc: "2.0", id: id ?? null, error: { code, message: text } },
  });
  if (!isObject(message) || message["jsonrpc"] !== "2.0")
    return fail(undefined, CODES.invalidRequest, "Keine JSON-RPC-2.0-Nachricht.");
  const id = message["id"];
  const method = message["method"];
  // A response of the client to a request of ours: there are none, it is accepted and ignored.
  if (typeof method !== "string") {
    return "result" in message || "error" in message
      ? { status: 202 }
      : fail(undefined, CODES.invalidRequest, "Nachricht ohne Methode.");
  }
  // Notifications carry no id and get no answer.
  if (id === undefined) return { status: 202 };
  if (typeof id !== "string" && typeof id !== "number")
    return fail(undefined, CODES.invalidRequest, "Ungültige Anfragenummer.");
  const ok = (result: object): McpReply => ({ status: 200, body: { jsonrpc: "2.0", id, result } });
  const params = isObject(message["params"]) ? message["params"] : {};
  try {
    switch (method) {
      case "initialize": {
        const asked = params["protocolVersion"];
        const version = (MCP_VERSIONS as readonly unknown[]).includes(asked)
          ? (asked as string)
          : MCP_VERSIONS[0];
        return ok({
          protocolVersion: version,
          capabilities: { tools: { listChanged: false } },
          serverInfo: server,
          instructions:
            "NOVIKOV CAD: Befehle des offenen Projekts ansehen, das Modell lesen und Befehle als Vorschau ausführen. Übernommen wird nur vom Nutzer im Programm.",
        });
      }
      case "ping":
        return ok({});
      case "tools/list":
        return ok({ tools: await host.list() });
      case "tools/call": {
        const name = params["name"];
        if (typeof name !== "string" || !name)
          return fail(id, CODES.invalidParams, "Werkzeugname fehlt.");
        if (!(await host.list()).some((tool) => tool.name === name))
          return fail(id, CODES.invalidParams, `Unbekanntes Werkzeug: ${name}`);
        const result = await host.call(name, params["arguments"] ?? {});
        return ok({ content: [{ type: "text", text: result.text }], isError: result.isError });
      }
      default:
        return fail(id, CODES.methodNotFound, `Unbekannte Methode: ${method}`);
    }
  } catch (error) {
    return fail(
      id,
      CODES.internal,
      error instanceof Error ? error.message : "Anfrage fehlgeschlagen.",
    );
  }
}
