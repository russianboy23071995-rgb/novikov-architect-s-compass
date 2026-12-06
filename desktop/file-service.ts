// Desktop PR-D2 (docs/DESKTOP.md): the program side of the project file requests. The app may
// only write to files the user picked in a system dialog (opened, saved under, or in the recent
// list); any other path is refused.
import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from "electron";
import fs from "node:fs";
import path from "node:path";
import {
  CHANNELS,
  type FileResult,
  type OpenedFile,
  type StartChoice,
  type StartTaken,
} from "./bridge-types.ts";
import {
  addRecent,
  describeFileError,
  parseRecent,
  readProjectText,
  withJsonExtension,
  writeFileSafely,
  type RecentEntry,
  type RecentFile,
} from "./files.ts";
import { isInsideApp } from "./protocol.ts";

const FILTERS = [{ name: "Novikov-Projekt", extensions: ["json"] }];

export function registerFileService(options: {
  /** The program window (null until the client has chosen). */
  window: () => BrowserWindow | null;
  /** The client (start window, docs/CLIENT.md); null once the program runs. */
  client: () => BrowserWindow | null;
  devOrigin: string | null;
  /** The client has chosen: start the program window. */
  onStart: () => void;
}) {
  const recentFile = path.join(app.getPath("userData"), "recent-files.json");
  let recent: RecentFile[] = (() => {
    try {
      return parseRecent(fs.readFileSync(recentFile, "utf8"));
    } catch {
      return [];
    }
  })();
  const key = (p: string) =>
    process.platform === "linux" ? path.resolve(p) : path.resolve(p).toLowerCase();
  const chosen = new Set(recent.map((r) => key(r.path)));
  let lastFolder: string | null = recent[0] ? path.dirname(recent[0].path) : null;

  const remember = (file: string) => {
    chosen.add(key(file));
    lastFolder = path.dirname(file);
    recent = addRecent(recent, file);
    app.addRecentDocument(file);
    try {
      fs.writeFileSync(recentFile, JSON.stringify(recent));
    } catch {
      // The list is a convenience; saving the project itself already succeeded.
    }
  };
  const forget = (file: string) => {
    recent = recent.filter((r) => key(r.path) !== key(file));
    try {
      fs.writeFileSync(recentFile, JSON.stringify(recent));
    } catch {
      // see above
    }
  };

  /** Requests count only from the app's own page, in the window the request belongs to. */
  type From = "program" | "client" | "both";
  const fromApp = (event: IpcMainInvokeEvent, from: From) => {
    if (!isInsideApp(event.senderFrame?.url ?? "", options.devOrigin)) return false;
    const program = event.sender === options.window()?.webContents;
    const client = event.sender === options.client()?.webContents;
    return from === "both" ? program || client : from === "program" ? program : client;
  };

  const handle = <T>(
    channel: string,
    run: (event: IpcMainInvokeEvent, ...args: unknown[]) => Promise<T>,
    from: From = "program",
  ) =>
    ipcMain.handle(channel, async (event, ...args): Promise<FileResult<T>> => {
      if (!fromApp(event, from)) return { ok: false, error: "Anfrage nicht aus dem Programm." };
      try {
        return { ok: true, value: await run(event, ...args) };
      } catch (error) {
        return { ok: false, error: describeFileError(error) };
      }
    });

  const open = async (file: string): Promise<OpenedFile> => {
    const { size, text } = await readProjectText(file);
    remember(file);
    return { path: file, name: path.basename(file), size, text };
  };

  handle(CHANNELS.openProject, async () => {
    const window = options.window();
    if (!window) return null;
    const result = await dialog.showOpenDialog(window, {
      title: "Projektdatei öffnen",
      properties: ["openFile"],
      filters: FILTERS,
      ...(lastFolder ? { defaultPath: lastFolder } : {}),
    });
    const file = result.filePaths[0];
    return result.canceled || !file ? null : open(file);
  });

  handle(CHANNELS.openRecent, async (_event, file) => {
    if (typeof file !== "string" || !recent.some((r) => key(r.path) === key(file)))
      throw new Error("Diese Datei steht nicht in der Liste der zuletzt geöffneten.");
    try {
      return await open(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") forget(file);
      throw error;
    }
  });

  handle(CHANNELS.save, async (_event, text, file) => {
    if (typeof text !== "string" || typeof file !== "string" || !chosen.has(key(file)))
      throw new Error("Diese Datei wurde nicht im Programm gewählt. Bitte „Speichern unter“.");
    await writeFileSafely(file, text);
    remember(file);
    return { path: file };
  });

  handle(CHANNELS.saveAs, async (_event, text, suggestedName) => {
    const window = options.window();
    if (typeof text !== "string" || !window) throw new Error("Speichern nicht möglich.");
    const name =
      path.basename(typeof suggestedName === "string" ? suggestedName : "") || "Projekt.json";
    const result = await dialog.showSaveDialog(window, {
      title: "Projektdatei speichern unter",
      defaultPath: path.join(lastFolder ?? app.getPath("documents"), name),
      filters: FILTERS,
      properties: ["showOverwriteConfirmation", "createDirectory"],
    });
    if (result.canceled || !result.filePath) return null;
    const file = withJsonExtension(result.filePath);
    await writeFileSafely(file, text);
    remember(file);
    return { path: file };
  });

  const listed = (file: unknown): file is string =>
    typeof file === "string" && recent.some((r) => key(r.path) === key(file));
  handle(
    CHANNELS.recent,
    async (): Promise<RecentEntry[]> =>
      recent.map((r) => ({ ...r, exists: fs.existsSync(r.path) })),
    "both",
  );

  // Client (docs/CLIENT.md). Choosing a file in the system dialog only marks it as chosen; it is
  // read once, by the program window, when that takes the choice.
  let start: StartChoice | null = null;
  handle(
    CHANNELS.clientPick,
    async () => {
      const client = options.client();
      if (!client) return null;
      const result = await dialog.showOpenDialog(client, {
        title: "Projektdatei öffnen",
        properties: ["openFile"],
        filters: FILTERS,
        ...(lastFolder ? { defaultPath: lastFolder } : {}),
      });
      const file = result.filePaths[0];
      if (result.canceled || !file) return null;
      chosen.add(key(file));
      lastFolder = path.dirname(file);
      return file;
    },
    "client",
  );
  handle(
    CHANNELS.clientChoose,
    async (_event, value) => {
      const choice = (typeof value === "object" && value ? value : {}) as Record<string, unknown>;
      const kind = choice["kind"];
      if (kind === "file") {
        const file = choice["path"];
        if (typeof file !== "string" || !chosen.has(key(file)))
          throw new Error("Diese Datei wurde nicht im Programm gewählt.");
        start = { kind, path: file };
      } else if (kind === "new" || kind === "ifc" || kind === "recovery") start = { kind };
      else throw new Error("Unbekannte Auswahl.");
      options.onStart();
      return true;
    },
    "client",
  );
  handle(
    CHANNELS.clientForget,
    async (_event, file) => {
      if (listed(file)) forget(file);
      return true;
    },
    "client",
  );
  handle(
    CHANNELS.clientShowFile,
    async (_event, file) => {
      if (!listed(file)) throw new Error("Diese Datei steht nicht in der Liste.");
      shell.showItemInFolder(file);
      return true;
    },
    "client",
  );
  /** The program window takes the choice once; a file is read here (and lands in the list). */
  handle(CHANNELS.startTake, async (): Promise<StartTaken | null> => {
    const choice = start;
    start = null;
    if (!choice) return null;
    if (choice.kind !== "file") return choice;
    try {
      return { kind: "file", file: await open(choice.path) };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") forget(choice.path);
      throw error;
    }
  });

  ipcMain.on(CHANNELS.document, (event, value: unknown) => {
    const window = options.window();
    if (!window || event.sender !== window.webContents) return;
    const v = (typeof value === "object" && value ? value : {}) as Record<string, unknown>;
    const file = typeof v["path"] === "string" ? v["path"] : null;
    const edited = v["edited"] === true;
    window.setTitle(
      `${file ? path.basename(file) : "Unbenannt"}${edited ? " •" : ""} – NOVIKOV CAD`,
    );
    if (process.platform === "darwin") {
      window.setRepresentedFilename(file && chosen.has(key(file)) ? file : "");
      window.setDocumentEdited(edited);
    }
  });
}
