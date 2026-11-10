import type { Project } from "../../domain/project/schema.ts";

/**
 * File safety, part A (docs/DATEISICHERHEIT.md, S2/S5/S6): the file name of a saved project,
 * retry timing and readable recovery errors. Unsaved changes: unsaved-changes.ts.
 */

// Characters Windows and macOS do not allow in file names, and control characters.
const FORBIDDEN = /[\\/:*?"<>|\p{Cc}]/gu;
const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Project name, date and time, so a newer download never replaces an older one (S2):
 * „Rauchstraße 60_2026-11-10_1430.json“. Without a project name: „Projekt_…“.
 */
export function projectFileName(project: Pick<Project, "projectInfo">, now = new Date()): string {
  const name =
    (project.projectInfo?.name ?? "")
      .replace(FORBIDDEN, " ")
      .replace(/\s+/g, " ")
      .trim()
      // Trailing dots and spaces are not allowed on Windows.
      .replace(/[. ]+$/, "")
      .slice(0, 80)
      .trim() || "Projekt";
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${name}_${date}_${time}.json`;
}

/** Retry delays of the automatic recovery save after a failure (S6): 5 s, 30 s, then 2 min. */
export const RECOVERY_RETRY_DELAYS_MS = [5_000, 30_000, 120_000] as const;

export const OTHER_TAB_MESSAGE =
  "Dieses Projekt ist in einem anderen Tab geöffnet – hier wird nicht gesichert, damit nichts überschrieben wird. Schließe den anderen Tab; die Sicherung setzt dann von selbst wieder ein.";

/** Conflicts with another writer are never retried on their own: that could overwrite it. */
export function isRecoveryConflict(error: unknown): boolean {
  return (
    error instanceof Error && /revision conflict|context\/revision conflict/i.test(error.message)
  );
}

function isQuota(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { name, message } = error as { name?: unknown; message?: unknown };
  return name === "QuotaExceededError" || (typeof message === "string" && /quota/i.test(message));
}

/** German text for a failed recovery save (S6), with the storage figures when known. */
export function describeRecoveryError(
  error: unknown,
  storage?: { usage?: number; quota?: number } | null,
): string {
  if (isQuota(error)) {
    const mb = (bytes: number) => Math.round(bytes / 1048576).toLocaleString("de-DE");
    const figures =
      storage?.usage !== undefined && storage.quota !== undefined
        ? ` (belegt ${mb(storage.usage)} MB von ${mb(storage.quota)} MB)`
        : "";
    return `Speicher voll: Die lokale Sicherung passt nicht mehr in den Browserspeicher${figures}. Bitte das Projekt als Datei speichern und im Fenster „Wiederherstellung“ Platz schaffen.`;
  }
  if (isRecoveryConflict(error))
    return "Ein anderer Tab hat den Sicherungsstand dieses Projekts geändert. Die Sicherung ist angehalten, damit nichts überschrieben wird.";
  return error instanceof Error ? error.message : "Lokale Sicherung fehlgeschlagen.";
}
