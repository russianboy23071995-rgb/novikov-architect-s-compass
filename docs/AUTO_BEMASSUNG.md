# Automatische Bemaßung (PR-M1, 11.11.2026)

Nutzervorgabe 11.11.2026: „Bemaße mein ganzes Gebäude einmal neu, weil der Kunde eine Anpassung
am Fenster gemacht hat“ – das soll in Sekundenbruchteilen gehen. Die Regel stammt vom 31.10.2026
(docs/MASSKETTE.md): 1. Kette Vorsprünge, 2. Rohbauöffnungen, 3. Wandstärken und Räume, 4. Gesamtmaß.

Grundsatz: Die Bemaßung **rechnet das Programm**, nicht eine KI. Sie ist ein Befehl des Katalogs
(docs/BEFEHLSSCHICHT.md) und damit per Text, Sprache, später per Knopf und über MCP von einer KI
aufrufbar. Gleiches Modell, gleiche Ketten.

## Stand

| PR    | Inhalt                                                             | Stand |
| ----- | ------------------------------------------------------------------ | ----- |
| PR-M1 | Rechenkern, Befehl `dimension.auto`, „Neu bemaßen“, Dateiformat 71 | PR734 |
| PR-M2 | Knopf beim Maßkettenwerkzeug, Vorschau im Plan, Bemaßungsvorlage   | PR736 |
| PR-M3 | Abnahme am großen Gebäude, Feinschliff                             | PR737 |

Dazu die **Kubatur** (Nutzerentscheidungen 11./12.11.2026):

| PR    | Inhalt                                                                                                          | Stand     |
| ----- | --------------------------------------------------------------------------------------------------------------- | --------- |
| PR-K1 | Wandflächen an Luft erkennen, Ketten in Rücksprüngen und Höfen, orange Anzeige                                  | PR738     |
| PR-K2 | Wände in der Vorschau an- und abwählen, mit dezenter Animation (ohne Speichern)                                 | PR739     |
| PR-D1 | Automatische Maßkette anklicken öffnet die Vorschau wieder; Wandauswahl im Projekt gespeichert (Dateiformat 73) | PR741     |
| PR-D2 | Hinweis „Bemaßung nicht mehr aktuell“ mit Anzeigen und Aktualisieren; veraltete Ketten blass                    | PR742     |
| PR-D3 | Vorschau schaltet auf das Maßkettenwerkzeug, damit Wände immer an- und abwählbar sind                           | dieser PR |

## Kubatur: jede Wandfläche an Luft wird bemaßt (PR-K1)

**Regel:** Jede Wandfläche, die an Luft grenzt, wird bemaßt. Luft ist das Freie rund ums
Gebäude oder ein erkannter Innenhof.

- **Außenkontur:** Die Fläche ist von ihrer Seite aus die äußerste. Ketten außen, wie bisher.
- **Rücksprung:** Die Fläche grenzt ans Freie, wird aber von einem anderen Gebäudeteil
  verdeckt (Seitenwände zwischen zwei Flügeln). Rein geometrisch erkannt, ohne Deklaration.
- **Innenhof:** ein umschlossener Bereich, dessen Wände **alle als Außenwand geführt** sind und
  von denen **keine ans Freie grenzt**. So bleibt der einzige Raum eines Ein-Raum-Hauses ein
  Raum. Das Fassadenelement zählt später wie eine Außenwand.
  - Die Hof-Erkennung braucht die Deklaration: Im Geschoss müssen Außenwände **und** andere
    Wände (Innenwand) vorkommen. Liegen alle Wände auf einer Ebene, wird kein Hof erkannt.
  - Ein Raum-Element im Bereich ändert nichts (eine Terrasse im Hof bleibt ein Hof).
  - Bereiche unter 1 m² sind Spalte zwischen Wänden, nie Höfe.

**Ketten vor verdeckten Wänden** (Rücksprung und Hof):

- direkt vor der Wand, zur Luft hin: Öffnungen mit Pfeilern, Wandstärken und Räume der dahinter
  anstoßenden Wände, Länge der Wandfläche. Es gilt die Vorlage (Ketten, Reihenfolge,
  Darstellung).
- **Abstand:** enger als außen. Die erste Kette liegt einen Kettenabstand (Vorgabe 8 mm Papier)
  vor der Wand, jede weitere einen weiter.
- **Platz:** Die Ketten nutzen höchstens die halbe lichte Breite bis zum nächsten Gebäudeteil,
  damit sich die Ketten gegenüberliegender Wände nicht treffen. Was samt Maßzahl nicht passt,
  entfällt von außen her; die Vorschau nennt es („2 Ketten in Rücksprüngen oder Höfen
  ausgelassen, dort ist zu wenig Platz“).
- Eine Wandfläche unter 50 cm ist ein Wandende und bekommt keine Kette.

**Orange Anzeige:** Solange die Vorschau offen ist, sind alle Wandflächen an Luft orange
nachgezogen – Außenkontur, Rücksprünge, Höfe. Das ist die Annahme des Programms über die
Kubatur. Nach „Übernehmen“ oder Abbrechen ist sie weg.

