// MCP connection (docs/MCP.md): the local HTTP end of the Model Context Protocol
// ("Streamable HTTP", answers as plain JSON). It listens on this computer only, wants the access
// key with every request and refuses anything a web page could send from a browser.
import { randomBytes, timingSafeEqual } from "node:crypto";
import http from "node:http";
import { handleMcpMessage, MCP_VERSIONS, type McpToolHost } from "./mcp-protocol.ts";

export const MCP_PATH = "/mcp";
export const MCP_DEFAULT_PORT = 47821;
const MAX_BODY = 1024 * 1024;

/** Stored per user of the computer; off until the user switches it on. */
export type McpSettings = { enabled: boolean; token: string; port: number };

export const newMcpToken = () => randomBytes(32).toString("hex");

/** Settings from the stored text; anything unreadable gives the safe default: off, new key. */
export function parseMcpSettings(text: string | null): McpSettings {
  const fallback = { enabled: false, token: newMcpToken(), port: MCP_DEFAULT_PORT };
  if (!text) return fallback;
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) return fallback;
    const { enabled, token, port } = value as Record<string, unknown>;
    return {
      enabled: enabled === true,
      token: typeof token === "string" && /^[0-9a-f]{64}$/.test(token) ? token : fallback.token,
      port:
        typeof port === "number" && Number.isInteger(port) && port >= 1024 && port <= 65535
          ? port
          : fallback.port,
    };
  } catch {
    return fallback;
  }
}

export const mcpUrl = (port: number) => `http://127.0.0.1:${port}${MCP_PATH}`;

const LOCAL_NAMES = new Set(["127.0.0.1", "localhost"]);

type RequestHead = {
  method?: string | undefined;
  url?: string | undefined;
  headers: Readonly<Record<string, string | string[] | undefined>>;
};

/**
 * Why a request is refused before its body is read, or null. Checked in this order: the place
 * (path), where it comes from (host and origin, against DNS rebinding and web pages), the access
 * key, then the form (method, content type, protocol version).
 */
export function refuseMcpRequest(
  request: RequestHead,
  settings: Pick<McpSettings, "token">,
  port: number,
): { status: number; message: string; headers?: Record<string, string> } | null {
  const header = (name: string) => {
    const value = request.headers[name];
    return Array.isArray(value) ? value[0] : value;
  };
  if ((request.url ?? "").split("?")[0] !== MCP_PATH)
    return { status: 404, message: "Nicht gefunden." };
  const host = header("host") ?? "";
  const colon = host.lastIndexOf(":");
  if (!LOCAL_NAMES.has(host.slice(0, colon)) || host.slice(colon + 1) !== String(port))
    return { status: 403, message: "Nur von diesem Rechner erreichbar." };
  const origin = header("origin");
  if (origin !== undefined) {
    let name = "";
    try {
      name = new URL(origin).hostname;
    } catch {
      // not a URL: refused below
    }
    if (!LOCAL_NAMES.has(name)) return { status: 403, message: "Herkunft nicht erlaubt." };
  }
  const given = Buffer.from(header("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${settings.token}`);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted))
    return {
      status: 401,
      message: "Zugangsschlüssel fehlt oder ist falsch.",
      headers: { "www-authenticate": "Bearer" },
    };
  // No stream from the program to the client and no sessions: only POST.
  if (request.method !== "POST")
    return { status: 405, message: "Nur POST.", headers: { allow: "POST" } };
  if (!(header("content-type") ?? "").toLowerCase().startsWith("application/json"))
    return { status: 415, message: "Nur application/json." };
  const version = header("mcp-protocol-version");
  if (version !== undefined && !(MCP_VERSIONS as readonly string[]).includes(version))
    return { status: 400, message: `Protokollversion ${version} wird nicht unterstützt.` };
  return null;
}

export type McpServer = {
  /** Listen on this computer; rejects with a German reason (e.g. the port is in use). */
  start(port: number): Promise<number>;
  stop(): Promise<void>;
  readonly port: number | null;
};

export function createMcpServer(options: {
  settings: () => Pick<McpSettings, "token">;
  host: McpToolHost;
  server: { name: string; title: string; version: string };
  /** Called for every accepted message, with its method (for the "KI verbunden" sign). */
  onMessage?: (method: string) => void;
}): McpServer {
  let listening: http.Server | null = null;
  let port: number | null = null;

  const send = (
    response: http.ServerResponse,
    status: number,
    body?: object,
    headers: Record<string, string> = {},
  ) => {
    const text = body === undefined ? "" : JSON.stringify(body);
    response.writeHead(status, {
      ...(body === undefined ? {} : { "content-type": "application/json; charset=utf-8" }),
      "content-length": Buffer.byteLength(text),
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    });
    response.end(text);
  };

  const onRequest = (request: http.IncomingMessage, response: http.ServerResponse) => {
    const refused = refuseMcpRequest(request, options.settings(), port ?? 0);
    if (refused) {
      request.resume();
      send(response, refused.status, { error: refused.message }, refused.headers);
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        send(response, 413, { error: "Anfrage zu groß." });
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (response.writableEnded) return;
      let message: unknown;
      try {
        message = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        send(response, 400, {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Kein gültiges JSON." },
        });
        return;
      }
      const method = (message as { method?: unknown } | null)?.method;
      if (typeof method === "string") options.onMessage?.(method);
      void handleMcpMessage(message, options.host, options.server).then((reply) =>
        send(response, reply.status, "body" in reply ? reply.body : undefined),
      );
    });
    request.on("error", () => {
      if (!response.writableEnded) send(response, 400, { error: "Anfrage abgebrochen." });
    });
  };

  return {
    get port() {
      return port;
    },
    start(wanted) {
      return new Promise<number>((resolve, reject) => {
        const server = http.createServer(onRequest);
        server.once("error", (error: NodeJS.ErrnoException) =>
          reject(
            new Error(
              error.code === "EADDRINUSE"
                ? `Anschluss ${wanted} ist auf diesem Rechner schon belegt.`
                : `KI-Anschluss konnte nicht starten (${error.code ?? error.message}).`,
            ),
          ),
        );
        // This computer only: never reachable from the network.
        server.listen(wanted, "127.0.0.1", () => {
          const address = server.address();
          port = typeof address === "object" && address ? address.port : wanted;
          listening = server;
          resolve(port);
        });
      });
    },
    stop() {
      return new Promise<void>((resolve) => {
        const server = listening;
        listening = null;
        port = null;
        if (!server) return resolve();
        server.close(() => resolve());
        server.closeAllConnections();
      });
    },
  };
}
