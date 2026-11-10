# Dateisicherheit (Phase 1, ab 10.11.2026)

Ziel: Kein Arbeitsstand geht still verloren – nicht durch Schließen, Öffnen einer Datei, einen
zweiten Tab oder vollen Speicher – und ältere Stände lassen sich zurückholen. Grundlage:
Architekturanalyse vom 10.11.2026 (Masterplan §5.1), Nutzerfreigabe „Go mit Empfehlungen“.

| Teil | Inhalt                                                            | Stand            |
| ---- | ----------------------------------------------------------------- | ---------------- |
| S1   | „Nicht gespeichert“ erkennen, Rückfrage beim Schließen            | erledigt (PR722) |
| S2   | Dateiname mit Projektname, Datum und Uhrzeit                      | erledigt (PR722) |
| S5   | Ein schreibender Tab je Projekt                                   | erledigt (PR722) |
| S6   | Dauerhafter Speicher, Meldung bei vollem Speicher, Neuversuch     | erledigt (PR722) |
| S7   | Speichern über austauschbare Schnittstelle (Desktop-Vorbereitung) | erledigt (PR722) |
| S4   | Zeitlich gestaffelte Sicherungsstände                             | erledigt (PR B)  |
| S3   | Öffnen schützt einen vorhandenen Sicherungsstand gleicher ID      | erledigt (PR B)  |

## S1 – „Nicht gespeichert“

- Das Programm merkt sich den Modellstand der zuletzt gespeicherten oder geöffneten Datei
  (`useUnsavedChanges`, Vergleich nach Inhalt über `hasUnsavedChanges` in
  `application/project-files/unsaved-changes.ts`). Undo zurück auf den gespeicherten Stand gilt
  wieder als gespeichert.
- Weicht das Modell ab, steht in der Kopfleiste neben dem Geschoss „● nicht gespeichert“, und
  Schließen oder Neuladen des Tabs löst die Rückfrage des Browsers aus (Text vom Browser).
- Ein geöffneter Wiederherstellungsstand ist keine Datei und gilt als nicht gespeichert.
- Ohne geöffnete Datei ist das Startmodell der Vergleichsstand.

## S2 – Dateiname

`projectFileName` (`application/project-files/save-state.ts`): Projektname aus den
Projektinformationen, Datum, Uhrzeit, z. B. `Rauchstraße 60_2026-11-10_1430.json`; ohne Namen
`Projekt_…`. Zeichen, die Windows oder macOS nicht erlauben, werden zu Leerzeichen; höchstens 80
Zeichen Name. Ein neuer Download ersetzt so nie einen älteren. Die Meldung nach dem Speichern nennt
den Namen.

## S5 – Ein schreibender Tab je Projekt

- Die Autosicherung holt vor dem Schreiben eine Sperre je Projekt-ID
  (`TabLock`, Browser-Adapter `interop/project-file/tab-lock.ts` mit Web Locks). Der Browser gibt
  sie frei, wenn der Tab schließt oder abstürzt.
- Ein zweiter Tab mit demselben Projekt schreibt nicht. Das Statussymbol unten links wird rot,
  sein Tooltip sagt „Dieses Projekt ist in einem anderen Tab geöffnet – hier wird nicht
  gesichert …“. Alle 10 s prüft er, ob der andere Tab geschlossen wurde, und übernimmt dann mit
  dem aktuell gespeicherten Stand (neue Revision, kein Überschreiben).
- Ein manueller Snapshot im zweiten Tab wird abgelehnt, statt den anderen Tab zu überschreiben.
- Ein Revisionskonflikt (z. B. mit einem Tab einer älteren Programmversion ohne Sperre) wird nie
  automatisch wiederholt.

## S6 – Speicher und Fehler

- Beim Start bittet das Programm um dauerhaften Speicher (`navigator.storage.persist`). Sagt der
  Browser nein, steht im Fenster „Wiederherstellung“ ein Hinweis, regelmäßig als Datei zu
  speichern.
- Eine fehlgeschlagene automatische Sicherung wird nach 5 s, 30 s und dann alle 2 Minuten erneut
  versucht (`RECOVERY_RETRY_DELAYS_MS`); vorher blieb sie bis zum Aus- und Einschalten stehen.
  Das rote Symbol bleibt bis zum Erfolg.
- Voller Speicher heißt jetzt „Speicher voll: … (belegt X MB von Y MB)“ statt der englischen
  Browsermeldung.

## S7 – Speichern über eine Schnittstelle

`SavePort` und `saveProjectFile` in `application/project-files/operations.ts`: Der Browser-Adapter
meldet nur „Download angefordert“ (der Browser bestätigt keinen Schreibvorgang); ein späterer
Desktop-Adapter meldet „geschrieben“ mit Pfad. Umgesetzt im Desktop-Programm (PR-D2,
docs/DESKTOP.md): `writeProjectFile` mit `FileWritePort`, Zurückschreiben in die geöffnete Datei,
Zwischendatei mit fsync, alter Stand als `.bak`, dann Austausch; nur „geschrieben“ setzt
„gespeichert“.

## S4 – Gestaffelte Sicherungsstände

