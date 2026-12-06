/**
 * Desktop program (docs/DESKTOP.md): what the program offers the app through its sandboxed bridge
 * (desktop/preload.ts). Absent in the browser. The app never sees Node or the file system; it
 * asks for named actions, and the program writes only to files the user picked.
 */
export type DesktopFileResult<T> = { ok: true; value: T } | { ok: false; error: string };
export type DesktopOpenedFile = { path: string; name: string; size: number; text: string };
/** `openedAt` and `exists` are absent in a desktop program older than the client (CL3). */
export type DesktopRecentFile = { path: string; name: string; openedAt?: string; exists?: boolean };
/** Client (docs/CLIENT.md): what the start window hands to the program window. */
export type DesktopStartChoice =
  { kind: "new" } | { kind: "ifc" } | { kind: "recovery" } | { kind: "file"; path: string };
export type DesktopStartTaken =
  | { kind: "new" }
  | { kind: "ifc" }
  | { kind: "recovery" }
  | { kind: "file"; file: DesktopOpenedFile };

/** MCP connection (docs/MCP.md): what the settings show. */
export type DesktopMcpStatus = {
  enabled: boolean;
  running: boolean;
  url: string;
  token: string;
  error: string | null;
  /** Full path of the bridge for AI programs that start a local tool as a program; null or
   * absent where the program does not carry it. */
  bridge?: string | null;
};
/** A request of a connected AI; the app answers with the same id. */
export type DesktopMcpCall =
  { id: number; kind: "list" } | { id: number; kind: "call"; name: string; args: unknown };

export type DesktopBridge = {
  platform: string;
  versions: { electron: string; chrome: string };
  files: {
    openProject(): Promise<DesktopFileResult<DesktopOpenedFile | null>>;
    openRecent(path: string): Promise<DesktopFileResult<DesktopOpenedFile>>;
    save(text: string, path: string): Promise<DesktopFileResult<{ path: string }>>;
    saveAs(
      text: string,
      suggestedName: string,
    ): Promise<DesktopFileResult<{ path: string } | null>>;
    recent(): Promise<DesktopFileResult<DesktopRecentFile[]>>;
  };
  /** Absent in a desktop program older than the client (docs/CLIENT.md). */
  client?: {
    pick(): Promise<DesktopFileResult<string | null>>;
    choose(choice: DesktopStartChoice): Promise<DesktopFileResult<true>>;
    forget(path: string): Promise<DesktopFileResult<true>>;
    showFile(path: string): Promise<DesktopFileResult<true>>;
  };
  start?: { take(): Promise<DesktopFileResult<DesktopStartTaken | null>> };
  setDocument(document: { path: string | null; edited: boolean }): void;
  onSaveRequest(listener: () => void): () => void;
  closeAfterSave(): void;
  /** Absent in a desktop program older than the MCP connection. */
  mcp?: {
    status(): Promise<DesktopFileResult<DesktopMcpStatus>>;
    setEnabled(enabled: boolean): Promise<DesktopFileResult<DesktopMcpStatus>>;
    renewToken(): Promise<DesktopFileResult<DesktopMcpStatus>>;
    onCall(listener: (call: DesktopMcpCall) => void): () => void;
    answer(id: number, value: unknown): void;
  };
};

declare global {
  interface Window {
    novikovDesktop?: DesktopBridge;
  }
}

export function desktopBridge(): DesktopBridge | null {
  return typeof window === "undefined" ? null : (window.novikovDesktop ?? null);
}

/** File name from a path on Windows or macOS. */
export function fileNameOf(path: string): string {
  return path.split(/[\\/]/).pop() || path;
}
