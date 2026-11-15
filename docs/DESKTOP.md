# Desktop-Programm (Electron, Windows und macOS)

Stand: PR-D3 Installer (PR-D1 Grundgerüst: PR727, PR-D2 Echte Dateien: PR728). Entscheidung des Nutzers vom 10.11.2026: Novikov wird ein
Desktop-Programm für **Windows und macOS**. Rahmenwerk: **Electron**, weil es auf beiden Systemen
denselben Chromium-Kern mitbringt, in dem alle bisherigen Prüfungen liefen (Tauri nutzt auf dem
Mac den Safari-Kern).

## Aufbau

| Teil                     | Ort                                                                                                                        | Aufgabe                                                                                                                       |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| App                      | `src/` (unverändert)                                                                                                       | Wird für den Desktop als eigenständige Seite gebaut (TanStack Start SPA-Modus, `NOVIKOV_DESKTOP=1`).                          |
| Hülle                    | `desktop/main.ts`                                                                                                          | Ein Fenster, eigene Adresse `novikov://app/`, Sicherheitsregeln, Fensterlage, Schließen-Schutz.                               |
| Brücke                   | `desktop/preload.ts`                                                                                                       | Einzige Verbindung App ↔ Programm (`window.novikovDesktop`): Angaben, Datei-Anfragen, Fenstertitel, Speichern beim Schließen. |
| Projektdateien           | `desktop/files.ts`, `desktop/file-service.ts`                                                                              | Sicheres Schreiben mit `.bak`, Lesen, Liste „Zuletzt geöffnet“; Dialoge und Freigabe der Pfade.                               |
| App-Seite                | `src/interop/desktop/bridge.ts`, `src/interop/project-file/desktop-file.ts`, `src/components/cad/useDesktopProjectFile.ts` | Typen der Brücke, Schreib-Port, Hook für Arbeitsbereich und Datei-Menü.                                                       |
| Auslieferung der Dateien | `desktop/protocol.ts`                                                                                                      | Ordnet Adressen Dateien im Programmordner zu, Inhaltstypen, Sicherheitsrichtlinie (CSP).                                      |
| Fensterlage              | `desktop/window-state.ts`                                                                                                  | Größe und Position zwischen Starts; Fenster auf einem fehlenden Bildschirm kommt mittig zurück.                               |
| Bauen und Starten        | `scripts/desktop.mjs`                                                                                                      | `build`, `start`, `dev`.                                                                                                      |

Die Hülle ist TypeScript und wird mit `desktop/tsconfig.json` nach `desktop-dist/` übersetzt
(CommonJS, weil das Brücken-Skript in der Sandbox kein ESM laden kann). Die gebaute App liegt in
`desktop-dist/renderer/`. `desktop-dist/` ist nicht im Git.

## Befehle

- `npm run desktop` – App für den Desktop bauen und Programm öffnen.
- `npm run desktop:build` – nur bauen.
- `npm run desktop:dev` – nur die Hülle übersetzen und das Programm auf dem laufenden
  Dev-Server öffnen (`NOVIKOV_DEV_URL`, Standard `http://localhost:8080`). F12 öffnet die
  Entwicklerwerkzeuge, nur in nicht verpackten Fassungen.
- `npm run desktop:dist` – bauen und den Installer für dieses System nach `release/`
  (`-- --win` oder `-- --mac` wählt ausdrücklich). macOS-Installer entstehen nur auf einem Mac
  (GitHub, siehe unten).
- `npm run desktop:smoke -- "<Programm>"` – Starttest des gepackten Programms.

## Installer (PR-D3)

| System  | Datei                                                           | Hinweis                                                                       |
| ------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Windows | `NOVIKOV-CAD-Setup-0.1.0.exe` (x64)                             | Installation pro Benutzer, Ordner wählbar, Startmenü und Desktop-Verknüpfung. |
| macOS   | `NOVIKOV-CAD-0.1.0-arm64.dmg` (Apple-Chip), `…-x64.dmg` (Intel) | Programm in „Programme“ ziehen.                                               |

