/// <reference lib="webworker" />
import type { IfcContent } from "./read.ts";

/**
 * Reads one IFC file away from the page (docs/GROSSE_MODELLE.md, S4): the page stays usable,
 * progress is reported, and the memory of web-ifc (WebAssembly memory never shrinks) is given
 * back when the page ends this worker after the file. web-ifc and its WebAssembly come from
 * the installed package, nothing from the network.
 */
export type IfcWorkerRequest = { bytes: ArrayBuffer };
export type IfcWorkerMessage =
  | { kind: "progress"; step: string }
  | { kind: "done"; content: IfcContent }
  | { kind: "error"; message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (message: IfcWorkerMessage, transfer: Transferable[] = []) =>
  scope.postMessage(message, transfer);

scope.onmessage = async (event: MessageEvent<IfcWorkerRequest>) => {
  try {
    post({ kind: "progress", step: "Leser wird geladen" });
    const [{ IfcAPI, LogLevel }, { default: wasm }, { readIfc }] = await Promise.all([
      import("web-ifc"),
      import("web-ifc/web-ifc.wasm?url"),
      import("./read.ts"),
    ]);
    const api = new IfcAPI();
    // One thread: the multi-threaded build needs cross-origin isolation, which the app has not.
    await api.Init((path) => (path.endsWith(".wasm") ? wasm : path), true);
    api.SetLogLevel(LogLevel.LOG_LEVEL_OFF);
    post({ kind: "progress", step: "Datei wird geöffnet" });
    const content = readIfc(api, new Uint8Array(event.data.bytes), (step) =>
      post({ kind: "progress", step }),
    );
    // The triangles move to the page without a copy.
    const transfer = content.parts.flatMap((p) => [p.positions.buffer, p.indices.buffer]);
    post({ kind: "done", content }, [...new Set(transfer)] as Transferable[]);
  } catch (error) {
    post({ kind: "error", message: error instanceof Error ? error.message : "IFC nicht lesbar." });
  }
};
