# Client – Startfenster des Programms (CL1–CL5)

Stand: 06.12.2026. Nutzerauftrag vom 06.12.2026: Beim Start erscheint zuerst das Logofenster für etwa 3 Sekunden. Danach kommt der „Client“, in dem Projekte geöffnet und verwaltet werden. Später kommen dort Anmeldung und Einstellungen dazu. Das Fenster ist kleiner als das Programm, kein Vollbild, und modern im NOVIKOV-Design. Erst wenn ein Projekt gewählt und geöffnet ist, startet das eigentliche Programm.

## CL1 – Startablauf

1. **Logofenster:** Das Milchglas-Logofenster (docs/INSTALLER.md, LG3) steht mindestens 3 s (`SPLASH_MS` in `desktop/main.ts`).
2. **Client:** Danach erscheint der Client als eigenes Fenster.
3. **Programmfenster:** Es wird erst erstellt, wenn im Client gewählt wurde. Sobald es geladen ist, erscheint es, und der Client schließt sich.

Schließt man den Client ohne Auswahl, beendet sich NOVIKOV CAD. Ein zweiter Programmstart holt das offene Fenster nach vorn: den Client oder das Programm.

## CL2 – Das Fenster

- **Größe:** 960 × 600, veränderbar ab 760 × 480, kein Vollbild.
- **Fenster:** Unter Windows 11 echtes Milchglas (Acrylic). Unter Windows 10 und auf dem Mac ist der Hintergrund hell. Es gibt keine klassische Titelleiste, die Fenstertasten bleiben die des Systems.
- **Links eine Navigation:** das N mit „NOVIKOV · CAD · BIM“ und die Bereiche **Projekte**, **Konto** und **Einstellungen**.
  - Konto und Einstellungen sind Platzhalter mit dem Hinweis „Kommt in einer späteren Version“.
  - Unten steht „Lokal · ohne Anmeldung“.
- **Bereich Projekte, oben die Kacheln:**
  - **Neues Projekt** startet ein leeres Modell mit der Bemaßungsvorlage des Büros.
  - **Öffnen …** zeigt den Windows-Dateidialog.
  - **IFC importieren …**
  - **Wiederherstellen …** erscheint nur, wenn lokale Sicherungsstände da sind.
- **Bereich Projekte, darunter die Liste „Zuletzt verwendet“:**
  - Jede Zeile zeigt Name, Ordner und Datum („Heute, 09:42“, „Gestern, 17:10“, „21.11.2026“). Lange Ordner sind in der Mitte gekürzt, der volle Pfad steht im Tooltip.
  - Über das Suchfeld lässt sich nach Name und Ordner suchen.
  - Ein Klick wählt eine Zeile aus. Doppelklick, Enter oder „Projekt öffnen“ öffnet sie. Die Pfeiltasten wechseln die Zeile.
  - Das „…“-Menü einer Zeile bietet **Im Ordner zeigen** und **Aus Liste entfernen**.
- **Im Browser** (Entwicklung) zeigt die Seite `/start` dasselbe ohne Dateiliste. „Neues Projekt“ führt dort zur Arbeitsfläche.

Code:

- `src/routes/start.tsx` und `src/components/client/ClientWindow.tsx`
- `src/components/client/client-list.ts` (Suche, Ordner, Datum, Pfeiltasten) mit Tests
- Fenster: `createClient` in `desktop/main.ts`

## CL3 – Zuletzt-Liste

- **Datum:** Jeder Eintrag in `recent-files.json` trägt jetzt `openedAt`, die Zeit des letzten Öffnens oder Speicherns. Ältere Einträge ohne Datum bleiben erhalten und zeigen kein Datum.
- **Fehlende Dateien:** Beim Anzeigen prüft das Programm, ob jede Datei noch da ist. Fehlende Dateien erscheinen grau mit „nicht gefunden“, lassen sich nicht öffnen und können entfernt werden.
- **Umfang:** höchstens 10 Einträge, wie bisher.

## CL4 – Übergabe an das Programm

Der Client übergibt nur, was gewählt wurde (`client.choose`). Das Programmfenster holt diese Wahl beim Start genau einmal ab (`start.take`).

- **Datei:** Sie wird erst beim Abholen gelesen und gleich geladen, ohne die Frage „Projektdatei laden?“. Die Frage kommt nur, wenn die Datei etwas zu sagen hat: umbenannte Räume oder zu große Bilder.
- **Neues Projekt:** Das Programm startet wie bisher mit dem leeren Startmodell.
- **IFC:** Das Programm zeigt sofort „IFC importieren“ mit dem Button „IFC-Datei wählen …“. Der Dateidialog braucht einen Klick im Programmfenster.
- **Wiederherstellen:** Das Programm öffnet gleich das Fenster „Wiederherstellung“.

Sicherheit:

- Der Client darf nur Dateien übergeben, die im Windows-Dialog gewählt wurden oder in der Liste stehen. Speichern darf nur das Programmfenster.
- Die Client-Anfragen (`client-pick`, `client-choose`, `client-forget`, `client-show-file`) gelten nur aus dem Client. `start-take` gilt nur aus dem Programmfenster.

## Abnahme (06.12.2026)

Die Abnahme lief im Desktop-Programm mit eigenem Testprofil und drei Testprojekten, davon eines absichtlich fehlend. Fotos liegen in `Claude_Ablage_Code/NOVIKOV-Client-Abnahme-2026-12-06`.

1. **Logofenster** (`0-Logofenster.png`): erst nur das Logofenster, nach etwa 3 s der Client an seiner Stelle.
2. **Client** (`1-Client.png`, `2-Client-Projekt-ausgewaehlt.png`):
   - Milchglas, vier Kacheln (mit „Wiederherstellen“), drei Einträge mit „Heute“, „Gestern“ und Datum.
   - Der fehlende Eintrag ist grau mit „nicht gefunden“.
   - Mit Auswahl wird „Projekt öffnen“ aktiv.
3. **Doppelklick auf „Entwurf Haus Meier“** (`3-Programm-mit-Projekt.png`):
   - Das Programmfenster erscheint mit dem Titel „Entwurf Haus Meier.json – NOVIKOV CAD“ und der Meldung „Projektdatei geladen.“, ohne Rückfrage.
   - Der Client ist geschlossen, der Eintrag steht mit neuer Zeit oben in der Liste.
4. **IFC importieren** (`4-IFC-Import-aus-Client.png`): Das Programm startet mit dem Fenster „IFC importieren“.
5. **„Aus Liste entfernen“** beim fehlenden Eintrag: Die Liste hat danach 2 Zeilen. „Im Ordner zeigen“ ist dort gesperrt.
6. **Client schließen:** Das Programm beendet sich vollständig.

## Grenzen

- **Kein Konto, keine Einstellungen im Client:** Konto und Einstellungen sind nur Platzhalter. Eine Anmeldung braucht einen Server und eine Datenschutz-Entscheidung.
- **Kein Weg zurück:** Aus dem Programm führt noch kein Weg zurück in den Client, etwa über „Projekt schließen“.
- **Keine Vorschaubilder** der Projekte in der Liste.
- **IFC braucht einen Klick:** Der Dateidialog für IFC braucht einen Klick im Programmfenster.
- **Nicht geprüft:** Windows 10 und der Mac.
