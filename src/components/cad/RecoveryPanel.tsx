import { RecoveryMaintenanceControls } from "./RecoveryMaintenanceControls";

import type { useLocalAutosave } from "./useLocalAutosave";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Project } from "@/domain/project/schema";
import {
  readProjectRecovery,
  listRecoveryCheckpoints,
  readRecoveryCheckpoint,
  listRecoveryProjects,
  queryRecoveryProjects,
  recoveryContentSummary,
  type RecoverySummary,
} from "@/application/project-files/recovery-catalog";
import {
  browserRecoveryCatalog,
  subscribeRecoveryChanges,
} from "@/interop/project-file/recovery-storage";
import { FloatingPanel } from "./FloatingPanel";
import { CHECKPOINT_REASON_TEXT } from "@/application/project-files/checkpoints";
import { Button } from "@/components/ui/button";

export function RecoveryPanel({
  autosave,
  onClose,
  onPrepare,
}: {
  autosave: ReturnType<typeof useLocalAutosave>;
  onClose: () => void;
  onPrepare: (candidate: { name: string; project: Project }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const hold = autosave.hold;
  useEffect(() => {
    hold("recovery-dialog", busy);
    return () => hold("recovery-dialog", false);
  }, [busy, hold]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [candidate, setCandidate] = useState<Awaited<ReturnType<typeof readProjectRecovery>>>(null);
  // S4 (docs/DATEISICHERHEIT.md): older kept states of the checked project, newest first.
  const [older, setOlder] = useState<{
    projectId: string;
    entries: Awaited<ReturnType<typeof listRecoveryCheckpoints>>;
  } | null>(null);
  const [olderLabel, setOlderLabel] = useState("");
  const content = useMemo(
    () => (candidate ? recoveryContentSummary(candidate.project) : null),
    [candidate],
  );
  const [projects, setProjects] = useState<RecoverySummary[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const generation = useRef({ value: 0 });
  useEffect(() => {
    const lifetime = generation.current;
    const current = ++generation.current.value;
    setBusy(true);
    void listRecoveryProjects(browserRecoveryCatalog)
      .then(
        (result) => {
          if (generation.current.value === current) {
            setProjects(result.projects);
            setWarnings(result.warnings);
          }
        },
        (error) => {
          if (generation.current.value === current)
            setError(error instanceof Error ? error.message : "Speicher nicht verfügbar.");
        },
      )
      .finally(() => {
        if (generation.current.value === current) setBusy(false);
      });
    return () => {
      lifetime.value++;
    };
  }, []);
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeRecoveryChanges(() => {
      void queryRecoveryProjects(browserRecoveryCatalog).then(
        (result) => {
          if (active) setProjects(result.projects);
        },
        () => {
          /* Existing snapshot/error presentation remains available. */
        },
      );
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const run = async (id?: string) => {
    const current = ++generation.current.value;
    setBusy(true);
    setError("");
    setMessage("");
    setCandidate(null);
    setOlderLabel("");
    try {
      if (id === undefined) {
        const result = await autosave.saveNow();
        if (!result) return;
        const listing = await listRecoveryProjects(browserRecoveryCatalog);
        if (generation.current.value !== current) return;
        setProjects(listing.projects);
        setWarnings(listing.warnings);
        setMessage(`Lokaler Snapshot erstellt: ${new Date(result.savedAt).toLocaleString()}.`);
      } else {
        const result = await readProjectRecovery(browserRecoveryCatalog, id);
        if (generation.current.value !== current) return;
        setCandidate(result);
        if (!result) setMessage("Kein lokaler Wiederherstellungsstand vorhanden.");
        const entries = await listRecoveryCheckpoints(browserRecoveryCatalog, id).catch(() => []);
        if (generation.current.value === current) setOlder({ projectId: id, entries });
      }
    } catch (e) {
      if (generation.current.value === current)
        setError(e instanceof Error ? e.message : "Wiederherstellungsspeicher nicht verfügbar.");
    } finally {
      if (generation.current.value === current) setBusy(false);
    }
  };
  const openOlder = async (projectId: string, savedAt: string) => {
    const current = ++generation.current.value;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await readRecoveryCheckpoint(browserRecoveryCatalog, projectId, savedAt);
      if (generation.current.value !== current) return;
      setCandidate({
        ...result,
        fallback: false,
        name: "Älterer Sicherungsstand",
        renamedRooms: [],
      });
      setOlderLabel(`Älterer Stand · ${new Date(savedAt).toLocaleString()}`);
    } catch (e) {
      if (generation.current.value === current)
        setError(e instanceof Error ? e.message : "Älterer Stand nicht lesbar.");
    } finally {
      if (generation.current.value === current) setBusy(false);
    }
  };
  return (
    <FloatingPanel open title="Lokale Wiederherstellung" onClose={onClose} width={600} height={560}>
      <div className="space-y-4 overflow-auto p-4 text-xs">
        <p>
          Je Projekt-ID ein gesicherter Stand, sein gültiger Vorgänger und bis zu zehn ältere Stände
          (alle 15 Minuten Arbeit sowie vor dem Öffnen einer Datei, dem Wiederherstellen und dem
          Löschen vieler Elemente), nur in diesem Browser unter dieser Adresse. Andere Projekte
          bleiben erhalten; Dateien mit gleicher Projekt-ID teilen einen Stand. Dies ist kein
          externes Backup. Beim Löschen der Browserdaten gehen diese Stände verloren.
        </p>
        <p>
          Gespeichert werden die übernommenen Projektänderungen einschließlich Abbildern.
          Unbestätigte Eingaben und Undo-History sind nicht enthalten.
        </p>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={autosave.state.enabled}
            onChange={(event) => autosave.setEnabled(event.target.checked)}
          />
          Automatisch lokal sichern
        </label>
        <p>
          Nach 2 Sekunden Bearbeitungspause. Standardmäßig aktiv. Deine Auswahl bleibt bei
          Projektwechsel und Neustart in diesem Browser gespeichert. Eine bereits gestartete
          Transaktion kann noch abschließen.
        </p>
        {autosave.preferenceError && <p role="alert">{autosave.preferenceError}</p>}
        {autosave.state.busy && <p role="status">Lokaler Snapshot wird geschrieben…</p>}
        {autosave.state.error && (
          <p role="alert">
            {autosave.state.enabled ? "Autosicherung pausiert. " : ""}
            {autosave.state.error} Sie versucht es von selbst erneut (nach 5 s, 30 s, dann alle 2
            Minuten); „Snapshot erstellen“ versucht es sofort.
          </p>
        )}
        {/* S6 (docs/DATEISICHERHEIT.md): without it the browser may delete the store when space runs short. */}
        {autosave.persistent === false && (
          <p>
            Der Browser hat dauerhaften Speicher nicht zugesagt: Bei Platzmangel darf er die lokale
            Sicherung löschen. Speichere das Projekt deshalb regelmäßig als Datei.
          </p>
        )}
        <div className="flex gap-2">
          <Button size="sm" disabled={busy || autosave.state.busy} onClick={() => void run()}>
            Snapshot erstellen
          </Button>
        </div>
        <RecoveryMaintenanceControls
          state={autosave.maintenanceState}
          run={autosave.runMaintenance}
          cancel={autosave.cancelMaintenance}
          close={autosave.closeMaintenanceDialog}
        />
        {warnings.map((warning, index) => (
          <p key={index} role="alert">
            {warning}
          </p>
        ))}
        <table className="w-full text-left">
          <caption className="text-left">Gesicherte Projekte</caption>
          <thead>
            <tr>
              <th>Projekt-ID</th>
              <th>Zeitpunkt</th>
              <th>
                <span className="sr-only">Aktion</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {projects.map((entry) => (
              <tr key={entry.projectId}>
                <td className="max-w-48 break-all">{entry.projectId}</td>
                <td>{new Date(entry.savedAt).toLocaleString()}</td>
                <td>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void run(entry.projectId)}
                  >
                    Stand prüfen
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!busy && projects.length === 0 && !error && <p>Noch keine gesicherten Projekte.</p>}
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
        {candidate && content && (
          <div className="space-y-3 rounded border p-3">
            <p>
              {olderLabel ||
                `${
                  candidate.fallback
                    ? "Gültiger Vorgänger (letzter Stand beschädigt)"
                    : "Letzter gültiger Stand"
                } · ${new Date(candidate.savedAt).toLocaleString()}`}
            </p>
            <p>
              Projekt: {candidate.project.id} · {content.storeys} Geschosse · {content.walls} Wände
              · {content.windows} Fenster · {content.doors} Türen · {content.slabs} Decken ·{" "}
              {content.roofs} Dächer · {content.rooms} Räume (gesamtes Projekt)
            </p>
            <Button
              size="sm"
              onClick={() => {
                onPrepare(candidate);
                onClose();
              }}
            >
              Wiederaufnahme vorbereiten
            </Button>
          </div>
        )}
        {older && older.entries.length > 0 && (
          <table className="w-full text-left">
            <caption className="text-left">Ältere Stände von {older.projectId}</caption>
            <tbody>
              {older.entries.map((entry) => (
                <tr key={entry.savedAt}>
                  <td>{new Date(entry.savedAt).toLocaleString()}</td>
                  <td>{CHECKPOINT_REASON_TEXT[entry.reason] ?? entry.reason}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void openOlder(older.projectId, entry.savedAt)}
                    >
                      Stand prüfen
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </FloatingPanel>
  );
}
