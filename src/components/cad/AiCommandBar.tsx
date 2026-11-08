import type { CalibrationContext } from "@/application/references/calibration";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, Mic, MousePointerClick, X } from "lucide-react";
import novikovLogo from "@/assets/novikov-logo.png";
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

type Props = {
  calibration?: CalibrationContext | undefined;
  project: Project;
  targets: SelectionSet;
  visibility: LayerVisibilityPolicy;
  onExecute: (preview: SelectionCommandPreview) => void;
  /** Selects the elements an answer counted (L17). */
  onSelectTargets?: (targets: SelectionSet) => void;
  onFocus?: () => void;
};

export function AiCommandBar({
  project,
  targets,
  visibility,
  onExecute,
  onSelectTargets,
  onFocus,
  calibration,
}: Props) {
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
      // Without a selection the microphone takes questions to the model (L17).
      setMessage("Frage an das Modell …");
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
          else setError("Befehle wirken auf eine Auswahl. Zuerst Elemente auswählen.");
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
          preview: setPreview,
          question: ask,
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
  const interpret = () => {
    reset();
    if (isModelQuestion(command)) {
      ask(command);
      return;
    }
    if (!targets.length) {
      setError(
        `Frage nicht erkannt; Befehle wirken auf eine Auswahl. Fragen zum Beispiel: ${MODEL_QUESTION_EXAMPLES[0]}`,
      );
      return;
    }
    try {
      setPreview(previewSelectionCommand(project, targets, visibility, command, calibration));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Befehl konnte nicht geprüft werden.");
    }
  };
  return (
    <div
      data-menu-obstacle
      className="command-glass absolute bottom-5 left-1/2 z-30 w-[min(620px,calc(100%-32px))] -translate-x-1/2 rounded-xl border border-border p-2"
    >
      <form
        onFocus={onFocus}
        className="flex items-center gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          interpret();
        }}
      >
        <img src={novikovLogo} alt="NOVIKOV" className="size-6 object-contain" />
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
                    : MODEL_QUESTION_EXAMPLES[0]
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
                ? "Frage an das Modell sprechen"
                : "Sprachbefehl oder Frage für die gesamte Auswahl"
          }
        >
          <Mic />
        </Button>
        <Button
          type="submit"
          size="icon"
          disabled={listening || !command.trim()}
          aria-label="Befehl prüfen"
        >
          <ArrowUp />
        </Button>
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
                  onExecute(activePreview);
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
