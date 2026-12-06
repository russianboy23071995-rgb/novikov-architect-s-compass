// Desktop shell (docs/DESKTOP.md): the start screen, the client (docs/CLIENT.md) and the program
// window with the unchanged app. No app logic lives here; the app never gets Node access, only
// the sandboxed bridge in preload.ts.
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  protocol,
  screen,
  session,
  shell,
} from "electron";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  APP_ORIGIN,
  APP_SCHEME,
  CONTENT_SECURITY_POLICY,
  contentType,
  isExternalLink,
  isInsideApp,
  rendererFile,
} from "./protocol.ts";
import { CHANNELS } from "./bridge-types.ts";
import { registerFileService } from "./file-service.ts";
import { registerMcpService } from "./mcp-service.ts";
import { initialWindow, MIN_HEIGHT, MIN_WIDTH, parseWindowState } from "./window-state.ts";
import { splashHtml, supportsAcrylic } from "./splash-page.ts";

const devUrl = process.env["NOVIKOV_DEV_URL"] || null;
const devOrigin = devUrl ? new URL(devUrl).origin : null;
const rendererRoot = path.join(__dirname, "renderer");
const isMac = process.platform === "darwin";
let closingAfterSave = false;
/** The start screen stays at least this long before the client appears (docs/CLIENT.md, CL1). */
const SPLASH_MS = 3000;
const appUrl = (route: string) => (devUrl ? new URL(route, devUrl).href : `${APP_ORIGIN}${route}`);
const webPreferences = () => ({
  preload: path.join(__dirname, "preload.js"),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webSecurity: true,
  spellcheck: false,
});

/** Permissions the app may use; everything else (camera, location, notifications …) is denied. */
const ALLOWED_PERMISSIONS = new Set(["clipboard-sanitized-write", "fullscreen"]);

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
      codeCache: true,
    },
  },
]);

const stateFile = () => path.join(app.getPath("userData"), "window-state.json");

function readState() {
  try {
    return parseWindowState(fs.readFileSync(stateFile(), "utf8"));
  } catch {
    return null;
  }
}

function writeState(window: BrowserWindow) {
  try {
    const bounds = window.getNormalBounds();
    fs.writeFileSync(stateFile(), JSON.stringify({ ...bounds, maximized: window.isMaximized() }));
  } catch {
    // Remembering the window is a convenience; a failure must never block closing.
  }
}

function openExternal(url: string) {
  if (isExternalLink(url)) void shell.openExternal(url);
}

function serveApp() {
  protocol.handle(APP_SCHEME, async (request) => {
    const file = rendererFile(rendererRoot, request.url);
    if (!file) return new Response("Not found", { status: 404 });
    try {
      const body = await fs.promises.readFile(file);
      return new Response(body, {
        headers: {
          "content-type": contentType(file),
          "content-security-policy": CONTENT_SECURITY_POLICY,
          "x-content-type-options": "nosniff",
        },
      });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  });
}

/**
 * Start screen (docs/INSTALLER.md, LG3): frosted glass with the N until the main window is ready.
 * Without the logo file or on any error the program starts as before, without it.
 */
function createSplash(): BrowserWindow | null {
  try {
    const glass = supportsAcrylic(process.platform, os.release());
    const page = splashHtml(fs.readFileSync(path.join(__dirname, "logo.svg"), "utf8"), glass);
    const splash = new BrowserWindow({
      width: 340,
      height: 260,
      center: true,
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      show: true,
      title: "NOVIKOV CAD",
      icon: path.join(__dirname, "icon.png"),
      ...(glass
        ? { backgroundMaterial: "acrylic" as const, backgroundColor: "#00000000" }
        : { backgroundColor: "#ffffff" }),
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        javascript: false,
        spellcheck: false,
      },
    });
    splash.webContents.on("will-navigate", (event) => event.preventDefault());
    void splash.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(page));
    return splash;
  } catch {
    return null;
  }
}

/**
 * Shows a window once the app has painted and finished loading, so no empty window appears; at
 * the latest after 20 s (e.g. when loading fails). `reveal` decides the moment.
 */
function revealWhenLoaded(window: BrowserWindow, reveal: (show: () => void) => void) {
  let painted = false,
    loaded = false,
    revealed = false;
  const ready = (force = false) => {
    if (revealed || (!force && !(painted && loaded))) return;
    revealed = true;
    reveal(() => {
      if (!window.isDestroyed()) window.show();
    });
  };
  window.once("ready-to-show", () => {
    painted = true;
    ready();
  });
  window.webContents.once("did-finish-load", () => {
    loaded = true;
    ready();
  });
  setTimeout(() => ready(true), 20_000);
}

/** Navigation stays inside the app; links leave for the browser; F12 in development. */
function guardContents(window: BrowserWindow) {
  const contents = window.webContents;
  contents.on("will-navigate", (event, url) => {
    if (isInsideApp(url, devOrigin)) return;
    event.preventDefault();
    openExternal(url);
  });
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
  if (!app.isPackaged)
    contents.on("before-input-event", (_event, input) => {
      if (input.type === "keyDown" && input.key === "F12") contents.toggleDevTools();
    });
}

/**
 * Client (docs/CLIENT.md, CL1/CL2): the smaller start window where projects are opened. Frosted
 * glass on Windows 11, no classic title bar; the window buttons stay the system's own.
 */
