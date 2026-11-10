// Desktop shell (docs/DESKTOP.md): the only bridge between the app and the program. It runs
// sandboxed and exposes read-only facts; file access follows in PR-D2 through named requests.
import { contextBridge } from "electron";

contextBridge.exposeInMainWorld(
  "novikovDesktop",
  Object.freeze({
    platform: process.platform,
    versions: Object.freeze({
      electron: process.versions["electron"] ?? "",
      chrome: process.versions["chrome"] ?? "",
    }),
  }),
);
