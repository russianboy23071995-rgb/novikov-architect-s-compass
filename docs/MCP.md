# KI-Anschluss über MCP (Teil 1 bis 3, 13.11.2026)

NOVIKOV CAD lässt sich von einer KI als Werkzeug benutzen. Der Weg dafür ist das „Model Context
Protocol“ (MCP), das KI-Programme verschiedener Hersteller sprechen. Grundlage ist die
Befehlsschicht (docs/BEFEHLSSCHICHT.md): Die KI benutzt dieselben geprüften Befehle wie Text
und Sprache.

**Nutzerentscheidungen (11. und 13.11.2026):**

- NOVIKOV soll als Werkzeug für KIs nutzbar sein; Kunden sollen später ihr eigenes Modell
  anschließen können.
- Der Wert liegt in Fachbefehlen („bemaße mein ganzes Gebäude neu“), nicht im Zeichnen einzelner
  Wände per Text.
- Der Anschluss ist **aus**, bis der Nutzer ihn einschaltet.
- In Teil 1 erzeugt die KI nur **Vorschauen**. Übernommen wird vom Nutzer im Programm.
- Teil 2: Die KI darf einen Befehl **zum Übernehmen vorschlagen**; ausgeführt wird er erst
  nach dem Klick des Nutzers (siehe unten).

## Was die KI in Teil 1 kann

| Werkzeug                  | Inhalt                                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `novikov_list_commands`   | Der Befehlskatalog: Kennung, Titel, Beschreibung, Parameter mit Art und Einheit, Fehlercodes, Beispiel.                                                                |
| `novikov_model_summary`   | Modellstand (`revision`), Geschosse mit Anzahl der Bauteile, ob die automatische Bemaßung aktuell ist. Mit `storey` zusätzlich die Wände dieses Geschosses.            |
| `novikov_preview_command` | Führt einen Befehl als Vorschau aus. Das Programm zeigt sie in der Befehlsleiste („KI: …“); der Nutzer klickt „Übernehmen“ oder „Abbrechen“. Das Modell bleibt gleich. |

- Fehler kommen mit dem Code der Befehlsschicht zurück (`ZIEL_FEHLT`, `WERT_UNGUELTIG`,
  `VERALTET` …) und einer deutschen Meldung.
- Gibt die KI den Modellstand (`revision`) mit, lehnt das Programm den Befehl ab, wenn sich das
  Modell inzwischen geändert hat.
- Die Wandliste nennt höchstens 500 Wände je Geschoss und sagt, wie viele fehlen.

## Einschalten

1. Im Desktop-Programm: Menü **Werkzeuge → KI-Anschluss (MCP)…**
2. **KI-Anschluss einschalten.** Das Fenster nennt die Adresse und den Zugangsschlüssel.
3. Solange der Anschluss läuft, steht oben rechts im Plan **„KI-Anschluss an“**. Jede Anfrage
   der KI erscheint kurz als Meldung („KI-Anfrage: …“).

Im Browser gibt es den Anschluss nicht; der Menüpunkt fehlt dort.

## Welche KI wie verbunden wird

| KI-Programm                   | Weg                                                                                                         | Stand                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------- |
| **Claude Desktop-App**        | Zwischenstück als lokales Programm (Teil 3, siehe unten)                                                    | gebaut, Abnahme beim Nutzer   |
| Claude Code (Terminal)        | Adresse und Zugangsschlüssel (nächster Abschnitt)                                                           | nicht mit dem Produkt geprüft |
| claude.ai im Browser, ChatGPT | nicht möglich: Sie verbinden sich aus dem Internet und erreichen ein Programm auf dem eigenen Rechner nicht | –                             |

## Eine KI über die Adresse verbinden

Eingetragen wird ein MCP-Server mit HTTP:

- **Adresse:** `http://127.0.0.1:47821/mcp`
- **Kopfzeile:** `Authorization: Bearer <Zugangsschlüssel>`

Beispiel für Claude Code (im Terminal, Schlüssel aus dem Fenster einsetzen):

```
claude mcp add --transport http novikov http://127.0.0.1:47821/mcp --header "Authorization: Bearer <Zugangsschlüssel>"
```

Andere KI-Programme haben eigene Wege, einen MCP-Server mit HTTP und Kopfzeile einzutragen.
**Nicht geprüft** ist die Verbindung mit einem bestimmten Produkt: Die Abnahme lief mit einem
Testprogramm auf diesem Rechner (siehe Prüfung). KI-Dienste, die nur Server im Internet
erreichen, kommen an einen Anschluss auf dem eigenen Rechner nicht heran.

