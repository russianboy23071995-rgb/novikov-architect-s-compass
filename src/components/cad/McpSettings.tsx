import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FloatingPanel } from "./FloatingPanel";
import {
  desktopBridge,
  type DesktopFileResult,
  type DesktopMcpStatus,
} from "@/interop/desktop/bridge";

/** The entry for claude_desktop_config.json: Claude starts the bridge with Node. */
function claudeDesktopEntry(bridge: string): string {
  return JSON.stringify({ mcpServers: { novikov: { command: "node", args: [bridge] } } }, null, 2);
}

/**
 * MCP connection (docs/MCP.md): the switch for connecting an AI to the running desktop program.
 * Off until the user switches it on here; the text says plainly that model data then goes to
 * the connected AI.
 */
export function McpSettings({
  open,
  onClose,
  onStatus,
}: {
  open: boolean;
  onClose: () => void;
  /** The workspace shows a sign while the connection is on. */
  onStatus: (status: DesktopMcpStatus | null) => void;
}) {
  const mcp = desktopBridge()?.mcp;
  const [status, setStatus] = useState<DesktopMcpStatus | null>(null);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState("");

  const report = useRef(onStatus);
  report.current = onStatus;
  const take = useCallback((result: DesktopFileResult<DesktopMcpStatus>) => {
    if (result.ok) {
      setStatus(result.value);
      report.current(result.value);
      setError("");
    } else setError(result.error);
  }, []);
  // Asked each time the window opens: the program is the one that knows.
  useEffect(() => {
    if (open && mcp) void mcp.status().then(take);
  }, [open, mcp, take]);

  const copy = (label: string, text: string) => {
    void navigator.clipboard.writeText(text).then(
      () => setCopied(label),
      () => setError("Kopieren nicht möglich."),
    );
  };

  return (
    <FloatingPanel
      open={open}
      title="KI-Anschluss (MCP)"
      onClose={onClose}
      width={480}
      height={560}
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4 text-sm">
        {!mcp || !status ? (
          <p className="text-muted-foreground">
            {mcp
              ? "Der Anschluss wird geladen …"
              : "Den KI-Anschluss gibt es nur im Desktop-Programm."}
          </p>
        ) : (
          <>
            <p>
              Über diesen Anschluss kann sich eine KI mit dem laufenden Programm verbinden: Sie
              sieht die Befehle, liest das offene Modell und schlägt Befehle vor. Ausgeführt wird
              nur, was Sie in der Vorschau mit „Übernehmen“ bestätigen.
            </p>
            <p className="rounded border border-amber-500/50 bg-amber-500/10 p-2 text-xs">
              <strong>Datenschutz:</strong> Ist der Anschluss an, erhält die verbundene KI Daten aus
              dem offenen Projekt (Geschosse, Wände, Fenster, Türen und Räume mit ihren Maßen). Bei
              einer Cloud-KI verlassen diese Daten Ihren Rechner. Der Anschluss ist nur auf diesem
              Rechner erreichbar und verlangt den Zugangsschlüssel.
            </p>
            <label className="flex items-center justify-between gap-4">
              <span className="font-medium">KI-Anschluss einschalten</span>
              <input
                type="checkbox"
                aria-label="KI-Anschluss einschalten"
                className="size-4"
                checked={status.enabled}
                onChange={(event) => void mcp.setEnabled(event.target.checked).then(take)}
              />
            </label>
            <p className="text-xs" role="status">
              {status.error
                ? `Fehler: ${status.error}`
                : status.running
                  ? "Der Anschluss läuft."
                  : "Der Anschluss ist aus."}
            </p>
            <fieldset className="space-y-2" disabled={!status.enabled}>
              <legend className="font-medium">Verbindungsdaten</legend>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded border bg-muted px-2 py-1 text-xs">
                  {status.url}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copy("Adresse", status.url)}
                >
                  Adresse kopieren
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded border bg-muted px-2 py-1 text-xs">
                  {shown ? status.token : "•".repeat(24)}
                </code>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShown(!shown)}>
                  {shown ? "Verbergen" : "Zeigen"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copy("Schlüssel", status.token)}
                >
                  Schlüssel kopieren
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                In der KI als MCP-Server mit HTTP eintragen; der Schlüssel gehört in den Kopf
                „Authorization: Bearer …“. Die Anleitung steht in docs/MCP.md.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void mcp.renewToken().then(take)}
              >
                Neuen Schlüssel erzeugen
              </Button>
              <p className="text-xs text-muted-foreground">
                Ein neuer Schlüssel sperrt jede KI aus, die mit dem alten verbunden war.
              </p>
            </fieldset>
            <fieldset className="space-y-2" disabled={!status.bridge}>
              <legend className="font-medium">Claude Desktop-App</legend>
              <p className="text-xs text-muted-foreground">
                Die Claude Desktop-App erreicht den Anschluss nicht über die Adresse. Sie startet
                dafür ein kleines Zwischenstück. Den Eintrag kopieren, in Claude unter Einstellungen
                → Entwickler → Konfiguration bearbeiten einfügen und Claude neu starten. Der
                Zugangsschlüssel steht nicht im Eintrag.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  status.bridge &&
                  copy("Eintrag für Claude Desktop", claudeDesktopEntry(status.bridge))
                }
              >
                Eintrag für Claude Desktop kopieren
              </Button>
              {!status.bridge && (
                <p className="text-xs text-muted-foreground">
                  In dieser Fassung des Programms ist das Zwischenstück nicht enthalten.
                </p>
              )}
            </fieldset>
            {copied && (
              <p className="text-xs text-muted-foreground" role="status">
                {copied} kopiert.
              </p>
            )}
          </>
        )}
        {error && (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>
    </FloatingPanel>
  );
}
