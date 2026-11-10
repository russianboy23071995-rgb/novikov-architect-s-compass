import { useEffect, useState } from "react";
import { queryRecoveryProjects } from "@/application/project-files/recovery-catalog";
import { browserRecoveryCatalog } from "@/interop/project-file/recovery-storage";

/**
 * S3 (docs/DATEISICHERHEIT.md): opening a file whose project ID already has a local recovery state
 * says so. The stored state is not overwritten silently: the first save after opening keeps it as
 * an older state ("vor Öffnen oder Wiederherstellen").
 */
export function ExistingRecoveryNotice({ projectId }: { projectId: string }) {
  const [savedAt, setSavedAt] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void queryRecoveryProjects(browserRecoveryCatalog).then(
      (result) => {
        if (active)
          setSavedAt(result.projects.find((p) => p.projectId === projectId)?.savedAt ?? null);
      },
      () => {
        /* Without a readable catalog the dialog stays as before. */
      },
    );
    return () => {
      active = false;
    };
  }, [projectId]);
  if (!savedAt) return null;
  return (
    <p role="note" className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">
      Für dieses Projekt gibt es einen lokalen Sicherungsstand vom{" "}
      {new Date(savedAt).toLocaleString()}. Er bleibt erhalten: Beim Laden wird er als älterer Stand
      aufbewahrt und lässt sich im Fenster „Wiederherstellung“ wieder öffnen.
    </p>
  );
}