## Datenschutz und Sicherheit

- **Aus als Standard.** Ohne Einschalten hört das Programm auf keiner Adresse.
- **Modelldaten gehen an die KI.** Ist der Anschluss an, erhält die verbundene KI Daten aus dem
  offenen Projekt (Geschosse, Bauteile, Maße). Bei einer Cloud-KI verlassen sie den Rechner. Das
  Einstellungsfenster sagt das, bevor eingeschaltet wird.
- **Nur dieser Rechner.** Der Anschluss hört nur auf `127.0.0.1`, nie im Netzwerk.
- **Zugangsschlüssel.** Jede Anfrage braucht ihn; er ist zufällig (64 Zeichen) und liegt in der
  Datei `mcp.json` im Benutzerordner des Programms. „Neuen Schlüssel erzeugen“ sperrt jede KI
  aus, die mit dem alten verbunden war.
- **Keine Webseiten.** Anfragen mit fremdem Rechnernamen oder fremder Herkunft (`Host`,
  `Origin`) werden abgelehnt, bevor der Schlüssel geprüft wird. Das schützt vor Seiten im
  Browser, die den Anschluss ansprechen wollen.
- **Nichts wird ohne den Nutzer geändert.** Kein Werkzeug ändert das Modell von sich aus; auch
  ein Vorschlag aus Teil 2 braucht den Klick auf „Übernehmen“.
- Anfragen sind auf 1 MB begrenzt; es gibt nur `POST` mit JSON.

## Umsetzung

**Ohne Zusatzpaket.** Vorgesehen war das offizielle MCP-Paket (Freigabe des Nutzers lag vor). Der
Hauptprozess des Desktop-Programms wird aber ohne `node_modules` gebaut und ausgeliefert; das
Paket hätte den Bau des Programms und des Installers verändert. Teil 1 spricht das Protokoll
deshalb im nötigen Umfang selbst (rund 100 Zeilen): `initialize`, `ping`, `tools/list`,
`tools/call`, Benachrichtigungen. Es wurde nichts heruntergeladen. Braucht ein späterer Teil
mehr vom Protokoll, ist das Paket wieder die erste Wahl – dann mit eigenem Auftrag für den Bau.

- `desktop/mcp-protocol.ts`: die Nachrichten des Protokolls, ohne Netz und ohne Electron.
  Protokollstände `2025-06-18`, `2025-03-26`, `2024-11-05`.
- `desktop/mcp-server.ts`: der HTTP-Anschluss („Streamable HTTP“, Antworten als JSON, kein
  Datenstrom zum Client, keine Sitzungen), `refuseMcpRequest` (Prüfungen vor jeder Anfrage),
  `parseMcpSettings` (Einstellungen, im Zweifel aus).
- `desktop/mcp-service.ts`: Schalter, Schlüssel und der Weg zur App. Im Hauptprozess liegt keine
  Fachlogik: Er fragt die App über die Brücke (`novikov:mcp-call`, `novikov:mcp-answer`).
- `desktop/preload.ts`, `desktop/bridge-types.ts`, `src/interop/desktop/bridge.ts`: die Brücke
  `novikovDesktop.mcp`.
- `src/application/mcp/tools.ts`: die drei Werkzeuge. `runMcpTool` wirft nie; Fehler kommen als
  Text mit Code zurück.
- `src/components/cad/CadWorkspace.tsx`: beantwortet Anfragen aus dem gezeigten Modellstand und
  öffnet die Vorschau in der Befehlsleiste. `McpSettings.tsx`: das Einstellungsfenster.

## Prüfung

- `desktop/mcp.test.ts` (6 Tests): Protokoll (Anmeldung, Werkzeuge, Benachrichtigungen,
  Fehlercodes), Einstellungen, Ablehnungen (fremder Rechnername, fremde Herkunft, fehlender
  oder falscher Schlüssel, falsche Methode), und der echte HTTP-Anschluss mit einem Client.
- `src/application/mcp/tools.test.ts` (5 Tests): Katalog, Übersicht, Wandliste, Vorschau ohne
  Änderung am Modell, Fehlercodes, veralteter Modellstand.
