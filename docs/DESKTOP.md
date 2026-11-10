# Desktop-Programm (Electron, Windows und macOS)

Stand: PR-D1 Grundgerüst. Entscheidung des Nutzers vom 10.11.2026: Novikov wird ein
Desktop-Programm für **Windows und macOS**. Rahmenwerk: **Electron**, weil es auf beiden Systemen
denselben Chromium-Kern mitbringt, in dem alle bisherigen Prüfungen liefen (Tauri nutzt auf dem
Mac den Safari-Kern).

## Aufbau

| Teil                     | Ort                       | Aufgabe                                                                                                  |
| ------------------------ | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| App                      | `src/` (unverändert)      | Wird für den Desktop als eigenständige Seite gebaut (TanStack Start SPA-Modus, `NOVIKOV_DESKTOP=1`).     |
| Hülle                    | `desktop/main.ts`         | Ein Fenster, eigene Adresse `novikov://app/`, Sicherheitsregeln, Fensterlage, Schließen-Schutz.          |
| Brücke                   | `desktop/preload.ts`      | Einzige Verbindung App ↔ Programm; heute nur Lese-Angaben (`window.novikovDesktop.platform`, Versionen). |
| Auslieferung der Dateien | `desktop/protocol.ts`     | Ordnet Adressen Dateien im Programmordner zu, Inhaltstypen, Sicherheitsrichtlinie (CSP).                 |
| Fensterlage              | `desktop/window-state.ts` | Größe und Position zwischen Starts; Fenster auf einem fehlenden Bildschirm kommt mittig zurück.          |
| Bauen und Starten        | `scripts/desktop.mjs`     | `build`, `start`, `dev`.                                                                                 |

Die Hülle ist TypeScript und wird mit `desktop/tsconfig.json` nach `desktop-dist/` übersetzt
(CommonJS, weil das Brücken-Skript in der Sandbox kein ESM laden kann). Die gebaute App liegt in
`desktop-dist/renderer/`. `desktop-dist/` ist nicht im Git.

## Befehle

- `npm run desktop` – App für den Desktop bauen und Programm öffnen.
- `npm run desktop:build` – nur bauen.
- `npm run desktop:dev` – nur die Hülle übersetzen und das Programm auf dem laufenden
  Dev-Server öffnen (`NOVIKOV_DEV_URL`, Standard `http://localhost:8080`). F12 öffnet die
  Entwicklerwerkzeuge, nur in nicht verpackten Fassungen.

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

- **Schließen mit ungespeicherten Änderungen:** Der bisherige Browser-Schutz (`beforeunload`)
  würde in Electron das Schließen stumm verhindern. Die Hülle fragt stattdessen „Verwerfen und
  schließen / Abbrechen“. Speichern im Dialog folgt mit PR-D2.
- **Speichern** ist bis PR-D2 noch der Download-Weg; Electron zeigt dafür den Speichern-Dialog
  des Systems.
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

## Offen

- PR-D2: echte Dateien (Speichern, Speichern unter, sicheres Schreiben mit `.bak`, Öffnen und
  Ausgabe über System-Dialoge, zuletzt geöffnet, Speichern im Schließen-Dialog).
- PR-D3: Installer (`.exe`, `.dmg` für Apple-Chip und Intel) mit electron-builder, Bau und
  Starttest auf Windows- und Mac-Rechnern bei GitHub.
- Später: Signieren und Beglaubigen (Apple-Entwicklerkonto 99 $/Jahr, Windows-Zertifikat),
  automatische Updates, Öffnen per Doppelklick, Schriften mitliefern, lokale Spracheingabe.
