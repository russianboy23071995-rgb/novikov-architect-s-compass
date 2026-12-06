import type { DesktopRecentFile } from "@/interop/desktop/bridge";

/**
 * Client (docs/CLIENT.md, CL2/CL3): what the list of recently used projects shows. Pure, so the
 * filter, the folder and the date text are tested without a window.
 */

/** File name without the .json ending. */
export function projectTitle(file: Pick<DesktopRecentFile, "name">): string {
  return file.name.replace(/\.json$/i, "");
}

/** The folder of the file, Windows or POSIX path. */
export function projectFolder(filePath: string): string {
  const cut = Math.max(filePath.lastIndexOf("\\"), filePath.lastIndexOf("/"));
  return cut > 0 ? filePath.slice(0, cut) : "";
}

/** A long folder keeps its start and its last two folders: „C:\…\Projekte\Haus Meier“. */
export function shortFolder(folder: string, max = 56): string {
  if (folder.length <= max) return folder;
  const sep = folder.includes("\\") ? "\\" : "/";
  const parts = folder.split(sep);
  const tail = parts.slice(-2).join(sep);
  const short = `${parts[0]}${sep}…${sep}${tail}`;
  return short.length < folder.length ? short : folder;
}

/** Case-insensitive search over name and folder; every word must occur. */
export function filterRecent<T extends DesktopRecentFile>(list: readonly T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...list];
  return list.filter((file) => {
    const text = `${file.name} ${projectFolder(file.path)}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const two = (n: number) => String(n).padStart(2, "0");

/** „Heute, 14:05“, „Gestern, 09:30“ or „03.12.2026“; empty without a date (older lists). */
export function openedAtText(openedAt: string | undefined, now: Date = new Date()): string {
  if (!openedAt) return "";
  const at = new Date(openedAt);
  if (Number.isNaN(at.getTime())) return "";
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(at)) / 86_400_000);
  const time = `${two(at.getHours())}:${two(at.getMinutes())}`;
  if (days === 0) return `Heute, ${time}`;
  if (days === 1) return `Gestern, ${time}`;
  return `${two(at.getDate())}.${two(at.getMonth() + 1)}.${at.getFullYear()}`;
}

/** The next row for the arrow keys, staying inside the list. */
export function stepSelection(index: number, length: number, step: 1 | -1): number {
  if (length === 0) return -1;
  if (index < 0) return step > 0 ? 0 : length - 1;
  return Math.min(length - 1, Math.max(0, index + step));
}
