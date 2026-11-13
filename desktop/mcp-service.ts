// MCP connection (docs/MCP.md): the switch, the access key and the way from the local HTTP end
// to the app. No app logic lives here: the tools are named and run by the app, which answers
// through the sandboxed bridge.
import { app, ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from "electron";
import fs from "node:fs";
import path from "node:path";
import { CHANNELS, type FileResult, type McpCall, type McpStatus } from "./bridge-types.ts";
import type { McpTool, McpToolResult } from "./mcp-protocol.ts";
import { createMcpServer, mcpUrl, newMcpToken, parseMcpSettings } from "./mcp-server.ts";
import { isInsideApp } from "./protocol.ts";

/** The app answers quickly, waits for the user up to 45 s with a proposal (docs/MCP.md, part
 * 2), or not at all (window closed, page reloading). */
const ANSWER_TIMEOUT_MS = 60_000;

export function registerMcpService(options: {
  window: () => BrowserWindow | null;
  devOrigin: string | null;
}) {
  const file = path.join(app.getPath("userData"), "mcp.json");
  let settings = parseMcpSettings(
    (() => {
      try {
        return fs.readFileSync(file, "utf8");
      } catch {
        return null;
      }
    })(),
  );
  let error: string | null = null;
  const store = () => {
    try {
      fs.writeFileSync(file, JSON.stringify(settings), { mode: 0o600 });
    } catch {
      // The connection works for this run; the switch is asked again next time.
    }
  };

  // Requests to the app wait here for their answer.
  let sequence = 0;
  const waiting = new Map<number, (value: unknown) => void>();
  const ask = <T>(
    call: { kind: "list" } | { kind: "call"; name: string; args: unknown },
  ): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const contents = options.window()?.webContents;
      if (!contents || contents.isDestroyed())
        return reject(new Error("In NOVIKOV CAD ist kein Projektfenster offen."));
      const id = ++sequence;
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error("NOVIKOV CAD hat nicht geantwortet."));
      }, ANSWER_TIMEOUT_MS);
      waiting.set(id, (value) => {
        clearTimeout(timer);
        resolve(value as T);
      });
      const message: McpCall = { ...call, id };
      contents.send(CHANNELS.mcpCall, message);
    });

  const server = createMcpServer({
    settings: () => settings,
    server: { name: "novikov-cad", title: "NOVIKOV CAD", version: app.getVersion() },
    host: {
      list: () => ask<McpTool[]>({ kind: "list" }),
      call: (name, args) => ask<McpToolResult>({ kind: "call", name, args }),
    },
  });

  // The bridge lies in the project folder next to the compiled shell (scripts/); a packaged
  // program does not carry it yet.
  const bridgeFile = path.join(__dirname, "..", "scripts", "novikov-mcp-bridge.mjs");
  const bridge = fs.existsSync(bridgeFile) ? bridgeFile : null;
  const status = (): McpStatus => ({
    enabled: settings.enabled,
    running: server.port !== null,
    url: mcpUrl(server.port ?? settings.port),
    token: settings.token,
    error,
    bridge,
  });
  const apply = async () => {
    await server.stop();
    error = null;
    if (!settings.enabled) return;
    try {
      await server.start(settings.port);
    } catch (reason) {
      error = reason instanceof Error ? reason.message : "KI-Anschluss konnte nicht starten.";
    }
  };

  const fromApp = (event: IpcMainInvokeEvent | Electron.IpcMainEvent) =>
    isInsideApp(event.senderFrame?.url ?? "", options.devOrigin) &&
    event.sender === options.window()?.webContents;
  const handle = (channel: string, run: (...args: unknown[]) => Promise<void>) =>
    ipcMain.handle(channel, async (event, ...args): Promise<FileResult<McpStatus>> => {
      if (!fromApp(event)) return { ok: false, error: "Anfrage nicht aus dem Programm." };
      await run(...args);
      return { ok: true, value: status() };
    });

  handle(CHANNELS.mcpStatus, async () => {});
  handle(CHANNELS.mcpEnable, async (enabled) => {
    settings = { ...settings, enabled: enabled === true };
    store();
    await apply();
  });
  // A new key locks out every AI that was connected with the old one.
  handle(CHANNELS.mcpRenew, async () => {
    settings = { ...settings, token: newMcpToken() };
    store();
  });
  ipcMain.on(CHANNELS.mcpAnswer, (event, id: unknown, value: unknown) => {
    if (!fromApp(event) || typeof id !== "number") return;
    const resolve = waiting.get(id);
    waiting.delete(id);
    resolve?.(value);
  });

  app.on("will-quit", () => void server.stop());
  return apply();
}