**Hinweise** stehen in der Vorschau, mit dem Knopf „Wände zeigen“ (wählt die Wände aus, die
Ebene lässt sich dann direkt umstellen):

- „n Wände am Umriss sind als Innenwand geführt.“
- „n Außenwände grenzen weder ans Freie noch an einen Hof.“
- Ohne nutzbare Deklaration: „n umschlossene Bereiche ohne Wand am Umriss. Ist einer ein
  Innenhof, hilft die Deklaration: Hofwände als Außenwand, übrige als Innenwand.“

**Umsetzung:**

- `src/application/dimensions/air-faces.ts` – `airFaces`: Der Grundriss wird an allen
  Wandflächen in Zellen geschnitten, die Zellen ohne Wand werden von außen geflutet. Was die
  Flut erreicht, ist das Freie; der Rest sind umschlossene Bereiche. Spalte unter 5 cm zwischen
  zwei Wänden lassen die Flut nicht durch (Wände, die sich nicht ganz treffen). Obergrenze
  4 Millionen Zellen; darüber gibt es nur die Außenkontur und einen Hinweis.
- `auto.ts` – `hiddenFacades` fasst verdeckte Flächen einer Ebene zusammen;
  `autoStoreyDimensions` gibt zusätzlich `faces` (Kubatur), `crowded` und `air` zurück.
- Befehlsschicht: Ein Befehl kann `hints` (Text mit Elementen) und `marks` (Linien im Plan)
  mitgeben; `AiCommandBar.tsx` zeigt die Hinweise, `BimPlan.tsx` die Linien.
- Kein neues Dateiformat.

**Prüfung:**

- `auto.test.ts` (jetzt 18 Tests): U-Haus mit Ketten vor beiden Rücksprung-Wänden; schmaler
  Rücksprung mit ausgelassenen Ketten bei 1:100 und passender erster Kette bei 1:50; Hof mit
  und ohne Deklaration; Ein-Raum-Haus bleibt Raum; Hinweise mit ihren Wänden.
- `benchmarks/auto-dimension.test.ts`: Die Test-Schule bekommt 25 statt 13 Ketten je Geschoss,
  **alle 75 Fenster sind bemaßt**; jede Kette summiert sich auf die Länge ihrer Fassade.
- Rechenzeit Schule: rund 31 ms (vorher 25). Bereichserkennung allein im ungünstigsten Fall
  (ungeordnete Wände ohne gemeinsame Fluchten): 200 Wände 17 ms, 500 Wände 60 ms, 900 Wände
  120 ms; darüber greift die Obergrenze.
- Insgesamt 1867 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (12.11.2026):** U-Haus 16 × 10 m mit 8 m breitem Rücksprung und je
  einem Fenster in beiden Rücksprung-Wänden gezeichnet. Knopf „Geschoss“: Vorschau „15
  Maßketten“, Kubatur orange rund um das Gebäude samt Rücksprung, außen die üblichen Ketten, im
  Rücksprung je drei Ketten vor beiden Seitenwänden. Nach „Übernehmen“ ist die orange Anzeige
  weg; ein Rückgängig entfernt alle Ketten. Keine Konsolenfehler.

**Nicht geprüft / Grenzen der Kubatur:**

- Der Innenhof ist nur in Tests geprüft, nicht im Programm gezeichnet.
- **Offene Gebäude:** Hat der Umriss eine Lücke von 5 cm oder mehr (fehlende Wand, Durchgang
  ohne Tür), erreicht die Flut das Innere. Dann gelten Innenflächen als Rücksprung und bekommen
  Ketten, soweit Platz ist. Die orange Anzeige zeigt das sofort; die Wände lassen sich abwählen (PR-K2).
- Ein Hof, dessen Wand zugleich Außenwand des Gebäudes ist, gilt als Raum.
- Ein falsch als Außenwand geführter innerer Kern (z. B. Treppenhaus) gilt als Hof.
- Nur waagerechte und senkrechte Wände, wie bisher.

## Kubatur korrigieren: Wände an- und abwählen (PR-K2)

Solange die Vorschau der automatischen Bemaßung offen ist und das **Maßkettenwerkzeug** aktiv
ist, wählt ein Klick auf eine Wand sie an oder ab. Die Ketten rechnen sofort neu.

- **Abwählen** (Klick auf eine orange Wand): Die Wand zählt nicht mehr zur Gebäudehülle. Sie
  liefert keine Öffnungsmaße und keine eigenen Ketten. Der Umriss und das Gesamtmaß bleiben.
- **Anwählen** (Klick auf eine Wand, die nicht orange ist): Die Wandfläche auf der **Seite des
  Klicks** wird bemaßt, mit Ketten direkt davor – zwischen den Wänden, die an sie stoßen.
  Maßgeblich ist die Lage des Zeigers, nicht der gefangene Punkt.
- Ein zweiter Klick auf dieselbe Wand nimmt die Korrektur zurück.
- Klicks neben eine Wand tun nichts; solange die Vorschau offen ist, beginnt kein Klick eine
  Handkette.
- Die Vorschau nennt die Korrektur: „1 Wand abgewählt, 1 Wandfläche angewählt. Die Auswahl
  wird im Projekt gespeichert.“
