# KI-Anschluss über MCP (Teil 1, 13.11.2026)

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

## Eine KI verbinden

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
- **Nichts wird ohne den Nutzer geändert.** Kein Werkzeug von Teil 1 ändert das Modell.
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

- **Kein Übernehmen durch die KI.** Das wäre Teil 2, mit eigener Karte.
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
