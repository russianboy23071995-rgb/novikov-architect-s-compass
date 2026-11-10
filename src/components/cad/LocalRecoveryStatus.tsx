import { rasterBudgetWarning } from "@/domain/project/raster-budget";
import { ShieldCheck, ShieldOff } from "lucide-react";
import type { AutosaveState } from "@/application/project-files/autosave";
import { useEffect, useRef, useState } from "react";
import type { Project } from "@/domain/project/schema";
import {
  createRecoveryStatusTracker,
  type RecoveryStatus,
} from "@/application/project-files/recovery-status";
import {
  browserRecoveryCatalog,
  subscribeRecoveryChanges,
} from "@/interop/project-file/recovery-storage";

export function LocalRecoveryStatus({
  autosave,
  project,
  context,
  onOpen,
}: {
  autosave: AutosaveState;
  project: Project;
  context: unknown;
  onOpen: () => void;
}) {
  const tracker = useRef<ReturnType<typeof createRecoveryStatusTracker> | null>(null);
  const [result, setResult] = useState<{
    status: RecoveryStatus;
    project: Project;
    context: unknown;
  } | null>(null);
  useEffect(() => {
    const query = createRecoveryStatusTracker(browserRecoveryCatalog, (status, project, context) =>
      setResult({ status, project, context }),
    );
    tracker.current = query;
    const refresh = () => {
      void query.refresh();
    };
    const unsubscribe = subscribeRecoveryChanges(refresh);
    window.addEventListener("focus", refresh);
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      query.dispose();
      unsubscribe();
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", visible);
      tracker.current = null;
    };
  }, []);
  useEffect(() => {
    tracker.current?.update(project, context);
  }, [project, context]);
  const status: RecoveryStatus =
    result?.project === project && result.context === context
      ? result.status
      : { kind: "checking" };
  const budgetWarning = rasterBudgetWarning(project);
  const text = budgetWarning
    ? "Lokale Sicherung nicht möglich: Bildpixelbudget überschritten"
    : autosave.startupPending
      ? "Wiederherstellungsentscheidung ausstehend"
      : autosave.enabled && autosave.error
        ? "Autosicherung pausiert"
        : autosave.busy
          ? "Snapshot wird geschrieben…"
          : status.kind === "current"
            ? "Lokaler Snapshot aktuell"
            : status.kind === "changed"
              ? "Änderungen seit Snapshot"
              : status.kind === "missing"
                ? "Kein lokaler Snapshot"
                : status.kind === "unavailable"
                  ? "Sicherungsstatus unbekannt"
                  : "Snapshot wird geprüft…";
  const detail =
    status.kind === "current" || status.kind === "changed"
      ? `Stand: ${new Date(status.savedAt).toLocaleString()}. `
      : status.kind === "unavailable"
        ? `${status.message} `
        : "";
  const active = autosave.enabled && !autosave.error && !autosave.startupPending && !budgetWarning;
  const automation = active
    ? "Autosicherung aktiv"
    : autosave.enabled
      ? "Autosicherung pausiert"
      : "Autosicherung ausgeschaltet";
  const Icon = active ? ShieldCheck : ShieldOff;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${automation}. ${text}`}
      title={`${autosave.enabled ? "Autosicherung an. " : "Autosicherung aus. "}${autosave.enabled && autosave.error ? `${autosave.error} ` : ""}${detail}${budgetWarning ?? ""} Nur lokale Wiederherstellung in diesem Browser, kein externes Backup. Klicken öffnet die Wiederherstellung.`}
      className={`flex size-6 shrink-0 items-center justify-center rounded hover:bg-secondary/60 ${active ? "text-emerald-600" : "text-red-600"}`}
    >
      <Icon className="size-4" aria-hidden="true" />
      <span className="sr-only" role="status">
        {automation}. {text}
      </span>
    </button>
  );
}