- **Gespeichert seit PR-D1** (Nutzerauftrag 13.11.2026, vorher nicht gespeichert): siehe
  nächster Abschnitt.
- **Animation:** Nur was sich durch den Klick ändert, blendet in 0,22 s ein – geänderte Ketten
  und neu orange Wandflächen. Unverändertes bleibt ruhig stehen. Bei „Bewegung reduzieren“
  im System entfällt die Animation.

**Umsetzung:**

- `auto.ts`: `WallSelection` (`excluded`, `included` mit Seite) als Option von
  `autoStoreyDimensions` und `previewAutoDimensions`; `autoWallAt` findet Wand und Seite
  unter einem Punkt. Eine angewählte Fläche reicht so weit, wie sie an einen Raum grenzt
  (`airFaces().inside`).
- Befehl `dimension.auto`: Parameter `exclude`, `includeBottom`, `includeTop`,
  `includeLeft`, `includeRight` (Wandlisten). Damit kann später auch eine KI über MCP die
  Hülle korrigieren. Unbekannte Wände: `ZIEL_FEHLT`.
- `CadWorkspace.tsx`: `toggleKubaturWall` schickt den Befehl mit geänderter Auswahl erneut an
  die Befehlsleiste. `BimPlan.tsx` gibt dafür den ungefangenen Zeigerpunkt mit (`onPoint`,
  drittes Argument) und vergibt die Schlüssel der Vorschau nach Inhalt, sodass nur Geändertes
  neu entsteht. `src/styles.css`: `.kubatur-enter`.

**Prüfung:**

- `auto.test.ts` (jetzt 21 Tests): abgewählte Rücksprung- und Umrisswand; angewählte
  Trennwand mit Öffnung, Seite des Klicks, falsche Seite; Befehl mit Parametern, nichts wird
  gespeichert, unbekannte Wand.
- Insgesamt 1870 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (12.11.2026):** U-Haus mit Trennwand, Vorschau über den Knopf
  „Geschoss“ (13 Ketten).
  - Klick auf die rechte Rücksprung-Wand: nicht mehr orange, ihre zwei Ketten weg (11),
    Meldung „1 Wand abgewählt“. Zweiter Klick: wieder da.
  - Klick links neben die Achse der Trennwand: Kette links der Wand, im linken Raum.
  - „Übernehmen“ schreibt die 14 Ketten, die orange Anzeige ist weg; ein Rückgängig entfernt
    alle. Keine Konsolenfehler.
- **Nicht geprüft:** Die Animation ist über Klasse und Stilregel eingebaut, im Browser aber
  nicht als Bewegung beobachtet (Standbilder). Mehrere Geschosse auf einmal: Die Auswahl wirkt
  nur im Arbeitsgeschoss.

## Maßkette anklicken, Gebäudehülle wieder bearbeiten (PR-D1)

**Anlass (Nutzerauftrag 13.11.2026):** „Ich will auf die Bemaßung klicken und dabei sollen die
Außenwände aktiviert werden, bzw. orange aufpoppen, so dass ich dies immer wieder bearbeiten
kann.“

**Bedienung:**

- **Maßkettenwerkzeug** wählen und auf eine **automatische Maßkette** klicken (auf die Maßlinie,
  30 cm Toleranz). Die Vorschau für dieses Geschoss öffnet sich wieder: orange Gebäudehülle,
  neue Ketten blau.
- Die Vorschau startet mit der **gespeicherten Wandauswahl** – genau den Wänden, die zuletzt
  an- oder abgewählt und übernommen wurden. Weiter korrigieren wie in PR-K2, dann
  „Übernehmen“.
- **„Auswahl zurücksetzen“** (Knopf in der Vorschau, nur wenn eine Auswahl gilt): zurück zur
  Gebäudehülle, die das Programm annimmt.
- Die Knöpfe „Geschoss“ und „Gebäude“ nutzen die gespeicherte Auswahl ebenfalls.
- Im **Auswahlwerkzeug** bleibt ein Klick auf eine Maßkette ein normales Auswählen. Von Hand
  gezeichnete oder bearbeitete Ketten öffnen keine Vorschau.

**Was gespeichert wird:**

- Je Geschoss `dimensionWalls`: `excluded` (abgewählte Wände) und `included` (angewählte
  Wandflächen mit Seite). Ohne Korrektur fehlt das Feld.
- Gespeichert wird beim **Übernehmen**, zusammen mit den Ketten: ein Schritt, ein Rückgängig
  nimmt beides zurück. Die Vorschau allein speichert nichts.
- **Dateiformat 73.** Dateien im Format 72 laden unverändert ohne Auswahl; eine 72er-Datei mit
  Auswahl wird abgelehnt.
- Eine gelöschte Wand fällt still aus der Auswahl: Beim Rechnen zählen nur Wände, die es im
  Geschoss gibt; beim nächsten Übernehmen wird die Auswahl bereinigt gespeichert.

**Befehl `dimension.auto`:**

- Ohne Wandlisten gilt die gespeicherte Auswahl jedes Geschosses.
- Mit Wandlisten (`exclude`, `includeBottom` …) ersetzen diese die gespeicherte Auswahl der
  bemaßten Geschosse.
