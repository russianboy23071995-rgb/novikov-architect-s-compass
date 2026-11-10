import { useRef, useState, useSyncExternalStore } from "react";
import type { Point2 } from "@/geometry/primitives/point";
import { precisionTarget } from "@/application/input/precision";

/**
 * The live pointer aim of a precision input, outside React state (Phase 2, L2,
 * docs/performance/PHASE2_LEISTUNG.md): a pointer move only notifies the components that show the
 * aim (the input window), not the whole workspace. Typed angle or length still re-render the owner,
 * because the numeric target then follows the aim.
 */
export type AimStore = {
  get(): Point2 | null;
  subscribe(listener: () => void): () => void;
};
function createAimStore() {
  let aim: Point2 | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => aim,
    /** Forget the aim without notifying (called while rendering a new interaction). */
    reset() {
      aim = null;
    },
    set(next: Point2 | null) {
      if (next === aim) return;
      aim = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
/** The current aim of a store, re-rendering only the calling component. */
export function useAim(store: AimStore): Point2 | null {
  return useSyncExternalStore(store.subscribe, store.get, () => null);
}

/** One transient input lifecycle shared by editing and drawing tools. */
export function usePrecisionDraft(context: object | null, initialAngle = "") {
  const [saved, setSaved] = useState<{
    context: object;
    angle: string;
    length: string;
    focus: Point2 | null;
  } | null>(null);
  const store = useRef<ReturnType<typeof createAimStore> | null>(null);
  store.current ??= createAimStore();
  const aims = store.current;
  const aimContext = useRef<object | null>(null);
  // A new interaction starts without the previous one's aim.
  if (aimContext.current !== context) {
    aimContext.current = context;
    aims.reset();
  }
  const current = saved?.context === context ? saved : null;
  const draft = current ?? { angle: initialAngle, length: "", focus: null };
  const hasInput = !!(draft.angle.trim() || draft.length.trim());
  // Re-render the owner on a move only while typed input depends on the aim.
  const [, follow] = useState(0);
  const change = (angle: string, length: string) => {
    if (context) setSaved({ ...draft, context, angle, length });
  };
  const move = (aim: Point2) => {
    if (!context) return;
    aims.set(aim);
    if (hasInput) follow((n) => n + 1);
  };
  const fix = (origin: Point2, aim: Point2) => {
    if (!context) return;
    try {
      const { degrees } = precisionTarget(origin, aim, "", "0");
      aims.set(aim);
      setSaved({ context, angle: String(degrees), length: "", focus: aim });
    } catch {
      /* Coincident points cannot define a direction. */
    }
  };
  return {
    ...draft,
    /** Aim as of this render; live consumers read `aims` through useAim. */
    aim: context ? aims.get() : null,
    aims: aims as AimStore,
    hasInput,
    change,
    move,
    fix,
  };
}
