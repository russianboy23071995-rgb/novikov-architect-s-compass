import { useEffect, useMemo, useState } from "react";
import type { Project } from "@/domain/project/schema";
import { hasUnsavedChanges } from "@/application/project-files/unsaved-changes";

/**
 * File safety S1 (docs/DATEISICHERHEIT.md): remembers the model of the last saved or opened file
 * and asks the browser to confirm closing or reloading the tab while the model differs from it.
 * `load` marks a completed project load: a new key from an opened file makes the loaded model the
 * saved state; a restored recovery state is not a file and stays unsaved.
 */
export function useUnsavedChanges(project: Project, load: { key: unknown; fromFile: boolean }) {
  const [saved, setSaved] = useState(project);
  const [loadKey, setLoadKey] = useState(load.key);
  if (load.key !== loadKey) {
    setLoadKey(load.key);
    if (load.key && load.fromFile) setSaved(project);
  }
  const unsaved = useMemo(() => hasUnsavedChanges(saved, project), [saved, project]);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      // The browser shows its own question; the text cannot be chosen.
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  return { unsaved, markSaved: setSaved };
}