- Neuer Parameter `hull: "reset"` verwirft die gespeicherte Auswahl. Anderer Wert:
  `WERT_UNGUELTIG`.

**Umsetzung:**

- `dimension/model.ts`: `dimensionWallsSchema`. `schema.ts`: `projectV72Schema`, Geschoss mit
  `dimensionWalls`. `load.ts`: Schritt für Format 72.
- `auto.ts`: `storeyWallSelection` (gespeichert oder mitgegeben, ohne fehlende Wände),
  `autoDimensionAt` (automatische Kette unter einem Punkt), `KUBATUR_STORED_NOTE`;
  `previewAutoDimensions` schreibt die Auswahl ins Geschoss.
- `CadWorkspace.tsx`: Klick auf eine automatische Kette startet den Befehl für das Geschoss;
  `toggleKubaturWall` geht von der gespeicherten Auswahl aus. `AiCommandBar.tsx`: Knopf
  „Auswahl zurücksetzen“ (`onResetHull`).

**Prüfung:**

- `auto.test.ts` (jetzt 24 Tests): Auswahl je Geschoss gespeichert, anderes Geschoss
  unberührt, ein Rückgängig, Datei 73 und 72, erneutes Bemaßen mit gespeicherter Auswahl,
  Zurücksetzen, gelöschte Wand, Treffer auf automatische Kette und nicht auf Handkette, Befehl
  mit `hull`.
- Insgesamt 1883 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (13.11.2026):** Haus aus vier Wänden plus Einzelwand. „Geschoss“,
  Einzelwand abgewählt (12 Ketten, „1 Wand abgewählt. Die Auswahl wird im Projekt
  gespeichert.“), übernommen. Klick auf eine Maßkette: Vorschau öffnet sich wieder, Einzelwand
  weiterhin nicht orange, „ersetzt 12 automatische“. „Auswahl zurücksetzen“: Einzelwand wieder
  orange, 13 Ketten, Knopf weg. Keine Konsolenfehler.

**Grenzen:**

- Der Klick trifft die **Maßlinie**, nicht die Maßzahl oder die Hilfslinien.
- Näher als 30 cm an einer automatischen Maßlinie beginnt das Maßkettenwerkzeug keine
  Handkette; der Klick öffnet die Vorschau.
- Die Ketten folgen Änderungen am Modell nicht von selbst; das Programm meldet, wenn sie nicht
  mehr passen (PR-D2, nächster Abschnitt).
- Beim Kopieren eines Geschosses wandert die Auswahl nicht sinnvoll mit: Die Kopie hat neue
  Wandnummern, die alte Auswahl greift dort nicht.
- Im Browser nicht geprüft: Speichern und Laden der Datei (durch Tests gedeckt), mehrere
  Geschosse.

## Hinweis „Bemaßung nicht mehr aktuell“ (PR-D2)

**Entscheidung (Nutzer, 13.11.2026):** Die automatischen Maßketten wandern **nicht** von selbst
mit dem Modell mit. Das Programm erkennt aber, dass sie nicht mehr aktuell sind, und zeigt das
sichtbar an – ähnlich wie das Layoutbuch bei geänderten Plänen. Aktualisiert wird, wenn der
Nutzer es will. (Die erste Fassung der Karte – Ketten rechnen bei jeder Änderung neu – ist
verworfen.)

**Bedienung:**

- Passt mindestens eine automatische Maßkette des Arbeitsgeschosses nicht mehr zum Modell,
  erscheint oben im Plan der Hinweis **„Bemaßung nicht mehr aktuell · <Geschoss>“**.
- **Anzeigen** öffnet die bekannte Vorschau: orange Gebäudehülle, neue Ketten blau, die alten
  ausgeblendet. Dort lassen sich Wände an- und abwählen; „Übernehmen“ schreibt die Ketten.
- **Aktualisieren** bemaßt das Geschoss sofort neu, ohne Vorschau. Ein Rückgängig-Schritt.
- Die **veralteten Ketten** sind im Plan blass gezeichnet (35 % Deckkraft), solange sie nicht
  stimmen. Ketten, die noch passen, bleiben kräftig.
- Der Hinweis lässt sich nicht wegklicken. Er verschwindet, sobald die Ketten wieder passen:
  nach dem Aktualisieren oder wenn die Änderung zurückgenommen wird.
- Solange die Vorschau der automatischen Bemaßung offen ist, ist der Hinweis ausgeblendet.

**Wie erkannt wird:**

- `staleAutoDimensions(project, storeyId)` rechnet aus, welche Ketten die Regel **jetzt** ergäbe
  – mit Bemaßungsvorlage, Arbeitsmaßstab und gespeicherter Wandauswahl – und vergleicht sie mit
  den vorhandenen automatischen Ketten. Am Modell ändert das nichts.
- Ergebnis: `ids` (vorhandene Ketten, die nicht mehr stimmen) und `missing` (Ketten, die es
  jetzt gäbe, aber nicht gibt – etwa nach einem neuen Fenster). Beides löst den Hinweis aus.
- **Kein Fehlalarm:** Eine Änderung, die kein Maß berührt (Wandhöhe, Material), ergibt
  dieselben Ketten und damit keinen Hinweis.
