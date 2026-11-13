import type { CalibrationContext } from "@/application/references/calibration";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, Eye, Mic, MousePointerClick, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  previewSelectionCommand,
  selectionCommandIsCurrent,
  type SelectionCommandPreview,
} from "@/application/commands/selection-command";
import { singleTarget, type SelectionSet } from "@/application/selection/state";
import type { LayerVisibilityPolicy } from "@/application/layers/visibility";
import type { Project } from "@/domain/project/schema";
import { normalizeSpeech, recognitionConstructor, startVoice } from "@/lib/bim/voice";
import {
  answerModelQuestion,
  isModelQuestion,
  MODEL_QUESTION_EXAMPLES,
  type ModelAnswer,
} from "@/application/queries/model-question";
import { startSelectionVoice } from "@/application/commands/selection-voice";
import {
  changeNamesSet,
  isModelChange,
  MODEL_CHANGE_EXAMPLES,
  modelChangeIsCurrent,
  previewModelChange,
  type ModelChangePreview,
  type ModelChangeScope,
} from "@/application/queries/model-change";
import { runCommand, type CommandPreview, type CommandRequest } from "@/application/commands/run";
import { commandFromText, COMMAND_TEXT_EXAMPLES } from "@/application/commands/text";

type Props = {
  calibration?: CalibrationContext | undefined;
  project: Project;
  targets: SelectionSet;
  visibility: LayerVisibilityPolicy;
  /** Model revision of the editing history (docs/BEFEHLSSCHICHT.md): a preview is applied only
   * for the revision it was checked on. */
  revision: number;
  onExecute: (preview: SelectionCommandPreview, revision: number) => void;
  /** Selects the elements an answer counted (L17). */
  onSelectTargets?: (targets: SelectionSet) => void;
  /** Applies a checked change of named model elements as one Undo step (L18). */
  /** All or nothing; "fitting" only after the explicit choice (docs/BEFEHLSSCHICHT.md, PR-B2). */
  onApplyChange?: (preview: ModelChangePreview, scope: ModelChangeScope, revision: number) => void;
  /** Applies the checked preview of a catalogue command as one Undo step
   * (docs/BEFEHLSSCHICHT.md), e.g. "Gebäude bemaßen". */
  onApplyCommand?: (preview: CommandPreview, revision: number) => void;
  /** A command asked for elsewhere (a button): shown here like a typed sentence, with the same
   * preview. A new `nonce` asks again. */
  submit?: { request: CommandRequest; text: string; nonce: number } | undefined;
  /** The shown preview of a catalogue command, or null: the plan draws what it will add. */
  onPreviewCommand?: ((preview: CommandPreview | null) => void) | undefined;
  /** Kubatur (PR-D1): present while the previewed dimensioning uses a correction of the hull;
   * it runs the dimensioning again with the hull the program assumes. */
  onResetHull?: (() => void) | undefined;
  onFocus?: () => void;
};

const notRecognised = `Nicht erkannt. Ohne Auswahl zum Beispiel: ${MODEL_QUESTION_EXAMPLES[0]} · ${MODEL_CHANGE_EXAMPLES[0]} · ${COMMAND_TEXT_EXAMPLES[0]}`;

