import type { Project } from "../../domain/project/schema.ts";
import { sameRecoveryContent } from "./recovery-status.ts";

/**
 * Whether the model differs from the last saved or opened file (S1). Compares content, not
 * identity: undoing back to the saved state counts as saved again. Without a file yet, the
 * starting model is the reference.
 */
export function hasUnsavedChanges(saved: Project, current: Project): boolean {
  return !sameRecoveryContent(saved, current);
}
