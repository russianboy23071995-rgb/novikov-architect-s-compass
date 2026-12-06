// Desktop PR-D2 (docs/DESKTOP.md): real project files. Writing never leaves a half-written file:
// the text goes to a temporary file next to the target, is flushed to disk, the previous file is
// kept as "<name>.bak", and only then the temporary file replaces the target.
import fs from "node:fs";
import path from "node:path";

/** Same limit as the app's project files (src/interop/project-file/size.ts, checked by a test). */
export const PROJECT_FILE_LIMIT = 128 * 1024 * 1024;
export const RECENT_LIMIT = 10;
export const BACKUP_SUFFIX = ".bak";

/** `openedAt`: last opened or saved (ISO time); absent in lists written before the client (CL3). */
export type RecentFile = { path: string; name: string; openedAt?: string };
/** What the client shows (docs/CLIENT.md): the entry and whether the file is still there. */
export type RecentEntry = RecentFile & { exists: boolean };

export function backupPath(target: string) {
  return target + BACKUP_SUFFIX;
}

/** A chosen save path always ends in .json (the dialog may return it without). */
export function withJsonExtension(target: string) {
  return path.extname(target).toLowerCase() === ".json" ? target : `${target}.json`;
}

export async function writeFileSafely(target: string, text: string): Promise<void> {
  const temporary = path.join(
    path.dirname(target),
    `.${path.basename(target)}.${process.pid}-${Date.now()}.tmp`,
  );
  let handle: fs.promises.FileHandle | undefined;
  try {
    handle = await fs.promises.open(temporary, "wx");
    await handle.writeFile(text, "utf8");
    await handle.sync();
    await handle.close();
    handle = undefined;
    // The previous state stays as backup; a failure here leaves the target untouched.
    if (fs.existsSync(target)) await fs.promises.copyFile(target, backupPath(target));
    await fs.promises.rename(temporary, target);
  } catch (error) {
    await handle?.close().catch(() => undefined);
    await fs.promises.rm(temporary, { force: true }).catch(() => undefined);
    throw error;
  }
}

export async function readProjectText(file: string): Promise<{ size: number; text: string }> {
  const { size } = await fs.promises.stat(file);
  if (size > PROJECT_FILE_LIMIT)
    throw new Error("Die Projektdatei ist größer als 128 MiB und wird nicht geöffnet.");
  return { size, text: await fs.promises.readFile(file, "utf8") };
}

/** Newest first, no duplicates (case-insensitive on Windows and macOS), at most RECENT_LIMIT. */
export function addRecent(
  list: readonly RecentFile[],
  file: string,
  openedAt = new Date().toISOString(),
): RecentFile[] {
  const key = (p: string) => (process.platform === "linux" ? p : p.toLowerCase());
  const entry = { path: file, name: path.basename(file), openedAt };
  return [entry, ...list.filter((r) => key(r.path) !== key(file))].slice(0, RECENT_LIMIT);
}

export function parseRecent(text: string | null): RecentFile[] {
  if (!text) return [];
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (r): r is RecentFile =>
          typeof r === "object" &&
          r !== null &&
          typeof (r as RecentFile).path === "string" &&
          path.isAbsolute((r as RecentFile).path),
      )
      .map((r) => {
        const at = r.openedAt;
        return typeof at === "string" && !Number.isNaN(Date.parse(at))
          ? { path: r.path, name: path.basename(r.path), openedAt: at }
          : { path: r.path, name: path.basename(r.path) };
      })
      .slice(0, RECENT_LIMIT);
  } catch {
    return [];
  }
}

/** Plain German message for the app; file system codes are not shown as such. */
export function describeFileError(error: unknown): string {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (code === "ENOENT") return "Die Datei oder ihr Ordner wurde nicht gefunden.";
  if (code === "EACCES" || code === "EPERM")
    return "Keine Berechtigung für diese Datei oder diesen Ordner.";
  if (code === "EBUSY") return "Die Datei wird gerade von einem anderen Programm verwendet.";
  if (code === "ENOSPC") return "Der Datenträger ist voll.";
  if (code === "EROFS") return "Der Datenträger ist schreibgeschützt.";
  return error instanceof Error ? error.message : "Unbekannter Dateifehler.";
}
