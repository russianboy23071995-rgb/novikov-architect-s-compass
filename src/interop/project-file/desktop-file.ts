import type { FileWritePort } from "../../application/project-files/operations.ts";
import type { DesktopBridge } from "../desktop/bridge.ts";

/**
 * Desktop write port (docs/DESKTOP.md, PR-D2): "Speichern" writes to the open file, "Speichern
 * unter" (or no file yet) asks with the system dialog. Errors arrive as German text.
 */
export function desktopFilePort(bridge: DesktopBridge, currentPath: string | null): FileWritePort {
  return async (text, filename) => {
    const result = currentPath
      ? await bridge.files.save(text, currentPath)
      : await bridge.files.saveAs(text, filename);
    if (!result.ok) throw new Error(result.error);
    return result.value ? { status: "written", path: result.value.path } : { status: "cancelled" };
  };
}
