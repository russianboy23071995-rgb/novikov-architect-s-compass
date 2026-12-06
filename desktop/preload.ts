// Desktop shell (docs/DESKTOP.md): the only bridge between the app and the program. It runs
// sandboxed: no file access of its own, only named requests that the program checks (PR-D2).
// A sandboxed preload cannot load other files, so the channel names are written out here; a test
// keeps them equal to CHANNELS in bridge-types.ts.
import { contextBridge, ipcRenderer } from "electron";
import type {
  FileResult,
  McpCall,
  McpStatus,
  OpenedFile,
  StartChoice,
  StartTaken,
} from "./bridge-types.ts";
import type { RecentEntry } from "./files.ts";

const invoke = <T>(channel: string, ...args: unknown[]) =>
  ipcRenderer.invoke(channel, ...args) as Promise<FileResult<T>>;

contextBridge.exposeInMainWorld(
  "novikovDesktop",
  Object.freeze({
    platform: process.platform,
    versions: Object.freeze({
      electron: process.versions["electron"] ?? "",
      chrome: process.versions["chrome"] ?? "",
    }),
    files: Object.freeze({
      openProject: () => invoke<OpenedFile | null>("novikov:open-project"),
      openRecent: (file: string) => invoke<OpenedFile>("novikov:open-recent", String(file)),
      save: (text: string, file: string) =>
        invoke<{ path: string }>("novikov:save", String(text), String(file)),
      saveAs: (text: string, suggestedName: string) =>
        invoke<{ path: string } | null>("novikov:save-as", String(text), String(suggestedName)),
      recent: () => invoke<RecentEntry[]>("novikov:recent"),
    }),
    /** Client (docs/CLIENT.md): only the start window may use these. */
    client: Object.freeze({
      pick: () => invoke<string | null>("novikov:client-pick"),
      choose: (choice: StartChoice) =>
        invoke<true>("novikov:client-choose", {
          kind: String(choice?.kind),
          ...(choice?.kind === "file" ? { path: String(choice.path) } : {}),
        }),
      forget: (file: string) => invoke<true>("novikov:client-forget", String(file)),
      showFile: (file: string) => invoke<true>("novikov:client-show-file", String(file)),
    }),
    /** The program window takes the client's choice once. */
    start: Object.freeze({
      take: () => invoke<StartTaken | null>("novikov:start-take"),
    }),
    /** Window title and (macOS) the edited dot follow the open project file. */
    setDocument: (document: { path: string | null; edited: boolean }) =>
      ipcRenderer.send("novikov:document", {
        path: typeof document?.path === "string" ? document.path : null,
        edited: document?.edited === true,
      }),
    /** The close question asks the app to save; the app answers with closeAfterSave. */
    onSaveRequest: (listener: () => void) => {
      const handler = () => listener();
      ipcRenderer.on("novikov:save-request", handler);
      return () => {
        ipcRenderer.removeListener("novikov:save-request", handler);
      };
    },
    closeAfterSave: () => ipcRenderer.send("novikov:close-after-save"),
    /** MCP connection (docs/MCP.md): the switch, and the requests of a connected AI. */
    mcp: Object.freeze({
      status: () => invoke<McpStatus>("novikov:mcp-status"),
      setEnabled: (enabled: boolean) => invoke<McpStatus>("novikov:mcp-enable", enabled === true),
      renewToken: () => invoke<McpStatus>("novikov:mcp-renew"),
      onCall: (listener: (call: McpCall) => void) => {
        const handler = (_event: unknown, call: McpCall) => listener(call);
        ipcRenderer.on("novikov:mcp-call", handler);
        return () => {
          ipcRenderer.removeListener("novikov:mcp-call", handler);
        };
      },
      answer: (id: number, value: unknown) =>
        ipcRenderer.send("novikov:mcp-answer", Number(id), value),
    }),
  }),
);
