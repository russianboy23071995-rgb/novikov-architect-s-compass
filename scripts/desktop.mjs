// Desktop program (docs/DESKTOP.md).
//   node scripts/desktop.mjs build   static app (SPA shell) + compiled shell into desktop-dist/
//   node scripts/desktop.mjs start   build, then open the program
//   node scripts/desktop.mjs dist    build, then the installer for this system (electron-builder,
//                                    electron-builder.yml) into release/
//   node scripts/desktop.mjs dev     compile the shell only and open it on the running dev server
//                                    (NOVIKOV_DEV_URL, default http://localhost:8080)
// Extra arguments after the command are passed to Electron (e.g. --remote-debugging-port=9333).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = path.join(root, "desktop-dist");
const require = createRequire(import.meta.url);
const [command = "start", ...electronArgs] = process.argv.slice(2);
/** Version of the desktop program (installer name, About). */
const DESKTOP_VERSION = "0.1.0";

function run(file, args, env = {}) {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function compileShell() {
  fs.rmSync(out, { recursive: true, force: true });
  run(path.join(root, "node_modules/typescript/bin/tsc"), ["-p", "desktop/tsconfig.json"]);
  fs.writeFileSync(
    path.join(out, "package.json"),
    JSON.stringify(
      {
        name: "novikov-cad",
        productName: "NOVIKOV CAD",
        version: DESKTOP_VERSION,
        description: "NOVIKOV CAD – BIM-Arbeitsplatz",
        author: "NOVIKOV",
        type: "commonjs",
        main: "main.js",
      },
      null,
      2,
    ),
  );
}

/** The program icon for the window and taskbar (docs/INSTALLER.md). */
function copyIcon() {
  fs.copyFileSync(path.join(root, "desktop/build/icon.png"), path.join(out, "icon.png"));
  // Logo for the start screen (desktop/splash-page.ts).
  fs.copyFileSync(path.join(root, "desktop/build/logo.svg"), path.join(out, "logo.svg"));
}

function buildRenderer() {
  run(path.join(root, "node_modules/vite/bin/vite.js"), ["build"], { NOVIKOV_DESKTOP: "1" });
  const publicDir = path.join(root, ".output/public");
  if (!fs.existsSync(path.join(publicDir, "_shell.html")))
    throw new Error("Desktop-Build: .output/public/_shell.html fehlt (SPA-Modus nicht aktiv?).");
  fs.cpSync(publicDir, path.join(out, "renderer"), { recursive: true });
}

function launch(env = {}) {
  const electron = require("electron");
  const result = spawnSync(electron, [out, ...electronArgs], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  process.exit(result.status ?? 0);
}

if (command === "build" || command === "start" || command === "dist") {
  compileShell();
  copyIcon();
  buildRenderer();
  if (command === "start") launch();
  if (command === "dist")
    run(path.join(root, "node_modules/electron-builder/cli.js"), [
      "--projectDir",
      out,
      "--config",
      path.join(root, "electron-builder.yml"),
      "--publish",
      "never",
      ...electronArgs,
    ]);
} else if (command === "dev") {
  compileShell();
  launch({ NOVIKOV_DEV_URL: process.env.NOVIKOV_DEV_URL || "http://localhost:8080" });
} else {
  console.error(`Unbekannter Befehl: ${command} (build | start | dev)`);
  process.exit(1);
}
