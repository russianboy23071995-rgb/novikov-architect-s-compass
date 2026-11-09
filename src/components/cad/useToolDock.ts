import { useEffect, useState } from "react";
import { DEFAULT_TOOL_DOCK, parseToolDock, type ToolDock } from "./tool-dock";

const key = "novikov.toolDock";

/**
 * Place of the tool dock, remembered per machine (docs/OBERFLAECHE_MILCHGLAS.md, M4). Read after
 * mounting: the page is rendered on the server first, where the upright default applies.
 */
export function useToolDock() {
  const [dock, setDockState] = useState<ToolDock>(DEFAULT_TOOL_DOCK);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) setDockState(parseToolDock(JSON.parse(stored)));
    } catch {
      /* Default stays. */
    }
  }, []);
  const setDock = (next: ToolDock) => {
    setDockState(next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Session preference remains usable. */
    }
  };
  return { dock, setDock };
}
