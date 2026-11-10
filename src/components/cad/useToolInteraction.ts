import type { SnapCandidate } from "@/constraints/snapping/engine";
import { useState } from "react";
import { usePrecisionDraft } from "./usePrecisionDraft";
import { evaluateInteraction, confirmInteraction } from "@/application/tools/interaction";
import type { ToolInteraction } from "@/application/tools/interaction";
import type { Point2 } from "@/geometry/primitives/point";
/** One lifecycle for every adapter: input, preview, click, confirmation and cancellation. */
export function useToolInteraction(adapter: ToolInteraction | null, suspended = false) {
  const draft = usePrecisionDraft(adapter?.identity ?? null, adapter?.initialAngle);
  const [failure, setFailure] = useState<{ identity: object; message: string } | null>(null);
  const preview = evaluateInteraction(adapter, draft.angle, draft.length, draft.aim);
  // The aim may have moved since this render (it no longer re-renders the workspace, L2):
  // confirming and capturing read the live aim.
  const livePreview = () =>
    draft.hasInput
      ? preview
      : evaluateInteraction(adapter, draft.angle, draft.length, draft.aims.get());
  const confirm = (point?: Point2, candidate?: SnapCandidate | null) => {
    if (!adapter || suspended) return;
    const target = point ?? livePreview().value?.point;
    if (!target) return;
    try {
      confirmInteraction(adapter, target, candidate);
      setFailure(null);
    } catch (error) {
      setFailure({
        identity: adapter.identity,
        message: error instanceof Error ? error.message : "Ungültige Aktion.",
      });
    }
  };
  const pick = (point: Point2, candidate?: SnapCandidate | null) => {
    if (!adapter) return;
    if (adapter.click === "direction" && !draft.hasInput) draft.fix(adapter.origin, point);
    else confirm(draft.hasInput ? undefined : point, draft.hasInput ? undefined : candidate);
  };
  return {
    adapter,
    suspended,
    draft: {
      ...draft,
      move: (point: Point2) => {
        if (!suspended) draft.move(point);
      },
    },
    preview,
    target: draft.hasInput ? (preview.value?.point ?? null) : undefined,
    error:
      failure?.identity === adapter?.identity
        ? (failure?.message ?? "")
        : draft.hasInput
          ? preview.error
          : "",
    confirm,
    pick,
    captureDirection: () => {
      const live = livePreview();
      if (live.value) draft.change(String(live.value.degrees), draft.length);
    },
    cancel: () => {
      setFailure(null);
      adapter?.cancel();
    },
  };
}
