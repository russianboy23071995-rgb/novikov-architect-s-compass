import { commandFailure } from "./failure.ts";

/**
 * Error codes of the command layer (docs/BEFEHLSSCHICHT.md). Text, voice, the properties and
 * later an AI read the code; the message is the German text for the user.
 */
export const COMMAND_ERROR_CODES = {
  BEFEHL_UNBEKANNT: "Diesen Befehl gibt es nicht.",
  PARAMETER_FEHLT: "Ein nötiger Wert fehlt.",
  WERT_UNGUELTIG: "Ein Wert ist ungültig (keine Zahl, außerhalb der Grenzen oder falsche Art).",
  ZIEL_FEHLT: "Das genannte Bauteil oder Geschoss gibt es nicht (mehr).",
  AUSWAHL_UNGUELTIG: "Die Auswahl ist leer, ausgeblendet oder nicht mehr aktuell.",
  GESCHOSS_OFFEN: "Die Geschosshöhe ist noch nicht festgelegt.",
  PASST_NICHT: "Das Ergebnis verletzt eine Regel des Modells.",
  VERALTET: "Das Modell hat sich seit der Vorschau geändert.",
} as const;

export type CommandErrorCode = keyof typeof COMMAND_ERROR_CODES;

export class CommandError extends Error {
  readonly code: CommandErrorCode;
  /** The parameter the error is about, when there is one. */
  readonly parameter: string | undefined;
  constructor(code: CommandErrorCode, message: string, parameter?: string) {
    super(message);
    this.name = "CommandError";
    this.code = code;
    this.parameter = parameter;
  }
}

/** A thrown error of a checked action as a command error with code. The actions keep their own
 * German (or older English) messages; the code is read from them, the text stays the rule. */
export function toCommandError(error: unknown, kind?: string): CommandError {
  if (error instanceof CommandError) return error;
  const message = error instanceof Error ? error.message : "";
  // The shared fit rule of openings names the window; a door gets its own wording.
  if (kind === "door" && /must fit within its wall/.test(message))
    return new CommandError(
      "PASST_NICHT",
      "Änderung nicht möglich: Die Tür muss vollständig in die Wand passen.",
    );
  if (/^(?:Unknown|Unbekannte?r?) |Missing target|Bauteil muss vorhanden/u.test(message))
    return new CommandError("ZIEL_FEHLT", commandFailure(error).message);
  if (
    /sichtbare, aktuelle Auswahl|nicht mehr sichtbar oder aktuell|nur Elemente eines Geschosses/u.test(
      message,
    )
  )
    return new CommandError("AUSWAHL_UNGUELTIG", message);
  if (/Geschosshöhen? .*festlegen|Geschosshöhe nicht festgelegt/u.test(message))
    return new CommandError("GESCHOSS_OFFEN", message);
  if (/geändert\. .*erneut/u.test(message)) return new CommandError("VERALTET", message);
  return new CommandError("PASST_NICHT", commandFailure(error).message);
}
