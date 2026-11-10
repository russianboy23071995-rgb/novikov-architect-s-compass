import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/domain/project/schema";
import { writeProjectFile } from "@/application/project-files/operations";
import {
  desktopBridge,
  fileNameOf,
  type DesktopOpenedFile,
  type DesktopRecentFile,
} from "@/interop/desktop/bridge";
import { desktopFilePort } from "@/interop/project-file/desktop-file";

/**
 * Desktop program, real project files (docs/DESKTOP.md, PR-D2): the open file, saving to it,
 * "Speichern unter", the recent list, the window title and saving from the close question.
 * In the browser `available` is false and nothing here runs.
 */
export function useDesktopProjectFile(options: {
  project: Project;
  unsaved: boolean;
  markSaved: (project: Project) => void;
  onMessage: (text: string) => void;
  onError: (text: string) => void;
}) {
  const [bridge] = useState(desktopBridge);
  const [path, setPath] = useState<string | null>(null);
  const [recent, setRecent] = useState<DesktopRecentFile[]>([]);
  const busy = useRef(false);

  const refreshRecent = useCallback(async () => {
    const result = await bridge?.files.recent();
    if (result?.ok) setRecent(result.value);
  }, [bridge]);
  useEffect(() => {
    void refreshRecent();
  }, [refreshRecent]);
  useEffect(() => {
    bridge?.setDocument({ path, edited: options.unsaved });
  }, [bridge, path, options.unsaved]);

  const { project, markSaved, onMessage, onError } = options;
  const save = useCallback(
    async (as: boolean): Promise<boolean> => {
      if (!bridge || busy.current) return false;
      busy.current = true;
      const snapshot = project;
      try {
        const result = await writeProjectFile(snapshot, desktopFilePort(bridge, as ? null : path));
        if (result.status === "cancelled") return false;
        markSaved(snapshot);
        setPath(result.path);
        onError("");
        onMessage(`Gespeichert: ${fileNameOf(result.path)}`);
        void refreshRecent();
        return true;
      } catch (error) {
        onError(
          `Speichern fehlgeschlagen: ${error instanceof Error ? error.message : String(error)} Das Modell bleibt erhalten.`,
        );
        return false;
      } finally {
        busy.current = false;
      }
    },
    [bridge, path, project, markSaved, onMessage, onError, refreshRecent],
  );

  // The close question (desktop/main.ts) asks to save; the window closes only after a written file.
  const saveForClose = useRef(save);
  useEffect(() => {
    saveForClose.current = save;
  }, [save]);
  useEffect(
    () =>
      bridge?.onSaveRequest(() => {
        void saveForClose.current(false).then((written) => {
          if (written) bridge.closeAfterSave();
        });
      }),
    [bridge],
  );

  const read = useCallback(
    async (request: () => ReturnType<NonNullable<typeof bridge>["files"]["openProject"]>) => {
      const result = await request();
      if (!result.ok) throw new Error(result.error);
      void refreshRecent();
      return result.value as DesktopOpenedFile | null;
    },
    [refreshRecent],
  );
  const open = useCallback(
    () => (bridge ? read(() => bridge.files.openProject()) : Promise.resolve(null)),
    [bridge, read],
  );
  const openRecent = useCallback(
    (file: string) => (bridge ? read(() => bridge.files.openRecent(file)) : Promise.resolve(null)),
    [bridge, read],
  );

  return {
    available: !!bridge,
    path,
    /** Set when a project is loaded: its file, or null for a recovery state. */
    setPath,
    recent,
    save: () => save(false),
    saveAs: () => save(true),
    open,
    openRecent,
  };
}
