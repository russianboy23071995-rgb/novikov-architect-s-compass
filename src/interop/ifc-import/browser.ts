import type { IfcContent } from "./read.ts";
import type { IfcWorkerMessage } from "./worker.ts";

/**
 * The browser side of the IFC import (docs/IFC_REFERENZ.md, I3; docs/GROSSE_MODELLE.md, S4).
 * The file is read in a worker: the page stays usable, progress is shown, and the worker ends
 * after the file, which gives web-ifc's memory back (WebAssembly memory never shrinks; a
 * 361 MB file held about 1.5 GB). web-ifc and its WebAssembly load from the installed package,
 * nothing from the network. Without workers the file is read on the page as before.
 */
let api: Promise<import("web-ifc").IfcAPI> | null = null;

function ifcApi() {
  api ??= (async () => {
    const [{ IfcAPI, LogLevel }, { default: wasm }] = await Promise.all([
      import("web-ifc"),
      import("web-ifc/web-ifc.wasm?url"),
    ]);
    const instance = new IfcAPI();
    // One thread: the multi-threaded build needs cross-origin isolation, which the app has not.
    await instance.Init((path) => (path.endsWith(".wasm") ? wasm : path), true);
    instance.SetLogLevel(LogLevel.LOG_LEVEL_OFF);
    return instance;
  })().catch((error) => {
    api = null;
    throw error;
  });
  return api;
}

/** Reads a chosen IFC file into parts (I0+I1); `progress` gets steps like "1.200 Bauteile gelesen". */
export async function readIfcFile(
  file: File,
  progress?: (step: string) => void,
): Promise<IfcContent> {
  const { IFC_FILE_LIMIT, IFC_FILE_LIMIT_TEXT } = await import("./read.ts");
  if (file.size > IFC_FILE_LIMIT)
    throw new Error(`IFC zu groß (höchstens ${IFC_FILE_LIMIT_TEXT}).`);
  progress?.("Datei wird geladen");
  const bytes = await file.arrayBuffer();
  if (typeof Worker === "undefined") {
    const [instance, { readIfc }] = await Promise.all([ifcApi(), import("./read.ts")]);
    return readIfc(instance, new Uint8Array(bytes), progress);
  }
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<IfcContent>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<IfcWorkerMessage>) => {
        const message = event.data;
        if (message.kind === "progress") progress?.(message.step);
        else if (message.kind === "done") resolve(message.content);
        else reject(new Error(message.message));
      };
      worker.onerror = (event) => {
        event.preventDefault();
        reject(new Error(event.message || "IFC-Leser abgebrochen (zu wenig Speicher?)."));
      };
      worker.postMessage({ bytes }, [bytes]);
    });
  } finally {
    worker.terminate();
  }
}