- Geprüft wird das Arbeitsgeschoss nach jeder abgeschlossenen Änderung, nicht während des
  Ziehens. Gemessen am Testgebäude (Schule, 26 Wände, 25 Ketten im Geschoss): rund 6 ms.
- Kein neues Dateiformat: Der Zustand „veraltet“ wird nicht gespeichert, sondern beim Öffnen
  neu erkannt.

**Was nicht als veraltet zählt:**

- Geschosse ohne automatische Ketten – sie bekommen keinen Hinweis.
- Handketten und von Hand bearbeitete Ketten.
- Geschosse, die sich gerade nicht bemaßen lassen (z. B. nur schräge Wände): kein Hinweis; ein
  neues Bemaßen nennt den Grund.

**Umsetzung:**

- `auto.ts`: `staleAutoDimensions`, `chainSignature` (Kette ohne Nummer und Ebene, Schlüssel in
  fester Reihenfolge, damit eine geladene Datei gleich vergleicht).
- `CadWorkspace.tsx`: `dimensionStale` (je Modellstand einmal), der Hinweis mit beiden Knöpfen.
  „Aktualisieren“ läuft über `runCommand`/`applyCommand` mit `dimension.auto`.
- `BimPlan.tsx`, `PlanSceneRun.tsx`: `staleDimensionIds` zeichnet die Ketten blass.
  `CadViewport.tsx` gibt sie nicht an das Blatt weiter.

**Prüfung:**

- `auto.test.ts` (jetzt 25 Tests): kein Hinweis ohne Ketten, nach dem Bemaßen und nach
  Speichern/Laden; Wandstärke geändert (ein Teil der Ketten veraltet, Modell unverändert);
  neu bemaßt und Rückgängig wieder aktuell; Fenster versetzt (nur die Öffnungskette dieser
  Seite); Wandhöhe ohne Hinweis; neues Fenster (fehlende Kette, äußere Ketten rücken);
  Handkette; unbekanntes Geschoss; gespeicherte Wandauswahl.
- Insgesamt 1884 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (13.11.2026):** Haus plus Einzelwand bemaßt und übernommen. Einzelwand
  gelöscht: Hinweis erscheint, Ketten blass. „Aktualisieren“: 8 neue Ketten, Hinweis weg,
  Meldung „Bemaßung aktualisiert.“ Rückgängig: Hinweis wieder da. „Anzeigen“: Vorschau mit
  oranger Hülle und blauen Ketten, Hinweis ausgeblendet. Keine Konsolenfehler.

**Grenzen:**

- **Gelöschte automatische Kette:** Wer eine einzelne automatische Kette löscht, bekommt den
  Hinweis, weil sie nach der Regel fehlt. Wer eine Kette dauerhaft nicht will, schaltet sie in
  der Bemaßungsvorlage ab.
- **Arbeitsmaßstab oder Vorlage geändert:** Die Abstände der Ketten hängen davon ab; die Ketten
  gelten dann ebenfalls als nicht mehr aktuell.
- Der Hinweis gilt nur für das Geschoss, das gerade zu sehen ist. Eine Übersicht über alle
  Geschosse gibt es nicht.
- In Layouts und im Druck gibt es weder Hinweis noch blasse Ketten; dort steht, was im Modell
  steht – also gegebenenfalls veraltete Maße.
- Im Browser nicht geprüft: Fenster versetzen, Wand ziehen, 3D-Ansicht, mehrere Geschosse.

## Vorschau schaltet auf das Maßkettenwerkzeug (PR-D3)

**Befund (Nutzer, 13.11.2026):** Nach „Anzeigen“ in der Infoleiste waren die Wände orange, ließen
sich aber nicht an- oder abwählen. Ursache: Das An- und Abwählen arbeitet im
Maßkettenwerkzeug; „Anzeigen“ ließ das Auswahlwerkzeug aktiv, ein Klick wählte die Wand als
Element aus.

**Jetzt:**

- Öffnet sich die Vorschau der automatischen Bemaßung – über die Infoleiste, die Knöpfe, einen
  Klick auf eine Kette oder einen Textbefehl –, schaltet das Programm auf das
  Maßkettenwerkzeug. Eine bestehende Elementauswahl wird aufgehoben, das Elementmenü
  schließt.
- Nach „Übernehmen“ oder „Abbrechen“ ist wieder das Werkzeug von vorher aktiv. Wer während
  der Vorschau selbst ein anderes Werkzeug wählt, behält dieses.
- Der Hinweis in der Vorschau lautet: „Orange: die angenommene Gebäudehülle. Eine Wand
  anklicken, um sie ab- oder anzuwählen.“
- Umsetzung: `CadWorkspace.tsx`, `kubaturOpen` mit `toolBeforeKubatur`.

**Prüfung:** Abnahme im Browser (13.11.2026): Auswahlwerkzeug, Wand gelöscht, „Anzeigen“ –
Maßkettenwerkzeug ist aktiv; Klick auf eine Hauswand wählt sie ab („1 Wand abgewählt“), zweiter
Klick wieder an; „Abbrechen“ – Auswahlwerkzeug ist wieder aktiv. 1884 Tests unverändert grün.
Kein eigener automatischer Test: Der Werkzeugwechsel liegt in der Oberfläche.