- Gebaut mit electron-builder (`electron-builder.yml`) aus `desktop-dist/` (`--projectDir`):
  Die Hülle hat keine eigenen Abhängigkeiten; aus dem Projektordner heraus würde electron-builder
  die `node_modules` der App einpacken (198 MB statt 10 MB App-Archiv).
- **Noch nicht signiert/beglaubigt:** Windows warnt beim ersten Start („Windows hat den PC
  geschützt“ → „Weitere Informationen“ → „Trotzdem ausführen“). Der Mac-Bau ist nur ad-hoc
  signiert (Apple-Chips brauchen eine Signatur); erster Start mit Rechtsklick → „Öffnen“.
- **Absicherung (Electron-Fuses):** kein Start als reines Node (`ELECTRON_RUN_AS_NODE`), keine
  `NODE_OPTIONS`- oder Debugger-Argumente, Code nur aus dem App-Archiv, dessen Prüfsumme beim
  Start geprüft wird.
- **GitHub** (`.github/workflows/desktop.yml`): Bei jedem PR und auf main bauen ein Windows- und
  ein Mac-Rechner die Installer, starten das gepackte Programm einmal
  (`scripts/desktop-smoke.mjs`: lädt unter `novikov://app/`, Brücke antwortet, kein Node im
  Fenster, keine Konsolenfehler). Nur Läufe des Hauptzweigs legen die Installer als Artefakt ab,
  für 3 Tage (Seite des Laufs → „Artifacts“). Bis 15.11.2026 tat das jeder Pull-Request für
  14 Tage; damit war der Artefaktspeicher bei GitHub nach vier Tagen voll (87 Pakete, 16 GB) und
  jeder Lauf schlug beim Ablegen fehl.
- Programmsymbol: noch das Electron-Standardsymbol (eigenes Symbol offen).

## Sicherheitsregeln

- Die App hat **keinen Zugriff auf Node oder das Dateisystem** (`contextIsolation`, `sandbox`,
  kein `nodeIntegration`). Was sie braucht, kommt einzeln über die Brücke (Dateien ab PR-D2).
- Ausgeliefert werden nur Dateien aus dem Programmordner; Wege nach außen (`..`, Laufwerke,
  Backslashes, NUL) werden abgewiesen. Adressen ohne Dateiendung erhalten die App-Hülle.
- CSP: Code nur aus dem Programm (`'self'`, WebAssembly erlaubt); Verbindungen nach außen sind
  gesperrt. Ausnahme bis zur Mitlieferung der Schriften: Google Fonts (ohne Netz gelten die
  Systemschriften).
- Navigation bleibt im Programm; Links nach außen öffnen nur als `https:` oder `mailto:` im
  System-Browser. Neue Fenster und `<webview>` sind gesperrt.
- Berechtigungen: nur Zwischenablage (Schreiben) und Vollbild; Mikrofon, Kamera, Ort usw. sind
  abgelehnt.
- Nur ein Programmfenster: ein zweiter Start holt das vorhandene Fenster nach vorne.

## Verhalten gegenüber der Browserfassung

- **Speichern (PR-D2):** „Projektdatei speichern“ (Strg+S / ⌘S) schreibt in die geöffnete
  oder zuletzt gespeicherte Datei, ohne Dialog. Ohne Datei (neues Projekt, Wiederherstellung)
  fragt der System-Dialog. „Speichern unter…“ (Strg+⇧+S / ⇧⌘S) fragt immer. Vorschlag für den
  Namen: `Projektname_Datum_Uhrzeit.json` im zuletzt benutzten Ordner, sonst „Dokumente“.
- **Sicheres Schreiben:** Text in eine Zwischendatei im selben Ordner, auf den Datenträger
  geschrieben (`fsync`), alter Stand als `<Name>.json.bak`, dann Austausch. Ein Abbruch mitten
  im Schreiben lässt die bisherige Datei unverändert; nur ein geschriebener Stand gilt als
  gespeichert („nicht gespeichert“ verschwindet erst dann).
