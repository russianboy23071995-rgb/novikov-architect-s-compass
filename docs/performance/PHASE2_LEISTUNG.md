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
| L2   | Wandzeichnen: pro Mausbewegung nur das geänderte Geschoss prüfen; Zeigerziel ohne Neuaufbau des Arbeitsbereichs | erledigt (PR725)                                     |
| L5   | Hover im Grundriss über einen Index                                                                             | entfällt: gemessen kein Engpass (1,2 ms je Bewegung) |
| L4   | 3D-Verdeckung für den Fang ohne Neuaufbau nach jeder Kamerabewegung                                             | erledigt (PR3)                                       |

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

## L4 – 3D-Verdeckung für den Fang

- Bisher baute die Sichtbarkeitsprüfung der Fangpunkte nach **jeder Kamerabewegung** ein
  Bildschirmgitter aus allen Flächen (alle Eckpunkte projiziert, 65 536 Zellen gefüllt).
- Neu `rendering/viewport/world-depth.ts`: ein Baum aus Weltraum-Boxen je Geschossteil, einmal
  gebaut und für jede Kamera und für unveränderte Geschosse nach einem Übernehmen wiederverwendet.
  Je Kamera werden projizierte Boxen und Dreiecke erst bei Bedarf berechnet und gemerkt; die Suche
  geht von vorne nach hinten und überspringt, was hinter der schon gefundenen Fläche liegt. Der
  exakte Tiefentest ist derselbe, das Ergebnis identisch (Test an 1350 Bildpunkten, drei Kameras,
  mit und ohne ausgelassene bewegte Wand).
- `prepareAnchorVisibility` merkt sich die Antwort je Ankerpunkt und Kamera: aufeinanderfolgende
  Mausbewegungen fragen meist dieselben Wandecken.
- Eine gefilterte Flächenliste (bewegte Wand ausgelassen) ersetzt nicht den gemerkten Baum des
  vollständigen Geschosses.

| Messung (Node, `benchmarks/phase2-depth-bench.ts`, Schulmodell x, 92 000 Flächen) | vorher  | nachher |
| --------------------------------------------------------------------------------- | ------- | ------- |
| Erste Abfrage nach einer Kamerabewegung                                           | 51,8 ms | 0,7 ms  |
| 199 weitere Abfragen derselben Kamera                                             | 1,7 ms  | 8,5 ms  |
| Erste Abfrage für einen neuen Modellstand (ganzer Bau, einmalig)                  | –       | 213 ms  |

| Browser (Dev-Server, verdeckt, relativ; Wandwerkzeug in 3D, 5 Zoomschritte) | vorher  | nachher |
| --------------------------------------------------------------------------- | ------- | ------- |
| Schulmodell x: erste Mausbewegung nach Kameraschritt (Median)               | 49,1 ms | 9,6 ms  |
| Schulmodell x: nächste Mausbewegung                                         | 11,9 ms | 7,8 ms  |
| Schulmodell x: allererste Mausbewegung nach dem Laden                       | –       | 218 ms  |
| Schulmodell l: erste Mausbewegung nach Kameraschritt                        | 10,5 ms | 6,2 ms  |

Einordnung: Einzelne Abfragen sind im Baum teurer als im Gitter; zusammen mit dem Merken je
Ankerpunkt sind Mausbewegungen nach dem Drehen und danach schneller. Neu kostet der erste 3D-Fang
nach dem Laden einmalig rund 0,2 s im Modell x; nach einem Übernehmen wird nur das geänderte
Geschoss neu aufgebaut (etwa ein Fünftel). Die übrigen 3D-Kosten pro Kamerabild im Platzier- und
Ursprungsmodus (Filtern aller Flächen) sind nicht Teil dieses Schritts.

## Nachweis PR3

- Tests 1816 (neu `world-depth.test.ts`); bestehende Sichtbarkeits- und Fangtests unverändert grün.
- Browser: 3D-Ansicht mit Schulmodell l und x, Wandwerkzeug, Zoomschritte und Mausbewegungen; keine
  Konsolenfehler. Die alte Fassung wurde zum Vergleich kurz wiederhergestellt und im selben Ablauf
  gemessen.
- Nicht geprüft: echtes Drehen mit der Maus (gemessen wurde mit Zoomschritten, die die Kamera
  ebenso ändern) und die Bildrate bei sichtbarem Browserbereich.
