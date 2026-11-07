import type { IfcContent } from "./read.ts";

/**
 * The browser side of the IFC reference (docs/IFC_REFERENZ.md, I3). web-ifc and its
 * WebAssembly load only once an IFC is chosen, both from the installed package, nothing from
 * the network. One API serves every file; a model is closed again after reading.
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

/** Reads a chosen IFC file into parts (I0+I1). */
export async function readIfcFile(file: File): Promise<IfcContent> {
  const [instance, { readIfc, IFC_FILE_LIMIT }] = await Promise.all([
    ifcApi(),
    import("./read.ts"),
  ]);
  if (file.size > IFC_FILE_LIMIT) throw new Error("IFC zu groß (höchstens 256 MiB).");
  return readIfc(instance, new Uint8Array(await file.arrayBuffer()));
}
