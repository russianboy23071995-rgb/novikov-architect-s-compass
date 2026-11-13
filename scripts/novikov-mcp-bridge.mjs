// NOVIKOV CAD – Zwischenstück für KI-Programme, die ein lokales Werkzeug als Programm starten
// (docs/MCP.md, Teil 3), z. B. die Claude Desktop-App:
//
//   node scripts/novikov-mcp-bridge.mjs
//
// Es spricht mit dem KI-Programm über Standardein- und -ausgabe (MCP „stdio“: eine JSON-RPC-
// Nachricht je Zeile) und reicht jede Nachricht an den KI-Anschluss des laufenden NOVIKOV CAD
// auf diesem Rechner weiter. Adresse und Zugangsschlüssel liest es selbst aus der Einstellung
// des Programms; der Schlüssel steht in keiner Konfiguration des KI-Programms.
// Keine Zusatzpakete, kein eigenes Wissen über das Modell: Ist NOVIKOV CAD nicht erreichbar,
// sagt es das der KI in einem Satz.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { pathToFileURL } from "node:url";

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const APP_FOLDER = "NOVIKOV CAD";

/** Where NOVIKOV CAD keeps its settings for this user. */
export function settingsFolder(
  env = process.env,
  platform = process.platform,
  home = os.homedir(),
) {
  if (env.NOVIKOV_MCP_FOLDER) return env.NOVIKOV_MCP_FOLDER;
  if (platform === "win32")
    return path.join(env.APPDATA ?? path.join(home, "AppData", "Roaming"), APP_FOLDER);
  if (platform === "darwin") return path.join(home, "Library", "Application Support", APP_FOLDER);
  return path.join(env.XDG_CONFIG_HOME ?? path.join(home, ".config"), APP_FOLDER);
}

const OFF =
  "Der KI-Anschluss von NOVIKOV CAD ist ausgeschaltet. Im Programm unter Werkzeuge → KI-Anschluss (MCP) einschalten.";
const DOWN =
  "NOVIKOV CAD läuft nicht oder ist nicht erreichbar. Das Programm starten und unter Werkzeuge → KI-Anschluss (MCP) den Anschluss einschalten.";
const NEVER =
  "NOVIKOV CAD wurde auf diesem Rechner noch nicht mit KI-Anschluss gestartet. Das Programm starten und unter Werkzeuge → KI-Anschluss (MCP) den Anschluss einschalten.";

/**
 * One bridge: `handle(line)` takes a message of the AI program and writes the answer, if there
 * is one, with `write`. Never throws; never writes anything but protocol messages.
 */
export function createBridge({ folder, write, request = fetch, timeoutMs = 70_000 }) {
  const settingsFile = path.join(folder, "mcp.json");
  const cacheFile = path.join(folder, "mcp-tools.json");
  const settings = () => {
    try {
      const value = JSON.parse(fs.readFileSync(settingsFile, "utf8"));
      if (typeof value?.token !== "string" || !Number.isInteger(value?.port)) return null;
      return { enabled: value.enabled === true, token: value.token, port: value.port };
    } catch {
      return null;
    }
  };
  const cachedTools = () => {
    try {
      const tools = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
      return Array.isArray(tools) ? tools : [];
    } catch {
      return [];
    }
  };
  /** The message goes to NOVIKOV CAD; null means it could not be reached, with the reason. */
  const forward = async (message) => {
    const now = settings();
    if (!now) return { reason: NEVER };
    if (!now.enabled) return { reason: OFF };
    try {
      const response = await request(`http://127.0.0.1:${now.port}/mcp`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${now.token}`,
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      if (response.status === 202) return { body: null };
      if (response.status === 200 && text) return { body: JSON.parse(text) };
      return {
        reason:
          response.status === 401
            ? "NOVIKOV CAD hat den Zugangsschlüssel abgelehnt. Das Programm neu starten oder im Fenster KI-Anschluss einen neuen Schlüssel erzeugen."
            : `NOVIKOV CAD hat die Anfrage abgelehnt (${response.status}).`,
      };
    } catch (error) {
      return {
        reason:
          error?.name === "TimeoutError" ? "NOVIKOV CAD hat nicht rechtzeitig geantwortet." : DOWN,
      };
    }
  };
  /** What the bridge says itself when NOVIKOV CAD cannot answer. */
  const local = (message, reason) => {
    const { id, method } = message;
    const result = (value) => ({ jsonrpc: "2.0", id, result: value });
    switch (method) {
      case "initialize": {
        const asked = message.params?.protocolVersion;
        return result({
          protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "novikov-cad", title: "NOVIKOV CAD", version: "0" },
          instructions: reason,
        });
      }
      case "ping":
        return result({});
      case "tools/list":
        // The tools of the last successful connection: the AI program sees them from its
        // start, also when NOVIKOV CAD is opened only afterwards.
        return result({ tools: cachedTools() });
      case "tools/call":
        return result({ content: [{ type: "text", text: reason }], isError: true });
      default:
        return { jsonrpc: "2.0", id, error: { code: -32603, message: reason } };
    }
  };
  return {
    async handle(line) {
      const text = line.trim();
      if (!text) return;
      let message;
      try {
        message = JSON.parse(text);
      } catch {
        write({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Kein gültiges JSON." },
        });
        return;
      }
      if (typeof message !== "object" || message === null || Array.isArray(message)) {
        write({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Keine JSON-RPC-Nachricht." },
        });
        return;
      }
      const answer = await forward(message);
      // Notifications and responses of the AI program get no answer, reached or not.
      if (message.id === undefined || typeof message.method !== "string") return;
      if (answer.body) {
        if (message.method === "tools/list" && Array.isArray(answer.body.result?.tools))
          try {
            fs.writeFileSync(cacheFile, JSON.stringify(answer.body.result.tools));
          } catch {
            // The list is a convenience for the next start.
          }
        write(answer.body);
        return;
      }
      write(local(message, answer.reason ?? DOWN));
    },
  };
}

function main() {
  const bridge = createBridge({
    folder: settingsFolder(),
    // Standard output carries protocol messages only, one per line.
    write: (message) => process.stdout.write(JSON.stringify(message) + "\n"),
  });
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let open = 0;
  let closed = false;
  const finish = () => closed && open === 0 && process.exit(0);
  lines.on("line", (line) => {
    open++;
    // Messages run side by side: a proposal that waits for the user blocks nothing else.
    void bridge.handle(line).finally(() => {
      open--;
      finish();
    });
  });
  lines.on("close", () => {
    closed = true;
    finish();
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