- Neben dem aktuellen Stand und seinem Vorgänger behält ein Projekt bis zu zehn ältere Stände
  (`checkpoints` im Wiederherstellungsdatensatz, Regel in `application/project-files/checkpoints.ts`):
  - **Zwischenstand:** der erste gesicherte Stand und danach einer, sobald der neueste ältere Stand
    15 Minuten alt ist.
  - **Vor Öffnen oder Wiederherstellen:** Die erste Sicherung nach dem Öffnen einer Datei, nach dem
    Wiederherstellen und in einer neuen Sitzung behält den Stand, den sie ersetzt.
  - **Vor dem Löschen vieler Elemente:** Fällt die Elementzahl um mindestens 10 und um mindestens
    ein Fünftel, bleibt der Stand davor erhalten.
  - Ein Stand wird nie doppelt aufbewahrt; über zehn fallen die ältesten weg.
- Bilder werden wie bisher nur einmal gespeichert (Prüfsumme); die Wartung „Speicher warten“ zählt
  die Bilder der älteren Stände als benötigt.
- Ein älterer Stand ohne vollständige Bilddaten wird beim nächsten Sichern verworfen statt
  unvollständig weitergeschrieben. Ältere Stände werden beim Wiederherstellen vollständig geprüft,
  nicht bei jedem Sichern.
- Im Fenster „Wiederherstellung“ zeigt „Stand prüfen“ unter dem letzten Stand die Liste „Ältere
  Stände“ mit Uhrzeit und Anlass; jeder lässt sich prüfen und wie der letzte Stand übernehmen.
  Datensätze von vor dem 10.11.2026 haben keine älteren Stände und bleiben lesbar.

## S3 – Öffnen schützt einen vorhandenen Sicherungsstand

- Hat die zu öffnende Datei dieselbe Projekt-ID wie ein lokaler Sicherungsstand, nennt der Dialog
  „Projektdatei laden?“ dessen Zeitpunkt und sagt, dass er erhalten bleibt
  (`ExistingRecoveryNotice`).
- Nach dem Laden bewahrt die erste Sicherung den bisherigen Stand als älteren Stand auf (S4,
  „vor Öffnen oder Wiederherstellen“), statt ihn nach zwei Sicherungen zu verlieren.

## Grenzen

- Speichern bleibt im Browser ein Download (keine Bestätigung des Datenträgers).
- Den Rückfragedialog beim Schließen zeichnet der Browser; im Test ist nur die Anfrage prüfbar.
- Echter voller Speicher ist nur simuliert (Unit-Test); im Browser nicht erzwungen.
- Ältere Programmversionen in einem anderen Tab kennen die Sperre nicht; dort schützt weiter der
  Revisionsvergleich.
- Ältere Programmversionen kennen die älteren Stände nicht: Speichert ein solcher Tab, entfallen sie.
- Die Aufbewahrung der Bilder älterer Stände in der Wartung ist im Browser nur ohne Bilder geprüft
  (Beispielprojekt); die Speicherlogik dafür hat keinen Unit-Test, weil die Tests kein IndexedDB haben.

## Nachweis PR A

- **Tests:** 1811 (6 neu in `save-state.test.ts`: Dateiname und Sonderzeichen, Änderungserkennung,
  deutsche Fehlermeldungen, Neuversuch 5 s/30 s/2 min bis zum Erfolg, kein Neuversuch bei
  Konflikt, zweiter Tab wartet und übernimmt nach Freigabe, Sperre beim Ausschalten und Schließen
  frei). Angepasst: Dateiname in `operations.test.ts`, Meldung „Speicher voll“ in
  `autosave.test.ts`.
- **Browser (Dev-Server):**
  - Nach dem Start kein Hinweis, keine Rückfrage. Wandhöhe auf 2,9 m: „nicht gespeichert“ in der
    Kopfleiste, `beforeunload` wird abgefangen.
  - Datei → Projektdatei speichern (Download im Test abgefangen): Name
    `Projekt_2026-11-10_1308.json`, Meldung nennt ihn, Hinweis und Rückfrage verschwinden.
  - Zweiter Tab mit demselben Projekt: Wandhöhe geändert, keine Sicherung, Symbol rot mit
    Tab-Hinweis im Tooltip. Ersten Tab geschlossen: nach weniger als 14 s „Lokaler Snapshot
    aktuell“ mit neuer Uhrzeit (13:10:24).
  - Browser verweigert dauerhaften Speicher auf localhost: Hinweis im Fenster „Wiederherstellung“.
  - Keine Konsolenfehler.

## Nachweis PR B

- **Tests:** 1814 (3 neu in `checkpoints.test.ts`: Regel für Zwischenstand, Ersetzen, Massenlöschen,
  Höchstzahl und keine Doppelten; Schreiber über zwei Leases mit Liste und vollständiger
  Wiederherstellung des ältesten Stands).
- **Browser (Dev-Server, echter Browserspeicher):**
  - Datei mit derselben Projekt-ID geöffnet: Hinweis „Für dieses Projekt gibt es einen lokalen
    Sicherungsstand vom 10.11.2026, 13:10:24 …“. Nach dem Laden gilt das Modell als gespeichert.
  - Im Datensatz danach die älteren Stände 13:10:24 und 13:24:13, beide „vor Öffnen oder
    Wiederherstellen“.
  - Fenster „Wiederherstellung“: „Ältere Stände“ mit beiden Einträgen; der Stand von 13:10:24 öffnet
    sich vollständig (Kopf „Älterer Stand · …“).
  - Übernommen: Das Modell gilt als „nicht gespeichert“, der ersetzte Stand kommt als dritter
    älterer Stand hinzu.
  - „Speicher warten“ läuft mit den neuen Datensätzen erfolgreich durch.
  - Nach dem Neuladen keine Konsolenfehler.
