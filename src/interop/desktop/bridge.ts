/**
 * Desktop program (docs/DESKTOP.md): what the program offers the app through its sandboxed bridge
 * (desktop/preload.ts). Absent in the browser. The app never sees Node or the file system; it
 * asks for named actions, and the program writes only to files the user picked.
 */
export type DesktopFileResult<T> = { ok: true; value: T } | { ok: false; error: string };
export type DesktopOpenedFile = { path: string; name: string; size: number; text: string };
export type DesktopRecentFile = { path: string; name: string };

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
  setDocument(document: { path: string | null; edited: boolean }): void;
  onSaveRequest(listener: () => void): () => void;
  closeAfterSave(): void;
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
