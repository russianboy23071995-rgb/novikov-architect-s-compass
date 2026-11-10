// Desktop PR-D2 (docs/DESKTOP.md): names and result shapes of the requests between the app and
// the program. The app keeps its own copy of these types (src/interop/desktop/bridge.ts).

export const CHANNELS = {
  openProject: "novikov:open-project",
  openRecent: "novikov:open-recent",
  save: "novikov:save",
  saveAs: "novikov:save-as",
  recent: "novikov:recent",
  document: "novikov:document",
  saveRequest: "novikov:save-request",
  closeAfterSave: "novikov:close-after-save",
} as const;

export type OpenedFile = { path: string; name: string; size: number; text: string };
export type FileResult<T> = { ok: true; value: T } | { ok: false; error: string };
