# Phase 2 Leistung (ab 10.11.2026)

Ziel: Große Modelle fühlen sich beim Zeichnen, Bearbeiten, Drehen und Zoomen flüssig an – ohne dass
sich Geometrie oder Ergebnis ändern. Grundlage: Architekturanalyse vom 10.11.2026 (Masterplan §5,
Punkte 2–6), Nutzerfreigabe „Go mit Browser“. Gleichheit: Prüfsumme
`benchmarks/storey-solid-hash.ts` (Geschosskörper, Gebäudekörper und IFC von 14 Modellen) bleibt
`e42aa36e…`.

| Teil | Inhalt                                                                                                          | Stand                                                |
| ---- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| L1   | Wandkonturen und Wandkörper ohne quadratischen Aufwand                                                          | erledigt (PR724)                                     |
| L6   | Speicherzählung der Historie ohne Mehrfachdurchlauf                                                             | erledigt (PR724)                                     |
| L2   | Wandzeichnen: pro Mausbewegung nur das geänderte Geschoss prüfen; Zeigerziel ohne Neuaufbau des Arbeitsbereichs | erledigt (PR2)                                       |
| L5   | Hover im Grundriss über einen Index                                                                             | entfällt: gemessen kein Engpass (1,2 ms je Bewegung) |
| L4   | 3D-Verdeckung für den Fang über die vorhandene Suchstruktur                                                     | geplant (PR3)                                        |

## L1 – Öffnungen einmal je Geschoss

- `storeyOpenings` merkt sich die Öffnungsliste (Fenster und Türen) je Geschossstand. Geprüft wird
  gegen die Wand-, Fenster- und Türliste des Geschosses, damit ein geändertes Geschoss nie eine
  alte Liste bekommt.
- Neu `wallOpenings(storey, wallId)`: die Öffnungen einer Wand in Geschossreihenfolge, dieselben
  Einträge wie das Filtern der ganzen Liste. Wandkonturprüfung und Wandkörper nutzen sie, statt für
  jede Wand alle Öffnungen zu durchsuchen (und mit Türen die ganze Liste je Wand neu zu bauen).
- T-Anschlüsse werden für die Wandkörper einmal als Menge nachgeschlagen statt je Wand über alle
  Anschlüsse.

## L6 – Historie

Freie Bauteile eines Geschosses werden nur noch beim ersten Zählen dieses Geschosses durchlaufen,
nicht für jeden der bis zu 100 Schritte erneut. Gleiche Summe.

## L2 – Wandzeichnen

Gemessen statt vermutet: Im Browser kostete eine Mausbewegung beim Wandzeichnen im Schulmodell l
rund 300–600 ms, die Mausbehandlung selbst aber nur 0,5 ms und Hover ohne Werkzeug 1,2 ms. Die Zeit
lag nicht im Neuzeichnen des Arbeitsbereichs, sondern in der Wandvorschau:

- `prepareWallDrawing` und `prepareChainCorner` legten eigene, nicht „eigene“ (owned) Kopien des
  Projekts an. Jede Bewegung prüfte deshalb **alle Geschosse** vollständig neu – im Modell l je
  Geschoss 1800 Linien. Jetzt sind Ausgangsstand und Leerstand geprüfte Projektstände
  (`createProjectSnapshot`); eine Bewegung prüft nur das geänderte Arbeitsgeschoss und übernimmt
  die anderen Geschosse geprüft. Gleiches Ergebnis, gleiche Übernahme.
- Zusätzlich liegt das Zeigerziel einer Präzisionseingabe nicht mehr im React-Zustand von
  `CadWorkspace` (`usePrecisionDraft`, `useAim`): Nur das Eingabefenster folgt der Maus. Ist
  Winkel oder Länge getippt, folgt das Ziel weiter live. Bestätigen und „Richtung übernehmen“ lesen
  das aktuelle Ziel.

| Messung (Node, `benchmarks/phase2-draw-bench.ts`, Schulmodell l EG) | vorher  | nachher |
| ------------------------------------------------------------------- | ------- | ------- |
| Auswertung je Mausbewegung, ohne Fang                               | 62,4 ms | 2,1 ms  |
| Auswertung je Mausbewegung, mit Fangpunkt (voller Weg)              | 77,0 ms | 10,2 ms |
| Grundrissszene des gezeigten Stands                                 | ~5 ms   | ~5 ms   |

Browser (Dev-Server, Entwicklungsmodus von React, verdeckter Bereich – nur relativ vergleichbar):
Median je Mausbewegung beim Wandzeichnen 317–595 ms vorher, 88 ms nachher (40–60 Bewegungen).

## Messung (Node, `benchmarks/phase2-bench.ts`, Median aus 7 Läufen, frischer Geschossstand wie nach einem Commit)

| Messung                                                 | vorher   | nachher  |
| ------------------------------------------------------- | -------- | -------- |
| Wandkonturen, Schulmodell x EG (800 Wände, 400 Fenster) | 28,7 ms  | 8,5 ms   |
| Geschosskörper, Schulmodell x EG                        | 264,5 ms | 227,8 ms |
| Wandkonturen, Schulmodell l EG (48 Wände, 36 Türen)     | 2,7 ms   | 2,3 ms   |
| Geschosskörper, Schulmodell l EG                        | 84,8 ms  | 83,4 ms  |
| Speicherzählung, 100 Schritte (eingefrorene Geschosse)  | 0,1 ms   | 0,1 ms   |

Einordnung: Der große Gewinn liegt bei vielen Wänden und Öffnungen. Im Modell l bestimmen andere
Teile den Geschosskörper; die Historienzählung war mit eingefrorenen Geschossen schon schnell und
gewinnt nur bei vielen freien Bauteilen (IFC-Import). Gemessen auf dem Entwicklungsrechner, kein
Browser.

## Nachweis PR1

- Prüfsumme unverändert `e42aa36e…`.
- Tests 1815 (neu `wall-openings.test.ts`: gleiche Einträge wie Filtern, neue Liste bei geändertem
  Geschoss).
- Nicht im Browser geprüft: reine Ableitung ohne Bedienänderung; die Browserabnahme folgt mit PR2.

## Nachweis PR2

- Tests 1815 bestanden.
- Browser: Eingabefenster zeigt beim Zeichnen live Winkel und Länge (z. B. 10,46° / 1,328 m);
  getippte Länge 3 bleibt, die Richtung folgt der Maus (0° / 3). Wand per Doppelklick übernommen
  (48 → 49 Wände), bleibt nach Esc; Rückgängig 48, Wiederholen 49. Keine neuen Konsolenfehler.
- Beim Testen gefunden, kein Programmfehler: Esc verwirft eine laufende Wandkette mit ihrer Vorschau
  (so beschrieben); Wandzählungen während der Kette zählen die Vorschau mit.
- Nicht geprüft: Wandkette mit getippter Länge bis zur Übernahme im Browser (die Auswertung ist
  durch bestehende Tests abgedeckt).