- Insgesamt 1895 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Desktop-Programm (13.11.2026, Windows, Entwicklungsfenster mit eigenem Profil):**
  ein Testprogramm als Client über HTTP.
  - Anmeldung, Werkzeugliste, Befehlskatalog (10 Befehle), Übersicht und Wandliste kommen an.
  - `novikov_preview_command` mit `dimension.auto`: Antwort „6 Maßketten“; im Programm steht
    die Vorschau „KI: Gebäude bemaßen“ mit oranger Gebäudehülle. Danach hat das Modell weiter
    0 automatische Maßketten – nichts wurde übernommen.
  - Unbekanntes Geschoss: `ZIEL_FEHLT`. Falscher Schlüssel: 401.
  - Anzeige „KI-Anschluss an“ sichtbar. Ausschalten über die Brücke: Adresse nicht mehr
    erreichbar, Einstellung gespeichert.

## Grenzen

- **Kein Übernehmen ohne Klick.** Auch in Teil 2 bestätigt immer der Nutzer.
- **Keine Verbindung mit einem echten KI-Produkt geprüft** (siehe oben). Das Einstellungsfenster
  selbst wurde nicht von Hand bedient; geprüft sind die Brücke dahinter und der Anschluss.
- Nur das offene Projekt im Desktop-Programm, nur ein Fenster.
- Fragt die KI, bevor das Programmfenster fertig geladen ist, bekommt sie nach 20 Sekunden
  „NOVIKOV CAD hat nicht geantwortet“.
- Die Übersicht nennt Wände; Fenster, Türen und Räume gibt es nur als Anzahl.
- Der Anschluss liegt fest auf 47821. Ist er belegt, meldet das Einstellungsfenster den Fehler;
  umstellen lässt er sich nur in der Datei `mcp.json`.
- macOS: gebaut und vom Startest der Prüfläufe erfasst, der Anschluss dort aber nicht von Hand
  geprüft.

## Teil 2: Vorschlagen und nach dem Klick weiterarbeiten (PR-MCP-2, 13.11.2026)

**Anlass:** In Teil 1 erfuhr die KI nie, was aus ihrer Vorschau wurde. Für Aufgaben in mehreren
Schritten ist das eine Sackgasse.

**Neue Werkzeuge:**

| Werkzeug                  | Inhalt                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `novikov_propose_command` | Schlägt einen Befehl zum Übernehmen vor. Das Programm zeigt die Vorschau („KI-Vorschlag: …“) und wartet auf den Klick des Nutzers. |
| `novikov_proposal_status` | Fragt mit dem Ticket nach, was aus einem Vorschlag geworden ist, und wartet dabei wieder kurz auf den Klick.                       |

**Ablauf:**

1. Die KI schlägt vor. Das Programm prüft den Befehl sofort; kann er nicht laufen, kommt der
   Fehlercode zurück und nichts wird gezeigt.
2. Die Vorschau steht in der Befehlsleiste. Der Nutzer klickt „Übernehmen“ oder „Abbrechen“.
3. Die KI bekommt den Status, den neuen Modellstand (`revision`) und ein Ticket.

| Status        | Bedeutung                                                                                                 |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `uebernommen` | Der Nutzer hat übernommen. Das Modell ist geändert, ein Rückgängig-Schritt.                               |
| `abgelehnt`   | Der Nutzer hat die Vorschau geschlossen. Nichts wurde geändert.                                           |
| `geaendert`   | Der Nutzer hat den Befehl in der Vorschau geändert (z. B. Wände abgewählt) oder einen anderen ausgeführt. |
| `veraltet`    | Das Modell hat sich geändert, während der Vorschlag offen war.                                            |
| `ersetzt`     | Die KI hat einen neueren Vorschlag geschickt.                                                             |
| `offen`       | Der Nutzer hat nach 45 Sekunden noch nicht entschieden. Später mit dem Ticket nachfragen.                 |

**Regeln:**

- **Immer ein Klick des Nutzers.** Es gibt keinen Schalter „ohne Nachfrage übernehmen“.
- **Ein Vorschlag zur Zeit.** Ein neuer ersetzt einen offenen.
- **45 Sekunden Wartezeit je Anfrage**, weil viele KI-Programme nach etwa einer Minute
  abbrechen. Der Vorschlag bleibt danach im Programm stehen.
- Die letzten 20 Tickets bleiben beantwortbar; ein unbekanntes Ticket ergibt `ZIEL_FEHLT`.
- Rückgängig bleibt beim Nutzer; die KI hat dafür kein Werkzeug.

