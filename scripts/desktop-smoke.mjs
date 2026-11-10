// Desktop PR-D3 (docs/DESKTOP.md): start test of the packaged program.
//   node scripts/desktop-smoke.mjs <program executable>
// Starts it with a fresh profile, drives it over the built-in DevTools port and checks: the app
// loads under novikov://app/, the bridge is there and answers, no Node in the window, no errors.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const executable = process.argv[2];
if (!executable || !fs.existsSync(executable)) {
  console.error(`Programm nicht gefunden: ${executable}`);
  process.exit(2);
}
const port = 9339;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "novikov-smoke-"));
const child = spawn(executable, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`], {
  stdio: "ignore",
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const stop = () => {
  if (process.platform === "win32")
    spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGKILL");
};

async function page() {
  for (let i = 0; i < 120; i++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const found = targets.find((t) => t.type === "page" && t.url.startsWith("novikov://app/"));
      if (found) return found;
    } catch {
      // not listening yet
    }
    await wait(500);
  }
  throw new Error("Das Programmfenster mit novikov://app/ erschien nicht innerhalb von 60 s.");
}

const report = { executable, platform: process.platform, problems: [] };
try {
  const target = await page();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener("open", r, { once: true });
    ws.addEventListener("error", j, { once: true });
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method === "Runtime.exceptionThrown")
      errors.push(
        msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text,
      );
    else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error")
      errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
    else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error")
      errors.push(
        `${msg.params.entry.source}: ${msg.params.entry.text} ${msg.params.entry.url ?? ""}`,
      );
  });
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  // Reload with the listeners attached, so errors during start are seen.
  await send("Page.reload", {});
  await wait(1000);
  report.loaded = await evaluate(`new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      if (document.querySelectorAll("button").length > 40) resolve(true);
      else if (performance.now() - started > 60000) resolve(false);
      else setTimeout(check, 250);
    };
    check();
  })`);
  await wait(2000);
  report.page = await evaluate(`(async () => {
    const bridge = window.novikovDesktop;
    const recent = bridge ? await bridge.files.recent() : null;
    const canvas = document.createElement("canvas");
    return {
      url: location.href,
      bridge: !!bridge,
      platform: bridge?.platform,
      electron: bridge?.versions.electron,
      recentAnswer: recent?.ok === true,
      node: typeof require !== "undefined" || typeof process !== "undefined",
      webgl: !!canvas.getContext("webgl"),
      menu: [...document.querySelectorAll("button")].some((b) => b.textContent.trim() === "Datei"),
    };
  })()`);
  report.errors = errors;
  ws.close();
  if (!report.loaded) report.problems.push("App nicht vollständig geladen");
  if (!report.page?.bridge) report.problems.push("Brücke fehlt");
  if (!report.page?.recentAnswer) report.problems.push("Brücke antwortet nicht (Zuletzt geöffnet)");
  if (report.page?.node) report.problems.push("Node im Fenster sichtbar");
  if (errors.length) report.problems.push(`${errors.length} Fehler in der Konsole`);
} catch (error) {
  report.problems.push(error instanceof Error ? error.message : String(error));
} finally {
  stop();
  await wait(1000);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
console.log(JSON.stringify(report, null, 2));
if (report.problems.length) {
  console.error(`Starttest fehlgeschlagen: ${report.problems.join("; ")}`);
  process.exit(1);
}
console.log("Starttest bestanden.");
