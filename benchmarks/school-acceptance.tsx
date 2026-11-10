import { releasedDerivedCount } from "../src/domain/project/derived-cache.ts";
import { createRoot } from "react-dom/client";
import { CadWorkspace } from "../src/components/cad/CadWorkspace";
import { serializeProject } from "../src/lib/bim/model";
import { previewCreateReference } from "../src/application/references/actions";
import { selectWorkingStorey } from "../src/application/storeys/working-storey";
import type { Project } from "../src/domain/project/schema";
import { schoolPlanCounts, schoolPlanFixture } from "./school-plan-fixture";
import { schoolFixture } from "./school-fixture";
import { GESAMT_IMAGES, gesamtCounts, gesamtFixture } from "./gesamt-fixture";
import "../src/styles.css";

/** Acceptance run on the five-storey school (user decision 25.10.2026). The real production
 * CadWorkspace on an isolated origin; the script drives it only through user paths (file open
 * dialog, keyboard, command bar, buttons, pointer events) and observes timing, long tasks,
 * heap and errors. Nothing in the workspace, model or adapters is replaced. Downloads are not
 * written to disk: the saved file is captured in memory for the reopen step.
 */
if (!import.meta.env.PROD || location.port !== "8085")
  throw new Error("Use the isolated production workspace on port 8085");

const params = new URLSearchParams(location.search);
const size = (params.get("size") ?? "s") as "s" | "l" | "x" | "g";
// g: the school model of x with every newer feature (benchmarks/gesamt-fixture.ts, GESAMTNACHWEIS).
const synthetic = size === "x" || size === "g";
const withImages = params.get("images") !== "0";
const RESULT_KEY = `school-run-${size}`;
const PROJECT_ID = synthetic ? "school" : "school-plan";
const idle = async (ms: number) => {
  await new Promise((r) => setTimeout(r, ms));
  return heapMB();
};

// --- observation -----------------------------------------------------------------------
const errors: { at: string; text: string }[] = [];
let currentStep = "start";
const originalError = console.error;
console.error = (...args: unknown[]) => {
  errors.push({ at: currentStep, text: String(args[0]).slice(0, 300) });
  originalError(...args);
};
addEventListener("error", (e) => errors.push({ at: currentStep, text: "uncaught " + e.message }));
addEventListener("unhandledrejection", (e) =>
  errors.push({ at: currentStep, text: "rejection " + String(e.reason).slice(0, 300) }),
);
let longTaskMs = 0,
  lastLongTaskEnd = 0;
if (PerformanceObserver.supportedEntryTypes.includes("longtask"))
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      longTaskMs += entry.duration;
      lastLongTaskEnd = Math.max(lastLongTaskEnd, entry.startTime + entry.duration);
    }
  }).observe({ entryTypes: ["longtask"] });
const heapMB = () => {
  const memory = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return memory ? Math.round((memory.usedJSHeapSize / 1048576) * 10) / 10 : null;
};
// Capture the project download instead of writing a file.
let captured: { text: string; at: number } | null = null;
const nativeClick = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
  if (this.download && this.href.startsWith("blob:")) {
    void fetch(this.href)
      .then((r) => r.text())
      .then((text) => (captured = { text, at: performance.now() }));
    return;
  }
  nativeClick.call(this);
};

// fresh=1: start without records of earlier runs, so no background recovery check overlaps.
async function clearStorage() {
  for (const db of await indexedDB.databases())
    await new Promise((r) => {
      const request = indexedDB.deleteDatabase(db.name!);
      request.onsuccess = request.onerror = request.onblocked = r;
    });
  localStorage.clear();
}
void (
  params.get("fresh") === "1" && !sessionStorage.getItem(`${RESULT_KEY}-reload`)
    ? clearStorage()
    : Promise.resolve()
).then(() => createRoot(document.getElementById("root")!).render(<CadWorkspace />));

// --- helpers -----------------------------------------------------------------------------
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const paint = async () => {
  await frame();
  await frame();
};
async function until(check: () => boolean, timeout = 60000) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > timeout) throw new Error("Zeitüberschreitung");
    await frame();
  }
}
// Hidden tabs keep their drawing area (docs/TABS.md); only shown elements count.
const label = (text: string) =>
  [...document.querySelectorAll<HTMLElement>(`[aria-label="${text}"]`)].find(
    (e) => !e.closest("[data-hidden-tab]"),
  ) ?? null;
// Text or accessible name: the on-demand menu shows symbols only (OD1).
const button = (text: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => (b.textContent?.trim() === text || b.getAttribute("aria-label") === text) && !b.disabled,
  );
const element = (kind: string, id: string) => label(`Select ${kind} ${id}`);
const bodyText = () => document.body.innerText;
const centre = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      buttons: type === "pointermove" ? 0 : 1,
      isPrimary: true,
    }),
  );
}
function click(target: Element, at = centre(target)) {
  pointer(target, "pointerdown", at.x, at.y);
  pointer(target, "pointerup", at.x, at.y);
  target.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y }),
  );
}
/** Entry of the Datei menu (Öffnen and IFC moved there with Variante 2, V2). */
async function fileMenuItem(text: string) {
  click(button("Datei")!);
  // The menu opens on the next render; wait for its entry instead of looking at once.
  const find = () =>
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((e) =>
      e.textContent?.trim().startsWith(text),
    );
  await until(() => !!find(), 5000).catch(() => {
    throw new Error(`Menüpunkt ${text} fehlt`);
  });
  click(find()!);
}
/** Storey row of the navigator: its name, followed by the level (V8). */
const storeyRow = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.querySelector(".truncate")?.textContent?.trim() === name,
  );