**Mehr lesen:** `novikov_model_summary` mit `storey` nennt jetzt auch Fenster, Türen (je mit
Wand, Breite, Höhe, Lage) und Räume (Name, Fläche) – je höchstens 500. Damit kann die KI Ziele
für weitere Befehle nennen. Es gehen dadurch mehr Modelldaten an die verbundene KI; der Hinweis
im Einstellungsfenster nennt das.

**Umsetzung:**

- `src/application/mcp/proposals.ts`: der Zustand eines Vorschlags als reine Funktionen
  (`openProposal`, `proposalAfterPreview`, `proposalAfterApply`, `supersedeProposal`,
  `proposalReply`). Verglichen wird der geprüfte Befehl mit dem, was die Befehlsleiste zeigt.
- `src/application/mcp/tools.ts`: die beiden Werkzeuge und die Listen.
- `CadWorkspace.tsx`: hält Vorschläge und Wartende, entscheidet bei jeder Änderung der Vorschau
  und des Modells, antwortet der KI nach dem Klick oder nach 45 Sekunden.
- `desktop/mcp-service.ts`: Das Programm wartet bis zu 60 Sekunden auf die Antwort der App.

**Prüfung:**

- `proposals.test.ts` (5 Tests): Vorschlag prüft und ändert nichts; Übernehmen, Abbrechen,
  vom Nutzer geändert; veraltet und ersetzt; Antworttexte; Listen für Fenster, Türen, Räume.
- Insgesamt 1914 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Desktop-Programm (13.11.2026, Windows, Entwicklungsfenster mit eigenem
  Profil)**, ein Testprogramm als KI, Klicks im Programmfenster:
  - Vorschlag „Gebäude bemaßen“: Vorschau steht als „KI-Vorschlag: Gebäude bemaßen“; Klick
    „Übernehmen“ nach 3 s; Antwort `uebernommen`, Modellstand 1 → 2, danach 6 automatische
    Maßketten im Modell.
  - Zweiter Vorschlag, Klick „Abbrechen“: `abgelehnt`, Modellstand bleibt 2.
  - Dritter Vorschlag ohne Klick: nach 45 s `offen` mit Ticket; Nachfrage mit dem Ticket,
    dann Klick „Übernehmen“: `uebernommen`, Modellstand 3.
  - Unbekanntes Ticket: `ZIEL_FEHLT`. Neuer Vorschlag bei offenem: der alte meldet `ersetzt`.

**Grenzen von Teil 2:**

- Weiterhin **keine Verbindung mit einem echten KI-Produkt geprüft**.
- Ändert der Nutzer den Vorschlag in der Vorschau und übernimmt dann, erfährt die KI nur
  `geaendert`, nicht was übernommen wurde. Sie muss das Modell neu lesen.
- Schließt der Nutzer das Programm oder lädt die Seite neu, bekommen wartende Anfragen den
  letzten bekannten Status; offene Tickets sind danach unbekannt.
- Nur ein Fenster, nur das offene Projekt, kein Übernehmen ohne Klick.

## Teil 3: Zwischenstück für die Claude Desktop-App (PR-MCP-3, 13.11.2026)

**Befund (Nutzer, 13.11.2026):** Die Verbindung mit der Claude Desktop-App klappte nicht. Der
Anschluss selbst lief und antwortete richtig. Ursache: Die Claude-App baut eine Verbindung „per
Adresse“ nicht selbst auf, sondern über einen Server im Internet – der erreicht `127.0.0.1`
nicht. Lokale Werkzeuge bindet sie anders an: Sie startet ein Programm und spricht mit ihm über
Standardein- und -ausgabe.

**Die Lösung:** `scripts/novikov-mcp-bridge.mjs`, ein kleines Programm ohne Zusatzpakete. Die
Claude-App startet es; es reicht jede Nachricht an den KI-Anschluss des laufenden NOVIKOV CAD
weiter und die Antwort zurück.

- Adresse und Zugangsschlüssel liest es selbst aus der Einstellung des Programms
  (`mcp.json`). **Der Schlüssel steht in keiner Konfiguration der Claude-App.**
- Läuft NOVIKOV CAD nicht, ist der Anschluss aus oder passt der Schlüssel nicht, sagt es das
  der KI in einem Satz, statt abzubrechen.
- Die Werkzeugliste der letzten erfolgreichen Verbindung merkt es sich (`mcp-tools.json`), damit
  die Claude-App die Werkzeuge auch zeigt, wenn NOVIKOV CAD erst später geöffnet wird.
- Es ändert nichts an den Regeln: nur dieser Rechner, nur mit Schlüssel, nichts ohne Klick.