export function AiCommandBar({
  project,
  targets,
  visibility,
  onExecute,
  onSelectTargets,
  onApplyChange,
  onApplyCommand,
  submit,
  onPreviewCommand,
  onResetHull,
  onFocus,
  calibration,
  revision,
}: Props) {
  // The revision the shown preview was checked on; sent back on apply.
  const [checkedRevision, setCheckedRevision] = useState(revision);
  // Voice results arrive later; they take the revision current at that moment.
  const latestRevision = useRef(revision);
  latestRevision.current = revision;
  const selection = singleTarget(targets);
  const selectionCount = targets.length;
  const [command, setCommand] = useState("");
  const [preview, setPreview] = useState<SelectionCommandPreview | null>(null);
  const activePreview =
    preview && selectionCommandIsCurrent(project, targets, visibility, preview, calibration)
      ? preview
      : null;
  useEffect(() => {
    setPreview(null);
  }, [project, targets, visibility, calibration]);
  // An answer belongs to the model it was computed from (docs/MODELLFRAGEN.md).
  const [answer, setAnswer] = useState<{ project: Project; answer: ModelAnswer } | null>(null);
  const activeAnswer = answer?.project === project ? answer.answer : null;
  // A change preview stays while only the working storey changes (docs/MODELLAENDERUNGEN.md).
  const [change, setChange] = useState<ModelChangePreview | null>(null);
  const activeChange = change && modelChangeIsCurrent(project, visibility, change) ? change : null;
  // The preview of a catalogue command belongs to the model it was checked on.
  const [catalog, setCatalog] = useState<CommandPreview | null>(null);
  const activeCatalog = catalog?.base === project ? catalog : null;
  const reportPreview = useRef(onPreviewCommand);
  reportPreview.current = onPreviewCommand;
  useEffect(() => {
    reportPreview.current?.(activeCatalog);
  }, [activeCatalog]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const cancelVoice = useRef<(() => void) | null>(null);
  const voiceContext = useMemo(
    () => ({ project, targets, visibility, calibration }),
    [project, targets, visibility, calibration],
  );
  const latestContext = useRef(voiceContext);
  latestContext.current = voiceContext;
  useEffect(() => {
    setVoiceAvailable(Boolean(recognitionConstructor(window)));
  }, []);
  useEffect(
    () => () => {
      cancelVoice.current?.();
      cancelVoice.current = null;
    },
    [voiceContext],
  );
  const listen = () => {
    if (listening) {
      cancelVoice.current?.();
      setMessage("Aufnahme abgebrochen.");
      return;
    }
    const RecognitionClass = recognitionConstructor(window);
    if (!RecognitionClass) return;
    reset();
    setListening(true);
    if (!targets.length) {
      // Without a selection the microphone takes questions and changes (L17, L18).
      setMessage("Frage oder Änderung für das Modell …");
      const end = () => {
        setListening(false);
        setMessage("");
      };
      cancelVoice.current = startVoice(RecognitionClass, {
        end,
        error: setError,
        result: (transcript) => {
          const text = normalizeSpeech(transcript);
          setCommand(text);
          if (isModelQuestion(text)) ask(text);
          else if (proposeCommand(text)) return;
          else if (isModelChange(text)) proposeChange(text);
          else setError(notRecognised);
        },
      });
      return;
    }
    setMessage(`Aufnahme für ${targets.length} ausgewählte Elemente …`);
    try {
      cancelVoice.current = startSelectionVoice(
        RecognitionClass,
        voiceContext,
        () => latestContext.current,
        {
          end: () => {
            setListening(false);
            setMessage("");
          },
          error: setError,
          transcript: setCommand,
          preview: (next) => {
            setPreview(next);
            setCheckedRevision(latestRevision.current);
          },
          question: ask,
          change: (text) => {
            if (!isModelChange(text) || !changeNamesSet(project, text)) return false;
            proposeChange(text);
            return true;
          },
        },
      );
    } catch (error) {
      setListening(false);
      setMessage("");
      setError(error instanceof Error ? error.message : "Aufnahme nicht möglich.");
    }
  };
  const reset = () => {
    setPreview(null);
    setAnswer(null);
    setChange(null);
    setCatalog(null);
    setError("");
    setMessage("");
  };
  const ask = (text: string) => {
    try {
      setAnswer({ project, answer: answerModelQuestion(project, text) });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Frage nicht verstanden.");
    }
  };
  const proposeChange = (text: string) => {
    try {
      setChange(previewModelChange(project, visibility, text));
      setCheckedRevision(latestRevision.current);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Änderung nicht verstanden.");
    }
  };
  /** A sentence that names a catalogue command ("Gebäude bemaßen"): checked by the runner and
   * shown as a preview. False when the text is no such sentence. */
  const proposeRequest = (request: CommandRequest) => {
    try {
      setCatalog(
        runCommand({ project, revision: latestRevision.current }, request, {
          visibility,
          newId: (kind) => `${kind}-${crypto.randomUUID()}`,
        }),
      );
      setCheckedRevision(latestRevision.current);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Befehl konnte nicht geprüft werden.");
    }
  };
  // A request from a button: the same preview as the typed sentence.
  const submitted = useRef(submit?.nonce);
  const proposeLatest = useRef(proposeRequest);
  proposeLatest.current = proposeRequest;
  useEffect(() => {
    if (!submit || submitted.current === submit.nonce) return;
    submitted.current = submit.nonce;
    setPreview(null);
    setAnswer(null);
    setChange(null);
    setCatalog(null);
    setError("");
    setMessage("");
    setCommand(submit.text);
    proposeLatest.current(submit.request);
  }, [submit]);
  const proposeCommand = (text: string): boolean => {
    try {
      const request = commandFromText(project, text);
      if (!request) return false;
      setCatalog(
        runCommand({ project, revision: latestRevision.current }, request, {
          visibility,
          newId: (kind) => `${kind}-${crypto.randomUUID()}`,
        }),
      );
      setCheckedRevision(latestRevision.current);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Befehl konnte nicht geprüft werden.");
    }
    return true;
  };
  const interpret = () => {
    reset();
    if (isModelQuestion(command)) {
      ask(command);
      return;
    }
    if (proposeCommand(command)) return;
    // A change of named elements; with a selection only when it names a set (L18).
    if (isModelChange(command) && (!targets.length || changeNamesSet(project, command))) {
      proposeChange(command);
      return;
    }
    if (!targets.length) {
      setError(notRecognised);
      return;
    }
    try {
      setPreview(previewSelectionCommand(project, targets, visibility, command, calibration));
      setCheckedRevision(latestRevision.current);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Befehl konnte nicht geprüft werden.");
    }
  };
  return (
    <div
      data-menu-obstacle
      // Small at the bottom left until there is something to show (V7, Variante 2).
      className={`command-glass absolute bottom-3 left-3 z-30 rounded-[13px] border border-border p-1 transition-[width] duration-200 ${
        command.trim() ||
        error ||
        message ||
        activeAnswer ||
        activeChange ||
        activeCatalog ||
        activePreview
          ? "w-[min(620px,calc(100%-24px))]"
          : "w-60"
      }`}
    >
      <form
        onFocus={onFocus}
        className="flex items-center gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          interpret();
        }}
      >
        <div className="min-w-0 flex-1">
          <Input
            disabled={listening}
            value={command}
            onChange={(event) => {
              setCommand(event.target.value);
              reset();
            }}
            placeholder={
              calibration
                ? "Referenz auf 5 m kalibrieren"
                : selectionCount > 1
                  ? "Auswahl um 2 m bei 90 Grad verschieben"
                  : selectionCount
                    ? "Wandlänge auf 6 m"
                    : MODEL_CHANGE_EXAMPLES[0]
            }
            aria-label="Modellbefehl"
            className="h-7 border-0 bg-transparent px-2 text-xs shadow-none"
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={!voiceAvailable}
          onClick={listen}
          aria-label={listening ? "Aufnahme abbrechen" : "Spracheingabe starten"}
          aria-pressed={listening}
          title={
            !voiceAvailable
              ? "Browser unterstützt keine Spracherkennung"
              : !targets.length
                ? "Frage oder Änderung für das Modell sprechen"
                : "Sprachbefehl oder Frage für die gesamte Auswahl"
          }
        >
          <Mic />
        </Button>
        {command.trim() && (
          <Button type="submit" size="icon" disabled={listening} aria-label="Befehl prüfen">
            <ArrowUp />
          </Button>
        )}
      </form>
      {selection?.kind === "reference" && (
        <p className="mt-1 text-xs">
          {calibration
            ? "Zwei Messpunkte gebunden. Befehl: Referenz auf 5 m kalibrieren."
            : "Zuerst im On-Demand-Menü zwei Messpunkte für die Kalibrierung aufnehmen."}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-2 text-xs">
          {message}
        </p>
      )}
      {activeAnswer && (
        <div className="mt-2 border-t border-border pt-2 text-xs" aria-label="Antwort">
          <p>
            {activeAnswer.title}: <strong className="text-sm">{activeAnswer.value}</strong>
          </p>
          {activeAnswer.perStorey.length > 0 && (
            <p className="text-muted-foreground">
              {activeAnswer.perStorey.map((s) => `${s.name} ${s.value}`).join(" · ")}
            </p>
          )}
          <p className="text-muted-foreground">Rechenweg: {activeAnswer.method}.</p>
          {activeAnswer.notes.map((note) => (
            <p key={note} className="text-muted-foreground">
              {note}
            </p>
          ))}
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <X />
              Schließen
            </Button>
            {onSelectTargets && activeAnswer.targets.length > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const count = activeAnswer.targets.length;
                  onSelectTargets(activeAnswer.targets);
                  setAnswer(null);
                  setMessage(`${count} Elemente ausgewählt.`);
                }}
              >
                <MousePointerClick />
                Auswählen ({activeAnswer.targets.length})
              </Button>
            )}
          </div>
        </div>
      )}
      {activeChange && (
        <div className="mt-2 border-t border-border pt-2 text-xs" aria-label="Änderungsvorschau">
          <p>
            <strong>{activeChange.title}</strong>
          </p>
          <p>
            {activeChange.summary.slice(activeChange.title.length + 2)}
            {activeChange.perStorey.length > 1 &&
              ` ${activeChange.perStorey.map((s) => `${s.name} ${s.count}`).join(" · ")}`}
          </p>
          <ul
            className="mt-1 max-h-32 overflow-auto text-muted-foreground"
            aria-label="Vorher und nachher"
          >
            {activeChange.items.map((item) => (
              <li key={`${item.target.kind}:${item.target.id}`}>
                {activeChange.perStorey.length > 1 &&
                  `${activeChange.perStorey.find((s) => s.storeyId === item.storeyId)?.name}: `}
                {item.label}: {item.change}
              </li>
            ))}
          </ul>
          {activeChange.skipped.length > 0 && (
            <details className="mt-1" open>
              <summary className="text-destructive">
                Passen nicht ({activeChange.skipped.length})
              </summary>
              <ul className="max-h-24 overflow-auto text-muted-foreground">
                {activeChange.skipped.map((s) => (
                  <li key={s.label}>
                    {s.label}: {s.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {activeChange.notes.map((note) => (
            <p key={note} className="text-muted-foreground">
              {note}
            </p>
          ))}
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <X />
              Abbrechen
            </Button>
            {onSelectTargets && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSelectTargets(activeChange.targets)}
              >
                <Eye />
                Elemente zeigen ({activeChange.targets.length})
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant={activeChange.complete ? "default" : "outline"}
              disabled={!onApplyChange}
              onClick={() => {
                const scope: ModelChangeScope = activeChange.complete ? "all" : "fitting";
                try {
                  onApplyChange?.(activeChange, scope, checkedRevision);
                  const done = activeChange.items.length;
                  setChange(null);
                  setCommand("");
                  setError("");
                  setMessage(
                    `Änderung übernommen: ${done} ${done === 1 ? "Element" : "Elemente"}${scope === "fitting" ? `, ${activeChange.skipped.length} unverändert` : ""}. Rückgängig mit Strg+Z.`,
                  );
                } catch (error) {
                  setChange(null);
                  setError(error instanceof Error ? error.message : "Änderung fehlgeschlagen.");
                }
              }}
            >
              <Check />
              {activeChange.complete
                ? "Übernehmen"
                : `Nur die passenden übernehmen (${activeChange.items.length} von ${activeChange.items.length + activeChange.skipped.length})`}
            </Button>
          </div>
        </div>
      )}
      {activeCatalog && (
        <div className="mt-2 border-t border-border pt-2 text-xs" aria-label="Befehlsvorschau">
          <p>
            <strong>{activeCatalog.title}</strong>
          </p>
          <p>{activeCatalog.summary}</p>
          {activeCatalog.marks.length > 0 && (
            <p className="text-muted-foreground">
              Orange: die angenommene Gebäudehülle. Mit dem Maßkettenwerkzeug eine Wand anklicken,
              um sie ab- oder anzuwählen.
            </p>
          )}
          {activeCatalog.notes.map((note) => (
            <p key={note} className="text-muted-foreground">
              {note}
            </p>
          ))}
          {activeCatalog.hints.map((hint) => (
            <p key={hint.text} className="flex flex-wrap items-center gap-2 text-muted-foreground">
              <span>{hint.text}</span>
              {onSelectTargets && hint.targets.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => onSelectTargets(hint.targets)}
                >
                  <Eye />
                  Wände zeigen
                </Button>
              )}
            </p>
          ))}
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            {onResetHull && (
              <Button type="button" variant="outline" size="sm" onClick={onResetHull}>
                <RotateCcw />
                Auswahl zurücksetzen
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <X />
              Abbrechen
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!onApplyCommand}
              onClick={() => {
                try {
                  onApplyCommand?.(activeCatalog, checkedRevision);
                  setCatalog(null);
                  setCommand("");
                  setError("");
                  setMessage(`${activeCatalog.title}: übernommen. Rückgängig mit Strg+Z.`);
                } catch (error) {
                  setCatalog(null);
                  setError(error instanceof Error ? error.message : "Befehl fehlgeschlagen.");
                }
              }}
            >
              <Check />
              Übernehmen
            </Button>
          </div>
        </div>
      )}
      {activePreview && (
        <div className="mt-2 border-t border-border pt-2">
          <p className="text-xs" aria-label="Befehlsvorschau">
            {activePreview.summary}
          </p>
          <details className="mt-1 text-xs">
            <summary>Ziele ({activePreview.targets.length})</summary>
            <ul className="max-h-24 overflow-auto">
              {activePreview.targets.map((t) => (
                <li key={`${t.kind}:${t.id}`}>
                  {t.kind}: {t.id}
                </li>
              ))}
            </ul>
          </details>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <X />
              Abbrechen
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                try {
                  onExecute(activePreview, checkedRevision);
                  setPreview(null);
                  setCommand("");
                  setError("");
                  setMessage("Änderung übernommen.");
                } catch (error) {
                  setPreview(null);
                  setError(error instanceof Error ? error.message : "Änderung fehlgeschlagen.");
                }
              }}
            >
              <Check />
              Übernehmen
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