function key(k: string, ctrl = false) {
  dispatchEvent(new KeyboardEvent("keydown", { key: k, ctrlKey: ctrl, bubbles: true }));
}
const planSvg = () =>
  (element("wall", targets.wall) as SVGGraphicsElement | null)?.ownerSVGElement ?? null;
function screen(point: { x: number; y: number }) {
  const svg = planSvg()!;
  const p = new DOMPoint(point.x, -point.y).matrixTransform(svg.getScreenCTM()!);
  return { x: p.x, y: p.y };
}
function setInput(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
const openCount = () => document.querySelectorAll('[aria-label^="Select "]').length;
// Z axis of the shared movement controls (3D group move); enabled once the origin is picked.
const zButton = () =>
  [...document.querySelectorAll<HTMLButtonElement>('[aria-label="Bewegungsachsen"] button')].find(
    (b) => b.title.startsWith("Z-Versatz") && !b.disabled,
  );
async function sha256(text: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, "0")).join("");
}
// IFC content without the header line that carries the export time.
const ifcBody = (text: string) =>
  text
    .split("\n")
    .filter((line) => !line.startsWith("FILE_NAME("))
    .join("\n");
const ifcCount = (text: string, entity: string) => text.split(`=${entity}(`).length - 1;
type SavedProject = {
  storeys: {
    walls: { id: string; baseOffset?: number }[];
    windows: unknown[];
    doors?: unknown[];
  }[];
};
/** Save and IFC export through the toolbar, captured in memory (no download to disk). */
async function captureFiles(name: string) {
  const files: { project?: string | undefined; ifc?: string | undefined } = {};
  for (const [key, control] of [
    ["project", "Save project"],
    ["ifc", "Export IFC"],
  ] as const) {
    captured = null;
    await step(
      `${name} – ${key === "project" ? "Datei" : "IFC"}`,
      () => (control === "Export IFC" ? fileMenuItem("IFC exportieren") : click(label(control)!)),
      () => !!captured,
    );
    files[key] = (captured as { text: string } | null)?.text;
  }
  return files;
}