- **Freigabe:** Die App kann nur in Dateien schreiben, die im Programm per Dialog gewählt, geöffnet
  oder gespeichert wurden (oder in „Zuletzt geöffnet“ stehen); jeder andere Pfad wird abgewiesen.
  Anfragen zählen nur aus der eigenen Seite.
- **Öffnen:** „Projektdatei öffnen“ nutzt den System-Dialog; „Zuletzt geöffnet“ (bis 10 Dateien)
  steht im Datei-Menü. Eine verschwundene Datei fällt aus der Liste. Danach dieselbe Prüfung und
  derselbe Ladedialog wie im Browser (128-MiB-Grenze auch im Programm).
- **Fenstertitel:** Dateiname, „•“ bei ungespeicherten Änderungen; macOS zeigt zusätzlich den
  Bearbeitet-Punkt und das Dateisymbol.
- **Schließen mit ungespeicherten Änderungen:** Der Browser-Schutz (`beforeunload`) würde in
  Electron stumm blockieren. Die Hülle fragt „Speichern / Nicht speichern / Abbrechen“.
  „Speichern“ speichert wie Strg+S und schließt erst nach geschriebener Datei; bricht man einen
  nötigen „Speichern unter“-Dialog ab, bleibt das Fenster offen.
- **Andere Dateien** (IFC, DXF, Bilder/PDF öffnen; IFC- und Listen-Ausgabe) nutzen weiter die
  Datei-Felder und Downloads der App; Electron zeigt dafür die System-Dialoge.
- **Im Browser** fordert Strg+S jetzt den Download an (statt „Seite speichern“ des Browsers);
  „Speichern unter…“ und „Zuletzt geöffnet“ gibt es dort nicht.
- **Spracheingabe:** Die Browser-Spracherkennung ist im Programm nicht verfügbar (Mikrofon
  abgelehnt); eine lokale Lösung ist offen (Gespräch zur Spracheingabe).
- Windows zeigt keine zweite Menüleiste; macOS bekommt das übliche Programm-, Bearbeiten- und
  Fenster-Menü (Beenden, Ausblenden, Kopieren/Einfügen in Textfeldern).

## Architektur

`npm run check:architecture` prüft zusätzlich (`desktopIssues`, Test in
`scripts/architecture-graph.test.mjs`):

- `src/` importiert nichts außerhalb von `src/` (also nie die Hülle).
- `desktop/*.ts` importiert nur `electron`, `node:*` und eigene Dateien, nie den App-Code.

## Nachweis PR-D1

- Tests: `desktop/protocol.test.ts` (Dateizuordnung, Abweisungen, Inhaltstypen, Navigation),
  `desktop/window-state.test.ts` (Fensterlage).
- Programm unter Windows 11 gestartet (Electron 44.9.3, Chromium 152) und über die eingebaute
  Prüfschnittstelle gesteuert:
  - App lädt unter `novikov://app/`, Brücke vorhanden, kein Node im Fenster.
  - Abgewiesen: `..%2F..%2Fpackage.json`, `assets/../../main.js`; unbekannter Pfad ergibt die
    App-Hülle; Abruf nach außen von der CSP blockiert.
  - 3D-Ansicht mit WebGL und den Erweiterungen für die Konturen (`OES_standard_derivatives`,
    `WEBGL_depth_texture`).
  - IFC-Import (Hintergrundprozess und web-ifc-WebAssembly) mit dem Schulmodell, Übernehmen.
  - PDF als Unterlage (pdf.js), 15 Seiten erkannt.
  - Keine Konsolenfehler außer den absichtlichen Prüfabrufen.
  - Fensterlage gemerkt und beim Neustart wiederhergestellt; Lage außerhalb der Bildschirme
    fällt auf das mittige Standardfenster zurück.
  - Schließen nach IFC-Übernahme („nicht gespeichert“) zeigt den Schutzdialog; das Fenster
    bleibt offen.
- Nicht geprüft: macOS (folgt mit dem Mac-Bau auf GitHub in PR-D3), Klick auf die Knöpfe des
  System-Dialogs (Programm danach beendet), Speichern über den System-Dialog.

