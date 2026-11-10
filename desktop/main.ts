// Desktop shell (docs/DESKTOP.md): one window with the unchanged app. No app logic lives here;
// the app never gets Node access, only the sandboxed bridge in preload.ts.
import { app, BrowserWindow, dialog, Menu, protocol, screen, session, shell } from "electron";
import fs from "node:fs";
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
import { initialWindow, MIN_HEIGHT, MIN_WIDTH, parseWindowState } from "./window-state.ts";

const devUrl = process.env["NOVIKOV_DEV_URL"] || null;
const devOrigin = devUrl ? new URL(devUrl).origin : null;
const rendererRoot = path.join(__dirname, "renderer");
const isMac = process.platform === "darwin";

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

function createWindow() {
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
    title: "NOVIKOV CAD",
    backgroundColor: "#ffffff",
    icon: path.join(rendererRoot, "favicon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
    },
  });
  // The app has its own menu bar; Windows shows no second one.
  if (!isMac) window.setMenu(null);
  if (state.maximized) window.maximize();
  window.once("ready-to-show", () => window.show());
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
  contents.on("will-navigate", (event, url) => {
    if (isInsideApp(url, devOrigin)) return;
    event.preventDefault();
    openExternal(url);
  });
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: "deny" };
  });
  // The app's unsaved-changes guard (beforeunload) would otherwise silently block closing.
  contents.on("will-prevent-unload", (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: "question",
      title: "Ungespeicherte Änderungen",
      message: "Das Projekt hat ungespeicherte Änderungen.",
      detail: "Beim Schließen gehen sie verloren, sofern sie nicht gespeichert sind.",
      buttons: ["Verwerfen und schließen", "Abbrechen"],
      defaultId: 1,
      cancelId: 1,
      noLink: true,
    });
    if (choice === 0) event.preventDefault();
  });
  if (!app.isPackaged)
    contents.on("before-input-event", (_event, input) => {
      if (input.type === "keyDown" && input.key === "F12") contents.toggleDevTools();
    });

  void window.loadURL(devUrl ?? `${APP_ORIGIN}/`);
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
  app.on("second-instance", () => {
    if (!main) return;
    if (main.isMinimized()) main.restore();
    main.focus();
  });
  app.on("web-contents-created", (_event, contents) => {
    contents.on("will-attach-webview", (event) => event.preventDefault());
  });
  app.on("window-all-closed", () => app.quit());
  void app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) =>
      callback(ALLOWED_PERMISSIONS.has(permission)),
    );
    session.defaultSession.setPermissionCheckHandler((_contents, permission) =>
      ALLOWED_PERMISSIONS.has(permission),
    );
    installMenu();
    serveApp();
    main = createWindow();
    main.on("closed", () => (main = null));
  });
}