// --- model ---------------------------------------------------------------------------------
async function noiseImage(seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 1000;
  const context = canvas.getContext("2d")!;
  const data = context.createImageData(canvas.width, canvas.height);
  let s = seed;
  for (let i = 0; i < data.data.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    data.data[i] = i % 4 === 3 ? 255 : s >>> 24;
  }
  context.putImageData(data, 0, 0);
  const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/png"));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { data: btoa(binary), bytes: bytes.length, width: canvas.width, height: canvas.height };
}
/** The 7 images of the g model, 4000 × 4000 px, striped like the Node version (gesamt-images.ts). */
async function gesamtCanvasImages() {
  const images: { data: string }[] = [];
  for (let i = 0; i < GESAMT_IMAGES.count; i++) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = GESAMT_IMAGES.pixels;
    const context = canvas.getContext("2d")!;
    const shade = 230 - i * 9;
    context.fillStyle = `rgb(${shade},${shade},${shade})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgb(40,40,40)";
    for (let x = 0; x < canvas.width; x += 33) context.fillRect(x, 0, 1, canvas.height);
    const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/png"));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (let k = 0; k < bytes.length; k += 0x8000)
      binary += String.fromCharCode(...bytes.subarray(k, k + 0x8000));
    images.push({ data: btoa(binary) });
  }
  return images;
}
async function buildModel(): Promise<{ project: Project; imageBytes: number }> {
  let p =
    size === "g"
      ? gesamtFixture(20000, withImages ? await gesamtCanvasImages() : [])
      : size === "x"
        ? schoolFixture(20000)
        : schoolPlanFixture(size === "l" ? { wings: 3, desksPerRoom: 50 } : {});
  let imageBytes = 0;
  // The g model brings its own images (7 × 4000 × 4000 px).
  if (withImages && size !== "g")
    for (const [i, s] of p.storeys.entries()) {
      const image = await noiseImage(i + 1);
      imageBytes += image.bytes;
      p = selectWorkingStorey(p, p, s.id);
      p = previewCreateReference(p, p, {
        projectId: p.id,
        asset: {
          id: `scan-${s.id}`,
          mimeType: "image/png",
          pixelWidth: image.width,
          pixelHeight: image.height,
          data: image.data,
        },
        reference: {
          id: `scan-ref-${s.id}`,
          kind: "image-reference",
          assetId: `scan-${s.id}`,
          layerId: p.defaultLayerIds.line,
          origin: { x: -2, y: -2 },
          rotation: 0,
          metresPerPixel: 0.05,
        },
      });
    }
  return {
    project: selectWorkingStorey(p, p, synthetic ? "s2" : "s0"),
    imageBytes,
  };
}
const targets = synthetic
  ? {
      wall: "s2-b0",
      lengths: ["3 m", "3,5 m"],
      window: "s2-win0",
      door: null as string | null,
      line: "s2-line0",
      partition: null as { x: number; y: number } | null,
      storeys: ["Geschoss 0", "Geschoss 1", "Geschoss 3", "Geschoss 4", "Geschoss 2"],
      home: "Geschoss 2",
    }
  : {
      wall: "s0-w0-par-n3",
      lengths: ["8 m", "8,2 m"],
      window: "s0-w0-win-s0a",
      door: "s0-w0-door-n2" as string | null,
      line: "s0-w0-desk-s0-0",
      partition: { x: 25, y: 4.45 } as { x: number; y: number } | null,
      storeys: [
        "1. Obergeschoss",
        "2. Obergeschoss",
        "3. Obergeschoss",
        "4. Obergeschoss",
        "Erdgeschoss",
      ],
      home: "Erdgeschoss",
    };

// --- steps ---------------------------------------------------------------------------------
type StepResult = {
  step: string;
  ms: number;
  longTaskMs: number;
  heapMB: number | null;
  ok: boolean;
  note?: string;
};
const results: StepResult[] = [];
async function step(name: string, action: () => unknown, check: () => boolean, timeout?: number) {
  currentStep = name;
  const lt = longTaskMs,
    t0 = performance.now();
  let ok = true,
    note: string | undefined;
  try {
    await action();
    await until(check, timeout);
    await paint();
  } catch (e) {
    ok = false;
    note = e instanceof Error ? e.message : String(e);
  }
  const r = {
    step: name,
    ms: Math.round((performance.now() - t0) * 10) / 10,
    longTaskMs: Math.round(longTaskMs - lt),
    heapMB: heapMB(),
    ok,
    ...(note ? { note } : {}),
  };
  results.push(r);
  return r;
}
async function select(kind: string, id: string) {
  await step(
    `Auswahl ${kind}`,
    async () => {
      await until(() => !!element(kind, id), 10000);
      click(element(kind, id)!);
    },
    () => element(kind, id)?.getAttribute("aria-pressed") === "true",
  );
}
/** Plan lines have no button of their own until selected (docs/DXF_IMPORT.md, Geschwindigkeit):
 * the line is clicked where it lies, on the line blocks under that point. */
async function selectLine(id: string, at: { x: number; y: number }) {
  await step(
    "Auswahl line",
    async () => {
      await until(() => !!planSvg(), 10000);
      const p = screen(at);
      for (const block of document.elementsFromPoint(p.x, p.y)) {
        if (!block.hasAttribute("data-line-block")) continue;
        click(block, p);
        await paint();
        if (element("line", id)?.getAttribute("aria-pressed") === "true") break;
      }
    },
    () => element("line", id)?.getAttribute("aria-pressed") === "true",
  );
}
async function command(name: string, text: string) {
  const input = label("Modellbefehl") as HTMLInputElement;
  await step(
    `${name} – Vorschau`,
    () => {
      input.focus();
      setInput(input, text);
      input.form!.requestSubmit();
    },
    () => !!button("Übernehmen"),
  );
  await step(
    `${name} – Übernehmen`,
    () => click(button("Übernehmen")!),
    () => !button("Übernehmen"),
  );
}
async function openFile(name: string, text: string) {
  const input = label("Projektdatei auswählen") as HTMLInputElement;
  const transfer = new DataTransfer();
  transfer.items.add(new File([text], "schule.json", { type: "application/json" }));
  await step(
    `${name} – Datei prüfen`,
    () => {
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    },
    () => !!button("Projekt laden"),
    120000,
  );
  await step(
    `${name} – Projekt laden`,
    () => click(button("Projekt laden")!),
    () => !button("Projekt laden") && !!element("wall", targets.wall),
    120000,
  );
}
function summary(project: Project, imageBytes: number, fileBytes: number) {
  return {
    size,
    withImages,
    counts: size === "g" ? gesamtCounts(project) : size === "x" ? null : schoolPlanCounts(project),
    imageBytes,
    fileMB: Math.round((fileBytes / 1048576) * 100) / 100,
    userAgent: navigator.userAgent,
  };
}
function stats(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
  return { n: s.length, median: at(0.5), p95: at(0.95), max: s[s.length - 1]! };
}

const tab = (start: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) =>
    t.textContent?.trim().startsWith(start),
  );
/** 3D as a tab (the 2D/3D switch became „Ansicht als Tab öffnen“, docs/LAYOUTS.md KA1). */
async function open3D() {
  if (tab("3D")) return click(tab("3D")!);
  click(label("Ansicht als Tab öffnen")!);
  const item = () =>
    [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
      (m) => m.textContent?.trim() === "3D-Ansicht",
    );
  await until(() => !!item(), 10000);
  click(item()!);
}
/** Section, layout and PDF of the g model (GESAMTNACHWEIS): open, switch back, export. */
async function viewSteps() {
  const sectionButton = () =>
    [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) =>
      b.title.startsWith("Klick öffnet den Schnitt als Tab"),
    );
  await step(
    "Schnitt-Tab öffnen",
    () => click(sectionButton()!),
    // The drawing is a canvas (docs/performance/SECTION_CANVAS.md); sharp once it is drawn.
    () =>
      !!tab("Schnitt") && !!document.querySelector(`canvas[data-section-canvas][data-sharp="1"]`),
    120000,
  );
  await step(
    "Grundriss-Tab",
    () => click(tab("Grundriss")!),
    () => !!element("wall", targets.wall),
    60000,
  );
  await step(
    "Schnitt-Tab erneut",
    () => click(tab("Schnitt")!),
    // The plan stays mounted behind the tab; the section tab itself is the target state.
    () => tab("Schnitt")?.getAttribute("aria-selected") === "true",
    60000,
  );
  await step(
    "Layouts-Navigator",
    () => click(tab("Layoutbuch")!),
    () => !!label("Plan 1"),
  );
  await step(
    "Layout öffnen",
    () => label("Plan 1")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })),
    () => !!button("PDF exportieren"),
    120000,
  );
  captured = null;
  await step(
    "Layout – PDF",
    () => click(button("PDF exportieren")!),
    () => !!captured,
    300000,
  );
  await step(
    "Grundriss-Tab zurück",
    () => click(tab("Grundriss")!),
    () => !!element("wall", targets.wall),
    60000,
  );
  await step(
    "Gebäudestruktur-Navigator",
    () => click(tab("Gebäude")!),
    () =>
      [...document.querySelectorAll("button")].some((b) => b.textContent?.trim() === targets.home),
  );
}

async function phaseOne() {
  await until(() => !!label("Projektdatei auswählen"), 60000);
  await paint();
  const t = performance.now();
  const { project, imageBytes } = await buildModel();
  const fileBytes = new Blob([serializeProject(project)]).size;
  const text = serializeProject(project);
  const setupMs = Math.round(performance.now() - t);
  results.push({
    step: "Modell erzeugen (nicht App)",
    ms: setupMs,
    longTaskMs: 0,
    heapMB: heapMB(),
    ok: true,
  });
  // A recovery offer from an earlier run would pause autosave; continue explicitly.
  if (button("Weiterarbeiten")) click(button("Weiterarbeiten")!);
  await openFile("Öffnen", text);
  if (params.get("drag") === "1") return dragRun(summary(project, imageBytes, fileBytes));
  if (params.get("saves")) return savesRun(summary(project, imageBytes, fileBytes));

  for (const name of targets.storeys)
    await step(
      `Geschoss ${name}`,
      () => click(storeyRow(name)!),
      () => bodyText().includes(`BIM-Projekt · ${name}`),
    );

  if (size === "g") await viewSteps();

  await select("wall", targets.wall);
  await command("Wandlänge", `Wandlänge auf ${targets.lengths[0]}`);
  await select("window", targets.window);
  await command("Fensterbreite", "Fensterbreite 120 cm");
  if (targets.door) {
    await select("door", targets.door);
    await command("Tür DIN", "Tür DIN links");
  }
  if (targets.partition) {
    const before = document.querySelectorAll('[aria-label^="Select door"]').length;
    await step(
      "Tür setzen",
      async () => {
        key("t");
        await paint();
        const svg = planSvg()!;
        // Click 1 sets the position in the wall, click 2 beside the wall the side the door
        // opens to (docs/FENSTER_TUEREN.md, R1).
        for (const at of [
          screen(targets.partition!),
          screen({ x: targets.partition!.x + 0.3, y: targets.partition!.y - 0.6 }),
        ]) {
          pointer(svg, "pointermove", at.x, at.y);
          await paint();
          svg.dispatchEvent(
            new MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              clientX: at.x,
              clientY: at.y,
            }),
          );
          await paint();
        }
      },
      () => document.querySelectorAll('[aria-label^="Select door"]').length === before + 1,
      10000,
    );
    key("Escape");
    await paint();
  }
  if (targets.door) {
    await select("door", targets.door);
    const doorEl = () => element("door", targets.door!)!;
    const start = centre(doorEl());
    await step(
      "Tür entlang Wand",
      async () => {
        click(doorEl());
        await until(() => !!button("Tür entlang Wand"), 5000);
        click(button("Tür entlang Wand")!);
        await paint();
        const svg = planSvg()!;
        for (let i = 1; i <= 10; i++) {
          pointer(svg, "pointermove", start.x + i * 4, start.y);
          await frame();
        }
        svg.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            clientX: start.x + 40,
            clientY: start.y,
          }),
        );
      },
      () => Math.abs(centre(doorEl()).x - start.x) > 5,
      10000,
    );
    key("Escape");
    await paint();
  }
  const line = project.storeys.flatMap((s) => s.lines ?? []).find((l) => l.id === targets.line)!;
  await selectLine(targets.line, {
    x: (line.points[0]!.x + line.points[1]!.x) / 2,
    y: (line.points[0]!.y + line.points[1]!.y) / 2,
  });
  // Counted with the selected line, which has its own button until it is deleted.
  const count = openCount();
  await step(
    "Löschen (Entf)",
    () => key("Delete"),
    () => !element("line", targets.line) && openCount() === count - 1,
  );

  // Snap: 100 pointer moves over the dense desk area with the line tool.
  key("l");
  await paint();
  const svg = planSvg()!;
  const origin = screen(synthetic ? { x: 5, y: -2 } : { x: 3, y: 2 });
  const snap: number[] = [];
  currentStep = "Fang";
  for (let i = 0; i < 100; i++) {
    const t0 = performance.now();
    pointer(svg, "pointermove", origin.x + (i % 25) * 9, origin.y + Math.floor(i / 25) * 9);
    await paint();
    snap.push(performance.now() - t0);
  }
  key("Escape");
  await paint();

  // 3D: switch, move a door along its wall in 3D (scenario of the open error boundary case).
  if (targets.door) await select("door", targets.door);
  await step(
    "2D → 3D",
    () => open3D(),
    () => !!document.querySelector("canvas"),
  );
  // The 3D view keeps deriving after its canvas appears; count that apart from the drag.
  await step(
    "3D – Szene fertig",
    async () => {
      const quietSince = () => performance.now() - lastLongTaskEnd;
      const t0 = performance.now();
      while (quietSince() < 500 && performance.now() - t0 < 15000) await frame();
    },
    () => true,
  );
  await step(
    "3D: Tür entlang Wand ziehen",
    async () => {
      if (!targets.door) return;
      await until(() => !!button("Tür entlang Wand"), 5000);
      click(button("Tür entlang Wand")!);
      const canvas = document.querySelector("canvas")!;
      const c = centre(canvas);
      for (let i = 0; i < 30; i++) {
        pointer(canvas, "pointermove", c.x + (i - 15) * 6, c.y + Math.sin(i) * 20);
        await frame();
      }
      key("Escape");
    },
    () => true,
  );
  await step(
    "3D → 2D",
    () => click(tab("Grundriss")!),
    () => !!element("wall", targets.wall),
  );

  // Z: the wall moves up by a typed +0,5 m through the shared 3D group move (prepared Z preview),
  // then one Undo/Redo; the saved file below must hold the raised wall (AUD14-07).
  const zBefore =
    project.storeys.flatMap((s) => s.walls).find((w) => w.id === targets.wall)?.baseOffset ?? 0;
  await select("wall", targets.wall);
  await step(
    "Z: 2D → 3D",
    () => open3D(),
    () => !!document.querySelector("canvas"),
  );
  await step(
    "Z: Bewegung starten, Ursprung wählen",
    async () => {
      await until(() => !!button("Element frei bewegen"), 5000);
      click(button("Element frei bewegen")!);
      await until(() => bodyText().includes("Ursprung frei anklicken"), 5000);
      const canvas = document.querySelector("canvas")!;
      const c = centre(canvas);
      pointer(canvas, "pointermove", c.x, c.y);
      await paint();
      click(canvas, c);
    },
    () => !!zButton(),
    10000,
  );
  await step(
    "Z: Achse und Vorschau +0,5 m",
    async () => {
      click(zButton()!);
      await until(() => !!label("Bewegungslänge (m)"), 5000);
      setInput(label("Bewegungslänge (m)") as HTMLInputElement, "0,5");
    },
    // The input window has no confirm button (Enter confirms); the typed length stands without error.
    () =>
      (label("Bewegungslänge (m)") as HTMLInputElement | null)?.value === "0,5" &&
      !label("Hilfseingabefenster")?.querySelector('[role="alert"]'),
  );
  await step(
    "Z: Übernehmen",
    () => (label("Hilfseingabefenster") as HTMLFormElement).requestSubmit(),
    () => !label("Hilfseingabefenster"),
  );
  await step(
    "Z: Undo",
    () => key("z", true),
    () => true,
  );
  await step(
    "Z: Redo",
    () => key("y", true),
    () => true,
  );
  await step(
    "Z: 3D → 2D",
    () => click(tab("Grundriss")!),
    () => !!element("wall", targets.wall),
  );

  const undo: number[] = [],
    redo: number[] = [];
  for (const [list, ctrlKey, name] of [
    [undo, "z", "Undo"],
    [redo, "y", "Redo"],
  ] as const)
    for (let i = 0; i < 20; i++) {
      currentStep = name;
      const t0 = performance.now();
      key(ctrlKey, true);
      await paint();
      list.push(performance.now() - t0);
    }

  captured = null;
  await step(
    "Speichern (Datei erzeugen)",
    () => click(label("Save project")!),
    () => !!captured,
  );
  const saved = captured as { text: string } | null;
  const savedModel = saved
    ? (JSON.parse(saved.text) as { project?: SavedProject } & SavedProject)
    : null;
  const savedProject = savedModel?.project ?? savedModel;
  await step(
    "Z: im gespeicherten Stand",
    () => {
      const wall = savedProject?.storeys.flatMap((s) => s.walls).find((w) => w.id === targets.wall);
      const actual = wall?.baseOffset ?? 0;
      if (Math.abs(actual - (zBefore + 0.5)) > 1e-9)
        throw new Error(`Z-Versatz ${actual} statt ${zBefore + 0.5}`);
    },
    () => true,
  );
  // IFC export of the same state: every wall, window and door of the model is written.
  captured = null;
  await step(
    "IFC exportieren",
    () => fileMenuItem("IFC exportieren"),
    () => !!captured,
    120000,
  );
  const ifc = (captured as { text: string } | null)?.text ?? "";
  await step(
    "IFC: Bauteile vollständig",
    () => {
      const storeys = savedProject?.storeys ?? [];
      const expected = {
        IFCWALL: storeys.reduce((n, s) => n + s.walls.length, 0),
        IFCWINDOW: storeys.reduce((n, s) => n + s.windows.length, 0),
        IFCDOOR: storeys.reduce((n, s) => n + (s.doors?.length ?? 0), 0),
      };
      for (const [entity, count] of Object.entries(expected))
        if (ifcCount(ifc, entity) !== count)
          throw new Error(`${entity}: ${ifcCount(ifc, entity)} statt ${count}`);
    },
    () => true,
  );
  if (saved) await openFile("Neu öffnen", saved.text);

  // Long session: 50 alternating wall edits, heap sampled each round.
  const session: number[] = [],
    sessionHeap: (number | null)[] = [],
    sessionReleased: number[] = [];
  for (let i = 0; i < 50; i++) {
    await select("wall", targets.wall);
    const r0 = results.length;
    const released = releasedDerivedCount();
    await command(`Dauerlauf ${i + 1}`, `Wandlänge auf ${targets.lengths[(i + 1) % 2]}`);
    session.push(results.slice(r0).reduce((n, r) => n + r.ms, 0));
    sessionHeap.push(heapMB());
    sessionReleased.push(releasedDerivedCount() - released);
    results.splice(r0 - 1);
  }

  // Heap after idle time: usedJSHeapSize includes garbage until the engine collects it.
  const heapAfterIdle = await idle(5000);

  // Autosave then reload; phase two restores from recovery.
  await step(
    "Autosicherung aktuell",
    () => undefined,
    () => bodyText().includes("Lokaler Snapshot aktuell"),
    120000,
  );
  // Content before the reload: project file and IFC, compared after the restore (phase two).
  const before = await captureFiles("Inhalt vor Neuladen");
  const content = {
    projectHash: before.project ? await sha256(before.project) : null,
    ifcHash: before.ifc ? await sha256(ifcBody(before.ifc)) : null,
  };
  const report = {
    content,
    model: summary(project, imageBytes, fileBytes),
    steps: results,
    snap: stats(snap),
    undo: stats(undo),
    redo: stats(redo),
    session: stats(session),
    sessionHeap,
    // Derived entries the history dropped per edit (one per cache built for the former present).
    sessionReleased,
    heapAfterIdle,
    errors: [...errors],
  };
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(report));
  sessionStorage.setItem(`${RESULT_KEY}-reload`, String(Date.now()));
  location.reload();
}

// --- drag=1: only the 3D door drag, per pointer move (docs/performance/DRAG_RENDERING_3D.md) ----
type Frame = {
  startTime: number;
  duration: number;
  renderStart: number;
  styleAndLayoutStart: number;
  blockingDuration: number;
  scripts: { duration: number }[];
};
const animationFrames: Frame[] = [];
if (PerformanceObserver.supportedEntryTypes.includes("long-animation-frame"))
  new PerformanceObserver((list) =>
    animationFrames.push(...(list.getEntries() as unknown as Frame[])),
  ).observe({ type: "long-animation-frame", buffered: true });
const sum = (values: number[]) => values.reduce((n, v) => n + v, 0);
const round = (v: number) => Math.round(v * 10) / 10;

// --- saves=1: consecutive autosaves after single edits (docs/performance/AUTOSAVE_IMAGE_CHECKS.md)
async function savesRun(model: ReturnType<typeof summary>) {
  const phases = () =>
    (
      (globalThis as { recoveryPhases?: { kind: string; event?: string; duration?: number }[] })
        .recoveryPhases ?? []
    ).filter((e) => e.kind === "application" && /^recovery:(publish|save)/.test(e.event ?? ""));
  const saves: Record<string, number>[] = [];
  await step(
    "Erste Sicherung",
    () => undefined,
    () => bodyText().includes("Lokaler Snapshot aktuell"),
    120000,
  );
  for (let i = 0; i < Number(params.get("saves") ?? 4); i++) {
    await select("wall", targets.wall);
    const before = phases().length;
    await command(`Sicherung ${i + 1}`, `Wandlänge auf ${targets.lengths[i % 2]}`);
    await step(
      `Sicherung ${i + 1} – geschrieben`,
      async () => {
        await until(() => !bodyText().includes("Lokaler Snapshot aktuell"), 5000).catch(() => {});
      },
      () => bodyText().includes("Lokaler Snapshot aktuell"),
      120000,
    );
    const save: Record<string, number> = {};
    for (const e of phases().slice(before)) {
      const name = e.event!.slice("recovery:".length);
      save[name] = Math.round(((save[name] ?? 0) + e.duration!) * 10) / 10;
    }
    saves.push(save);
  }
  (window as unknown as { schoolRun: unknown }).schoolRun = {
    model,
    steps: results,
    saves,
    errors: [...errors],
  };
}

async function dragRun(model: ReturnType<typeof summary>) {
  const events = () =>
    (globalThis as { renderEvents?: { name: string; start: number; ms: number; value?: number }[] })
      .renderEvents ?? [];
  const quiet = async () => {
    const t0 = performance.now();
    while (performance.now() - lastLongTaskEnd < 500 && performance.now() - t0 < 15000)
      await frame();
  };
  await select("door", targets.door!);
  await step(
    "2D → 3D",
    () => open3D(),
    () => !!document.querySelector("canvas"),
  );
  await step("3D – Szene fertig", quiet, () => true);
  const moves: Record<string, number | null>[] = [];
  const drags: { ms: number; longTaskMs: number; frames: Frame[] }[] = [];
  const repeats = Number(params.get("repeats") ?? 5);
  for (let r = 0; r < repeats; r++) {
    await quiet();
    await until(() => !!button("Tür entlang Wand"), 5000);
    click(button("Tür entlang Wand")!);
    await paint();
    const canvas = document.querySelector("canvas")!;
    const c = centre(canvas);
    const lt = longTaskMs,
      t0 = performance.now(),
      times: { dispatch: number; handled: number; frame: number }[] = [];
    for (let i = 0; i < 30; i++) {
      const dispatch = performance.now();
      pointer(canvas, "pointermove", c.x + (i - 15) * 6, c.y + Math.sin(i) * 20);
      const handled = performance.now();
      await frame();
      times.push({ dispatch, handled, frame: performance.now() });
    }
    await paint();
    const end = performance.now();
    drags.push({
      ms: round(end - t0),
      longTaskMs: Math.round(longTaskMs - lt),
      frames: animationFrames.filter((f) => f.startTime + f.duration > t0 && f.startTime < end),
    });
    key("Escape");
    for (const [i, t] of times.entries()) {
      const next = times[i + 1]?.dispatch ?? end;
      const inMove = events().filter((e) => e.start >= t.dispatch && e.start < next);
      const of = (name: string) => inMove.filter((e) => e.name === name);
      const draws = of("draw");
      const lastDraw = draws[draws.length - 1];
      moves.push({
        repeat: r,
        move: i,
        moveMs: round(next - t.dispatch),
        frameMs: round(t.frame - t.dispatch),
        handlerMs: round(t.handled - t.dispatch),
        resolveMs: round(sum(of("resolve").map((e) => e.ms))),
        aimMs: round(sum(of("aim").map((e) => e.ms))),
        renders: of("render").length,
        draws: draws.length,
        toDrawMs: draws[0] ? round(draws[0].start - t.dispatch) : null,
        evaluateMs: round(sum(of("evaluate").map((e) => e.ms))),
        updateMs: round(sum(of("update").map((e) => e.ms))),
        drawMs: round(sum(draws.map((e) => e.ms))),
        gpuMs: round(sum(of("gpu").map((e) => e.ms))),
        uploadBytes: sum([...of("upload-patch"), ...of("upload-full")].map((e) => e.value ?? 0)),
        fullUploads: of("upload-full").length,
        triangles: of("triangles")[0]?.value ?? null,
        afterDrawMs: lastDraw ? round(next - (lastDraw.start + lastDraw.ms)) : null,
      });
    }
  }
  const median = (key: string) => {
    const values = moves.map((m) => m[key]).filter((v): v is number => typeof v === "number");
    return values.length ? stats(values).median : null;
  };
  const frames = drags.flatMap((d) => d.frames);
  const report = {
    mode: { gpu: params.get("gpu") === "1", fresh: params.get("fresh") === "1" },
    model,
    steps: results,
    drag: stats(drags.map((d) => d.ms)),
    dragLongTaskMs: drags.map((d) => d.longTaskMs),
    perMoveMedian: Object.fromEntries(
      [
        "moveMs",
        "frameMs",
        "handlerMs",
        "resolveMs",
        "aimMs",
        "renders",
        "draws",
        "toDrawMs",
        "evaluateMs",
        "updateMs",
        "drawMs",
        "gpuMs",
        "uploadBytes",
        "afterDrawMs",
      ].map((k) => [k, median(k)]),
    ),
    perMoveSum: {
      moves: moves.length,
      withoutDraw: moves.filter((m) => !m["draws"]).length,
      fullUploads: sum(moves.map((m) => m["fullUploads"] ?? 0)),
      triangles: moves.find((m) => m["triangles"])?.["triangles"] ?? null,
    },
    // Chrome long animation frames (> 50 ms) during the drags.
    longFrames: {
      count: frames.length,
      durationMs: round(sum(frames.map((f) => f.duration))),
      scriptMs: round(sum(frames.flatMap((f) => f.scripts.map((s) => s.duration)))),
      renderMs: round(
        sum(frames.map((f) => (f.renderStart ? f.startTime + f.duration - f.renderStart : 0))),
      ),
      styleLayoutMs: round(
        sum(
          frames.map((f) =>
            f.styleAndLayoutStart ? f.startTime + f.duration - f.styleAndLayoutStart : 0,
          ),
        ),
      ),
      blockingMs: round(sum(frames.map((f) => f.blockingDuration))),
    },
    moves,
    errors: [...errors],
  };
  (window as unknown as { schoolRun: unknown }).schoolRun = report;
}

async function phaseTwo() {
  const report = JSON.parse(sessionStorage.getItem(RESULT_KEY)!);
  sessionStorage.removeItem(`${RESULT_KEY}-reload`);
  results.length = 0;
  await step(
    "Neuladen bis Wiederherstellungsangebot",
    () => undefined,
    () => !!button("Stände auswählen"),
    120000,
  );
  await step(
    "Wiederherstellung – Stand prüfen",
    async () => {
      click(button("Stände auswählen")!);
      await until(() => !!button("Wiederaufnahme vorbereiten") || !!button("Stand prüfen"), 30000);
      if (!button("Wiederaufnahme vorbereiten")) {
        // Choose the row of this run's project, not the first offered project.
        const row = [...document.querySelectorAll<HTMLButtonElement>("button")]
          .filter((b) => b.textContent?.trim() === "Stand prüfen")
          .find((b) => {
            let row: Element | null = b;
            for (let i = 0; i < 4 && row; i++, row = row.parentElement)
              if (
                row.textContent?.includes(PROJECT_ID) &&
                (PROJECT_ID !== "school" || !row.textContent.includes("school-plan")) &&
                !row.textContent.includes("Gesicherte")
              )
                return true;
            return false;
          });
        click(row ?? button("Stand prüfen")!);
      }
      await until(() => !!button("Wiederaufnahme vorbereiten"), 60000);
      click(button("Wiederaufnahme vorbereiten")!);
    },
    () => !!button("Projekt laden"),
    120000,
  );
  await step(
    "Wiederherstellung – Projekt laden",
    () => click(button("Projekt laden")!),
    () => !button("Projekt laden") && !!element("wall", targets.wall),
    120000,
  );
  report.loadToRestoredMs = Math.round(performance.now());
  // The restored project must equal the state before the reload: same project file, same IFC.
  const after = await captureFiles("Inhalt nach Wiederherstellung");
  const projectHash = after.project ? await sha256(after.project) : null;
  const ifcHash = after.ifc ? await sha256(ifcBody(after.ifc)) : null;
  report.content = {
    ...report.content,
    projectEqual: !!projectHash && projectHash === report.content?.projectHash,
    ifcEqual: !!ifcHash && ifcHash === report.content?.ifcHash,
  };
  await step(
    "Inhalt gleich (Datei und IFC)",
    () => {
      if (!report.content.projectEqual)
        throw new Error("Projektdatei nach Wiederherstellung anders");
      if (!report.content.ifcEqual) throw new Error("IFC nach Wiederherstellung anders");
    },
    () => true,
  );
  report.steps.push(...results);
  report.errors.push(...errors);
  report.heapAfterRestoreIdle = await idle(5000);
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(report));
  // repeat=N: the whole run N times in this tab; run 1 is cold (page load, emptied storage with
  // fresh=1), the repetitions are warm (HTTP/code cache, same browser process).
  const runs = [...JSON.parse(sessionStorage.getItem(`${RESULT_KEY}-runs`) ?? "[]"), report];
  if (runs.length < Number(params.get("repeat") ?? 1)) {
    sessionStorage.setItem(`${RESULT_KEY}-runs`, JSON.stringify(runs));
    sessionStorage.removeItem(RESULT_KEY);
    location.reload();
    return;
  }
  sessionStorage.removeItem(`${RESULT_KEY}-runs`);
  (window as unknown as { schoolRun: unknown }).schoolRun =
    runs.length > 1 ? { ...report, runs, coldWarm: coldWarm(runs) } : report;
}

/** Cold (first run) against the median of the warm repetitions, per step name. */
function coldWarm(runs: { steps: StepResult[] }[]) {
  const median = (values: number[]) =>
    values.length ? [...values].sort((a, b) => a - b)[values.length >> 1]! : null;
  const names = [...new Set(runs[0]!.steps.map((s) => s.step))];
  const msOf = (run: { steps: StepResult[] }, name: string) =>
    run.steps.filter((s) => s.step === name).reduce((n, s) => n + s.ms, 0);
  return names.map((name) => ({
    step: name,
    coldMs: Math.round(msOf(runs[0]!, name)),
    warmMedianMs: median(runs.slice(1).map((run) => Math.round(msOf(run, name)))),
    warmMs: runs.slice(1).map((run) => Math.round(msOf(run, name))),
  }));
}

(window as unknown as { schoolRunState: () => unknown }).schoolRunState = () => ({
  step: currentStep,
  done: !!(window as unknown as { schoolRun?: unknown }).schoolRun,
  results: results.length,
  steps: results,
});
if (sessionStorage.getItem(`${RESULT_KEY}-reload`)) void phaseTwo();
else if (params.get("run") === "1") void phaseOne();
// Diagnostic: entries the undo history dropped so far (docs/performance/HISTORY_MEMORY.md).
(window as unknown as { derivedReleased: () => number }).derivedReleased = releasedDerivedCount;