## Nachweis PR-D2

- Tests: `desktop/files.test.ts` (neue Datei, `.bak` mit altem Stand, keine Reste, Fehler lässt
  die alte Datei unverändert, gleiche Größengrenze wie die App, Liste, Meldungen, Kanalnamen der
  Brücke), `src/interop/project-file/desktop-file.test.ts` (Speichern, Speichern unter,
  Abbruch, Fehlertext).
- Programm unter Windows 11, echte System-Dialoge per Tastatur bedient:
  - Neues Projekt, IFC übernommen, Strg+S → „Speichern unter“-Dialog → `Abnahme.json`
    geschrieben, Meldung „Gespeichert“, Titel „Abnahme.json – NOVIKOV CAD“, kein `.bak`.
  - Rückgängig → Titel mit „•“ → Strg+S ohne Dialog, `.bak` enthält genau den vorigen Stand,
    keine Zwischendateien übrig.
  - Datei-Menü zeigt „Speichern unter…“ und „Zuletzt geöffnet › Abnahme.json“.
  - Wiederholen, Fenster schließen → Frage → „Speichern“ → Datei geschrieben, Fenster zu.
  - Neustart, „Projektdatei öffnen“ → Dialog im zuletzt benutzten Ordner → Ladedialog
    (81 Wände) → geladen, nicht „nicht gespeichert“, Titel mit Dateiname; Strg+S schreibt ohne
    Dialog in dieselbe Datei.
- Browserfassung: Strg+S fordert den Download an, Datei-Menü ohne Desktop-Einträge, keine
  Konsolenfehler.
- Nicht geprüft: macOS (PR-D3); „Nicht speichern“ und „Abbrechen“ im Schließen-Dialog per Klick
  (Logik einfach, D1 prüfte das Offenbleiben); voller Datenträger und fehlende Rechte nur im Test.

## Nachweis PR-D3

- Lokal (Windows 11): Installer gebaut (117 MB, App-Archiv 10 MB); Starttest am entpackten
  Programm bestanden; `ELECTRON_RUN_AS_NODE=1` führt keinen Node-Code aus; Installer still in
  einen Testordner installiert, Starttest am installierten Programm bestanden, still deinstalliert
  (Ordner und Verknüpfung entfernt).
- GitHub (PR729): Windows-Installer 116 MB und beide Mac-DMGs gebaut; Starttest auf Windows und
  auf dem Mac (Apple-Chip, darwin, Electron 44.9.3, WebGL vorhanden, keine Fehler) bestanden.
  Bei PR-Läufen überspringt electron-builder die Signatur; das arm64-Programm startete trotzdem.
  Auf main signiert es ad-hoc.
- Nicht geprüft: Start der Intel-Mac-Fassung (wird nur gebaut), Installation aus dem DMG per Hand,
  Gatekeeper-Ablauf auf einem fremden Mac.

## Offen

Abgelegt in `AUFGABENLISTE.md` (L57–L63, L55):

- **L57** Mac-DMG auf einem echten Mac installieren und starten (Apple-Chip und Intel).
- **L58** Mac: Warnung zur Ad-hoc-Signatur mit strenger Laufzeit (hardenedRuntime) – Entitlement
  `com.apple.security.cs.disable-library-validation` ergänzen oder bis zur Beglaubigung
  abschalten, falls L57 hakt.
- **L59** Signieren und Beglaubigen (Apple-Entwicklerkonto 99 $/Jahr, Windows-Zertifikat).
- **L60** Eigenes Programmsymbol (Windows `.ico`, macOS `.icns`).
- **L61** Schriften mitliefern, danach Google Fonts aus der CSP entfernen.
- **L62** Schließen-Dialog „Nicht speichern“/„Abbrechen“ per Klick; voller Datenträger und
  fehlende Rechte am echten Rechner.
- **L63** Automatische Updates, Öffnen per Doppelklick (Dateizuordnung).
- **L55** Lokale Spracheingabe (die Browser-Erkennung geht im Programm nicht).