**Grenze:** Im Layout und im Plankopfplaner, wo es das Maßkettenwerkzeug nicht gibt, wird
nicht umgeschaltet.

## Bedienung

- In die Befehlszeile tippen oder sprechen:
  - „Gebäude bemaßen“ oder „Alles neu bemaßen“ – alle Geschosse
  - „EG bemaßen“ oder „Bemaße das Obergeschoss neu“ – ein Geschoss
- Die Vorschau nennt je Geschoss die Zahl der Ketten und wie viele automatische ersetzt werden.
- **Übernehmen** schreibt alles als **einen** Rückgängig-Schritt.

## Knopf, Vorschau im Plan, Bemaßungsvorlage (PR-M2)

- **Knopf:** In der Leiste des Maßkettenwerkzeugs steht vorn „Automatisch bemaßen“ mit
  **Geschoss** (dieses Geschoss), **Gebäude** (alle Geschosse) und **Vorlage …**. Die Knöpfe
  nutzen denselben Befehl wie der Textsatz: Die Befehlsleiste zeigt die Vorschau, „Übernehmen“
  schreibt einen Rückgängig-Schritt.
- **Vorschau im Plan:** Solange die Vorschau offen ist, liegen die neuen Ketten des
  Arbeitsgeschosses blau im Plan. Automatische Ketten, die ersetzt werden, sind währenddessen
  ausgeblendet; Handketten bleiben sichtbar. „Abbrechen“ lässt alles, wie es war. Das gilt für
  Knopf und Textbefehl.
- **Bemaßungsvorlage** (Fenster „Vorlage …“): die Regel des Projekts.
  - **Ketten:** jede an- oder ausschalten, Reihenfolge per Pfeil (vom Gebäude nach außen).
  - **Seiten:** unten, oben, links, rechts.
  - **Abstände:** erste Kette 5 bis 100 mm, Kettenabstand 3 bis 50 mm, auf dem Papier.
  - **Darstellung** der automatischen Ketten: Begrenzung, Maßzahl, Schrift, Hilfslinie. Ohne
    Angabe gelten die Vorgaben der Maßkette.
  - **Im Projekt speichern:** ein Rückgängig-Schritt, reist mit der Datei (Dateiformat 72).
  - **Bürostandard:** „Als Bürostandard speichern“ legt die Regel auf diesem Rechner ab,
    „Bürostandard laden“ holt sie ins Fenster, „Standardregel“ die eingebaute Regel. Ein neues
    Projekt startet mit dem Bürostandard.
- Vorhandene Ketten ändern sich nicht durch das Speichern der Vorlage, sondern erst mit „neu
  bemaßen“. Dabei verschwinden auch die automatischen Ketten einer abgeschalteten Seite.

## Die Ketten

Je Geschoss und je Gebäudeseite (unten, oben, links, rechts), vom Gebäude nach außen:

| Nr. | Kette                 | Was gemessen wird                                                                      |
| --- | --------------------- | -------------------------------------------------------------------------------------- |
| 1   | Vorsprünge            | alle Versprünge der Außenkontur, von dieser Seite gesehen                              |
| 2   | Öffnungen             | Rohbaumaße der Fenster und Türen in der Fassade, mit den Pfeilern und Gebäudeecken     |
| 3   | Wandstärken und Räume | beide Flächen jeder Wand, die quer auf die Fassade trifft: Wandstärke, lichtes Raummaß |
| 4   | Gesamtmaß             | von Außenkante zu Außenkante                                                           |

- Eine Kette ohne eigene Aussage entfällt: keine Vorsprünge, keine Öffnungen auf dieser Seite,
  oder dieselben Stationen wie eine andere Kette. Die übrigen rücken auf.
- **Lage:** Die erste Kette liegt 15 mm, jede weitere 8 mm weiter außen – auf dem **Papier**. Im
  Modell ergibt das beim Maßstab 1:100 1,50 m und 0,80 m, bei 1:50 die Hälfte. Maßgeblich ist der
  Ausgabemaßstab des Geschossplans.
- Alle Ketten einer Seite liegen außerhalb der äußersten Wandfläche, auch vor zurückspringenden
  Gebäudeteilen.
- Die Maßhilfslinien beginnen an der Außenfläche der Fassade an dieser Stelle.
- Die Ketten liegen auf der Ebene „Bemaßung“ und sind gewöhnliche Maßketten: auswählbar,
  verschiebbar, löschbar, mit der üblichen Darstellung.

## Neu bemaßen

- Automatisch erzeugte Ketten tragen eine Markierung `auto` mit Seite und Kette.
- „Neu bemaßen“ ersetzt genau die markierten Ketten der bemaßten Geschosse. Von Hand gezeichnete
  Ketten bleiben.
- **Von Hand bearbeitet = deine Kette.** Die Markierung fällt weg, sobald du eine automatische
  Kette
  - in Punkten, Lage der Maßlinie oder Richtung änderst (Punkt hinzufügen, entfernen, Maßlinie
    verschieben),
  - verschiebst, drehst oder spiegelst,
  - kopierst (die Kopie ist immer deine).

  Eine reine Darstellungsänderung (Begrenzung, Maßzahl, Schrift, Ebene) behält die Markierung.