### Einrichten – Schritt für Schritt

Voraussetzung: Node.js ist installiert (auf dem Entwicklungsrechner der Fall).

1. **NOVIKOV CAD starten** und unter **Werkzeuge → KI-Anschluss (MCP)…** den Anschluss
   einschalten.
2. Im selben Fenster unter „Claude Desktop-App“ auf **„Eintrag für Claude Desktop kopieren“**
   klicken.
3. In der **Claude Desktop-App**: Menü **Einstellungen → Entwickler → Konfiguration
   bearbeiten**. Es öffnet sich die Datei `claude_desktop_config.json`.
4. Den kopierten Eintrag einfügen und speichern. Ist die Datei leer, ist der Eintrag der ganze
   Inhalt. Steht dort schon ein Abschnitt `mcpServers`, kommt nur die Zeile mit `"novikov"`
   dazu.
5. Die Claude-App **ganz beenden** (auch im Infobereich der Taskleiste) und neu starten.
6. Im Eingabefeld von Claude über das Zeichen für Werkzeuge/Connectors nachsehen: „novikov“
   steht in der Liste, mit fünf Werkzeugen.
7. Probe: „Welche Befehle hat NOVIKOV CAD?“ oder „Bemaße das Erdgeschoss in NOVIKOV.“ Der
   Vorschlag erscheint in NOVIKOV CAD als „KI-Vorschlag: …“ und wartet auf den Klick.

Der Eintrag sieht so aus (der Pfad zeigt auf den Projektordner):

```json
{
  "mcpServers": {
    "novikov": {
      "command": "node",
      "args": ["C:\\Users\\…\\novikov-architect-s-compass\\scripts\\novikov-mcp-bridge.mjs"]
    }
  }
}
```

**Wenn es nicht klappt:** Die Claude-App schreibt Protokolle nach `%APPDATA%\Claude\logs`
(`mcp.log`, `mcp-server-novikov.log`). Häufige Ursachen: Claude nicht ganz beendet, Tippfehler
im Eintrag (JSON), Node.js fehlt, NOVIKOV CAD läuft nicht.

**Umsetzung:**

- `scripts/novikov-mcp-bridge.mjs`: `createBridge` (Weiterreichen, eigene Antworten wenn das
  Programm nicht erreichbar ist), `settingsFolder` (Ordner der Einstellung je System).
- `desktop/mcp-service.ts`: `bridge` im Status – der Pfad des Zwischenstücks, wenn es neben
  dem Programm liegt. `McpSettings.tsx`: Abschnitt „Claude Desktop-App“ mit dem Knopf.

**Prüfung:**

- `desktop/mcp-bridge.test.ts` (5 Tests): Weiterreichen an einen echten Anschluss; Programm
  geschlossen; ausgeschaltet, nie gestartet, falscher Schlüssel; Ordner je System; als Programm
  mit Zeilen ein und aus, ohne Fehlerausgabe.
- Insgesamt 1919 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme am Desktop-Programm (13.11.2026, Windows, Entwicklungsfenster mit eigenem
  Profil):** Das Zwischenstück als Programm gestartet, wie es die Claude-App tut.
  - Vor dem Start von NOVIKOV CAD: Anmeldung gelingt, der Aufruf nennt den Grund.
  - Nach dem Start, ohne Neustart des Zwischenstücks: fünf Werkzeuge, Modellübersicht.
  - Vorschlag „Gebäude bemaßen“ steht als „KI-Vorschlag“ im Programm; nach dem Klick
    `uebernommen`, Modellstand 1 → 2, 6 Maßketten.
  - Nach dem Schließen des Programms: klare Meldung, die fünf Werkzeuge bleiben gelistet.
  - Das Programm nennt den Pfad des Zwischenstücks; die Datei ist vorhanden.

**Grenzen von Teil 3:**

- **Mit der Claude Desktop-App selbst nicht geprüft** – das kann nur der Nutzer. Geprüft ist das
  Zwischenstück mit einem Testprogramm, das sich wie die Claude-App verhält.
- Läuft aus dem **Projektordner**; ein installiertes Programm trägt das Zwischenstück noch
  nicht (der Knopf ist dort ausgegraut).
- Beim allerersten Start ohne laufendes NOVIKOV CAD ist die Werkzeugliste leer. Reihenfolge
  beim ersten Mal: erst NOVIKOV CAD, dann Claude.
- claude.ai im Browser und ChatGPT bleiben ausgeschlossen (siehe Tabelle oben).