function createClient(reveal: (show: () => void) => void) {
  const glass = supportsAcrylic(process.platform, os.release());
  const client = new BrowserWindow({
    width: 960,
    height: 600,
    minWidth: 760,
    minHeight: 480,
    center: true,
    show: false,
    fullscreenable: false,
    title: "NOVIKOV CAD",
    icon: path.join(__dirname, "icon.png"),
    ...(isMac
      ? { titleBarStyle: "hiddenInset" as const }
      : {
          titleBarStyle: "hidden" as const,
          titleBarOverlay: { color: "#00000000", symbolColor: "#1d2430", height: 40 },
        }),
    ...(glass
      ? { backgroundMaterial: "acrylic" as const, backgroundColor: "#00000000" }
      : { backgroundColor: "#f3f5f7" }),
    webPreferences: webPreferences(),
  });
  if (!isMac) client.setMenu(null);
  client.on("page-title-updated", (event) => event.preventDefault());
  revealWhenLoaded(client, reveal);
  guardContents(client);
  void client.loadURL(appUrl("/start"));
  return client;
}

/** `reveal` decides when the loaded window appears; default at once. */
function createWindow(reveal: (show: () => void) => void = (show) => show()) {
  const state = initialWindow(
    readState(),
    screen.getAllDisplays().map((d) => d.workArea),
  );
  const window = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    show: false,
    title: "Unbenannt – NOVIKOV CAD",
    backgroundColor: "#ffffff",
    // Program icon (docs/INSTALLER.md); copied next to main.js by scripts/desktop.mjs.
    icon: path.join(__dirname, "icon.png"),
    webPreferences: webPreferences(),
  });
  // The app has its own menu bar; Windows shows no second one.
  if (!isMac) window.setMenu(null);
  if (state.maximized) window.maximize();
  revealWhenLoaded(window, reveal);
  // The title follows the project file (file-service.ts), not the page title.
  window.on("page-title-updated", (event) => event.preventDefault());
  // Stored on every change (debounced), so a crash or a close from the page keeps it too.
  let pending: ReturnType<typeof setTimeout> | undefined;
  const remember = () => {
    clearTimeout(pending);
    pending = setTimeout(() => writeState(window), 500);
  };
  for (const event of ["resize", "move", "maximize", "unmaximize"] as const)
    window.on(event as "resize", remember);
  window.on("close", () => {
    clearTimeout(pending);
    writeState(window);
  });

  const contents = window.webContents;
  guardContents(window);
  // The app's unsaved-changes guard (beforeunload) would otherwise silently block closing.
  // "Speichern" keeps the window open and asks the app to save; after a written file the app
  // answers with closeAfterSave and the window closes (PR-D2).
  contents.on("will-prevent-unload", (event) => {
    if (closingAfterSave) {
      event.preventDefault();
      return;
    }
    const choice = dialog.showMessageBoxSync(window, {
      type: "question",
      title: "Ungespeicherte Änderungen",
      message: "Das Projekt hat ungespeicherte Änderungen.",
      detail: "Ohne Speichern gehen sie beim Schließen verloren.",
      buttons: ["Speichern", "Nicht speichern", "Abbrechen"],
      defaultId: 0,
      cancelId: 2,
      noLink: true,
    });
    if (choice === 1) event.preventDefault();
    else if (choice === 0) contents.send(CHANNELS.saveRequest);
  });

  void window.loadURL(appUrl("/"));
  return window;
}

function installMenu() {
  // macOS needs an application and edit menu for Quit, Hide and copy/paste in text fields.
  Menu.setApplicationMenu(
    isMac
      ? Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }])
      : null,
  );
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let main: BrowserWindow | null = null;
  let client: BrowserWindow | null = null;
  app.on("second-instance", () => {
    const front = main ?? client;
    if (!front) return;
    if (front.isMinimized()) front.restore();
    front.focus();
  });
  app.on("web-contents-created", (_event, contents) => {
    contents.on("will-attach-webview", (event) => event.preventDefault());
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(() => {
    // First the start screen, then the client; the program window only after a choice there
    // (docs/INSTALLER.md LG3, docs/CLIENT.md CL1).
    const splash = createSplash();
    const splashAt = Date.now();
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) =>
      callback(ALLOWED_PERMISSIONS.has(permission)),
    );
    session.defaultSession.setPermissionCheckHandler((_contents, permission) =>
      ALLOWED_PERMISSIONS.has(permission),
    );
    installMenu();
    serveApp();
    // The program window appears once loaded; then the client closes.
    const startProgram = () => {
      if (main) return;
      main = createWindow((show) => {
        show();
        if (client && !client.isDestroyed()) client.destroy();
      });
      main.on("closed", () => (main = null));
    };
    registerFileService({
      window: () => main,
      client: () => client,
      devOrigin,
      onStart: startProgram,
    });
    void registerMcpService({ window: () => main, devOrigin });
    ipcMain.on(CHANNELS.closeAfterSave, (event) => {
      if (!main || event.sender !== main.webContents) return;
      closingAfterSave = true;
      main.close();
    });
    client = createClient((show) => {
      // The start screen stays SPLASH_MS, then the client takes its place.
      setTimeout(
        () => {
          show();
          if (splash && !splash.isDestroyed()) splash.destroy();
        },
        Math.max(0, SPLASH_MS - (Date.now() - splashAt)),
      );
    });
    client.on("closed", () => (client = null));
  });
}