- Die Ketten wandern nicht von selbst mit dem Modell mit (Nutzerentscheidung 31.10.2026). Nach
  einer Änderung löst du „Neu bemaßen“ aus.

## Umsetzung

- `src/application/dimensions/auto.ts`
  - `autoStoreyDimensions(storey, maßstab, regel)` – reine Geometrie. Jede Seite wird in ein
    gemeinsames Achsensystem gedreht (entlang der Fassade, in die Tiefe), sodass alle vier Seiten
    dieselbe Rechnung nutzen.
    - Die Wandkörper mit ihren Eckanschlüssen (`connectedWallContours`) werden zu Rechtecken.
    - Die **Silhouette** ist je Abschnitt entlang der Fassade die äußerste Wandfläche. Flächen,
      die weniger als 5 mm auseinanderliegen, gelten als eine Ebene.
    - Aus Silhouette, Öffnungen der Fassadenwände und den quer anstoßenden Wänden entstehen die
      Stationen der vier Ketten.
  - `previewAutoDimensions(project, { storeyId? }, newId)` – ersetzt die markierten Ketten der
    Geschosse, eine geprüfte Momentaufnahme für das ganze Gebäude.
  - `AUTO_DIMENSION_RULE` – die eingebaute Regel; `projectDimensionRule(project)` gibt die
    Regel des Projekts (`dimensionRule`) oder diese.
- `src/domain/elements/dimension/model.ts` – `autoDimensionRuleSchema`: Ketten und Seiten je
  höchstens einmal und mindestens eine, Abstände in Grenzen, Darstellung optional.
- `src/application/dimensions/actions.ts` – `setDimensionRule`, geprüft wie jede
  Modelländerung.
- `src/interop/dimension-rule-storage.ts` – Bürostandard im lokalen Speicher des Browsers bzw.
  Programms; beim Lesen geprüft, Ungültiges wird nie zur Regel.
- `DimensionRuleDialog.tsx`, `DimensionToolFields.tsx` (Knöpfe), `BimPlan.tsx` und
  `PlanSceneRun.tsx` (Vorschau: `dimensionPreview`, `hiddenDimensionIds`).
- **Dateiformat 73:** `dimensionWalls` am Geschoss (PR-D1, siehe oben).
- **Dateiformat 72:** `dimensionRule` am Projekt. 71er-Dateien laden unverändert ohne Regel;
  eine 71er-Datei mit Regel wird abgelehnt.
- `src/application/commands/catalog.ts` – Befehl `dimension.auto` (Parameter `storey`, optional).
- `src/application/commands/text.ts` – `commandFromText`: Sätze mit „bemaßen“ oder „vermaßen“.
  Unbekannte Wörter („Fenster bemaßen“) geben eine Meldung mit Beispielen statt einer Vermutung.
- `AiCommandBar.tsx` – Vorschau eines Katalogbefehls mit „Übernehmen“; `CadWorkspace.tsx`
  übernimmt über `applyCommand` nur für den geprüften Modell-Stand.
- **Dateiformat 71:** `auto` an Maßketten der Geschosse. Dateien im Format 70 laden unverändert;
  eine 70er-Datei mit der Markierung wird abgelehnt. Maßketten in Zeichnungen und Layouts tragen
  sie nie.

## Prüfung

- `src/application/dimensions/auto.test.ts` (11 Tests):
  - Rechteckhaus auf allen vier Seiten, Lage der Ketten bei 1:100 und 1:50
  - Öffnungen mit Pfeilern; L-förmiges Haus mit Vorsprungskette; Innenwand mit Raummaßen
  - schräge Wände werden gezählt und ausgelassen
  - ganzes Gebäude als ein Rückgängig-Schritt; Handketten bleiben; neu bemaßen nach
    Fensteränderung
  - von Hand bearbeitete, verschobene und kopierte Ketten
  - ein Geschoss, unbekanntes Geschoss, leeres Gebäude
  - Dateiformat 71 und 70
  - Befehl mit Fehlercodes und veraltetem Stand, Sätze für Text und Sprache
- Insgesamt 1855 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (11.11.2026):** Haus mit vier 36-cm-Wänden gezeichnet.
  - „Gebäude bemaßen“: Vorschau „Erdgeschoss bemaßen: 8 Maßketten“. Nach Übernehmen rundum
    36 · 3,99 · 36 mit 4,71 und 36 · 2,97⁵ · 36 mit 3,69⁵.
  - Fenster in die untere Wand gesetzt, „Gebäude neu bemaßen“: Vorschau „9 Maßketten, ersetzt 8
    automatische“. Unten neu 1,34 · 1,20 · 2,17, die anderen Ketten rücken nach außen.
  - Rückgängig stellt mit einem Schritt die acht Ketten wieder her. Keine Konsolenfehler.

### Prüfung PR-M2

- `auto.test.ts` (jetzt 14 Tests): Vorlage mit geänderter Reihenfolge, abgeschalteten Ketten
  und Seiten, anderen Abständen und Darstellung; ungültige Vorlagen; Rückgängig; Dateiformat 72
  und 71; Bürostandard lesen, schreiben, kaputte Inhalte.
