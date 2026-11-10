import { validateProject, type Project } from "../../domain/project/schema.ts";
import { serializeProject } from "../../lib/bim/model.ts";
import { readProjectFile } from "../../lib/bim/history.ts";
import {
  assertValidatedProjectSize,
  PROJECT_FILE_LIMIT,
  PROJECT_FILE_SIZE_ERROR,
} from "../../interop/project-file/size.ts";
import { ensureDocumentFolder } from "../views/documents.ts";
import { projectFileName } from "./save-state.ts";

export type ProjectFileSource = { name: string; size: number; text(): Promise<string> };
export type DownloadPort = (text: string, filename: string) => void;
/**
 * Saving port (docs/DATEISICHERHEIT.md, S7). The browser can only request a download and never
 * learns whether the file reached the disk; a desktop adapter writes the file and reports
 * "written". Only "written" confirms durable storage.
 */
export type SaveOutcome = { status: "download-requested" } | { status: "written"; path: string };
export type SavePort = (text: string, filename: string) => SaveOutcome;

/** Preparation never publishes a model or changes history. Cancellation discards this result. */
export async function prepareProjectOpen(file: ProjectFileSource) {
  if (file.size > PROJECT_FILE_LIMIT) throw new Error(PROJECT_FILE_SIZE_ERROR);
  const project = ensureDocumentFolder(readProjectFile(await file.text()));
  assertValidatedProjectSize(validateProject(project));
  return { name: file.name, project };
}

/** A browser download request cannot confirm durable storage or mark a project saved. */
export function requestProjectDownload(
  project: Project,
  download: DownloadPort,
  now = new Date(),
): { status: "download-requested"; filename: string } {
  return saveProjectFile(
    project,
    (text, filename) => {
      download(text, filename);
      return { status: "download-requested" };
    },
    now,
  ) as { status: "download-requested"; filename: string };
}

/** Save through any port under a name with project, date and time (S2). */
export function saveProjectFile(project: Project, port: SavePort, now = new Date()) {
  // serializeProject already validates the model and enforces the exact UTF-8 budget.
  const text = serializeProject(project);
  const filename = projectFileName(project, now);
  return { ...port(text, filename), filename };
}