- Insgesamt 1860 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (11.11.2026)** an der 3-m-Wand mit Fenster:
  - Knopf „Geschoss“: Vorschau „Erdgeschoss bemaßen: 6 Maßketten“, die Ketten liegen blau im
    Plan; „Abbrechen“ entfernt sie, das Modell bleibt unverändert.
  - Vorlage: Gesamtmaß an die erste Stelle, Seite „oben“ aus, als Bürostandard und im Projekt
    gespeichert. Danach Vorschau mit 4 Ketten: unten 3,00 innen und 90 · 1,20 · 90 außen, oben
    keine, links und rechts 36. Übernommen.
  - Seite neu geladen: Das neue Startprojekt zeigt im Vorlagenfenster den Bürostandard
    (Gesamtmaß zuerst, „oben“ aus).

## Abnahme am großen Gebäude (PR-M3)

**Testmodell** (`benchmarks/auto-dimension-fixture.ts`): eine Schule in E-Form, 60 × 36 m, fünf
gleiche Geschosse. Hauptriegel mit Flur und acht Klassenräumen, drei Flügel mit je drei Räumen.
130 Wände (Außenwände 36,5 cm, Flurwand 17,5 cm, Trennwände 11,5 cm), 375 Fenster, 40 Türen.

| Messung                          | Ergebnis                        |
| -------------------------------- | ------------------------------- |
| ganzes Gebäude bemaßen           | rund 25 ms (5 Läufe: 24 bis 32) |
| neu bemaßen (65 Ketten ersetzen) | rund 27 ms                      |
| Ketten                           | 65, je Geschoss 13              |
| kleinstes Maß                    | 11,5 cm (Trennwand)             |
| ausgelassene Wände               | keine                           |

Nachrechnen: `node --experimental-strip-types benchmarks/auto-dimension-run.ts [bild.svg]`. Mit
Dateiname schreibt das Skript das Erdgeschoss mit seinen Ketten als einfaches Planbild.

**Befund am Planbild:**

- Von oben zeigt die Vorsprungskette die drei Flügel (12,36⁵ · 11,63⁵ · 12,36⁵ · 11,63⁵ ·
  12,36⁵), darüber Öffnungen, Wandstärken und das Gesamtmaß 60,36⁵. Von unten, links und rechts
  ist der Umriss glatt, dort gibt es keine Vorsprungskette.
- Unten: 16 Fenster zu 2,01 m mit ihren Pfeilern; acht Klassenräume zwischen den 11,5-cm-Wänden.
- Jede Kette summiert sich auf das Gesamtmaß ihrer Seite.

**Feinschliff in diesem PR – Maßzahl ohne Platz:** Ist ein Abschnitt zu kurz für seine Maßzahl
(11⁵, 36⁵ bei 1:100), steht die Zahl auf der anderen Seite der Maßlinie: unter einer
waagerechten, rechts einer senkrechten Kette. So stoßen kurze Maße nicht mehr an ihre Nachbarn.
Gilt für alle Maßketten (`dimensionFigureFits`, `DimensionGraphic.tsx`). Im Programm geprüft an
der 3-m-Wand bei 1:200: „1,20“ steht unter der Linie, nichts überdeckt sich.

**Mit PR-K1 geschlossen (siehe Kubatur):** Fenster in Wänden, die von keiner der vier Seiten
aus die äußerste Fläche bilden, bekamen keine Kette. Bei der Schule sind das die Seitenwände
der beiden Rücksprünge zwischen den Flügeln (24 von 75 Fenstern je Geschoss); dasselbe gilt für
Innenhöfe. Dafür braucht es eigene Ketten im Rücksprung.

**Nicht geprüft:** Die Schule lief durch denselben Rechenkern und wurde als einfaches Planbild
angesehen, nicht im Programm selbst geladen (die Abnahme im Browser kann keine Datei hochladen).
Ein echtes Projekt des Nutzers oder ein IFC-Import ist nicht bemaßt worden.

Regressionstest: `benchmarks/auto-dimension.test.ts` (Ketten, Maße, Summen, alle Geschosse
gleich, Zeit unter einer Sekunde).

## Grenzen

- Nur waagerechte und senkrechte Wände. Schräge Wände werden ausgelassen und in der Vorschau
  gezählt („2 schräge Wände nicht bemaßt“).
- Rücksprünge und Innenhöfe: siehe Kubatur; Höfe nur mit Deklaration Außenwand/Innenwand. Mehrere getrennte Baukörper werden je Seite gemeinsam
  bemaßt, mit der Lücke als Maß in der Vorsprungskette.
- Nur Grundrisse der Geschosse; keine Schnitte, Ansichten, Zeichnungen und Layouts.
- Keine Höhenangaben (Brüstung, Sturz) an den Öffnungsmaßen.
- Stützen und freie Bauteile gehen nicht in die Ketten ein.
- Eine Vorlage je Projekt; keine eigenen Regeln je Geschoss, keine benannten Vorlagen.
- Die Vorschau im Plan zeigt das Arbeitsgeschoss; die Ketten anderer Geschosse nennt nur der
  Text.
