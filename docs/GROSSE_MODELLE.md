# Große Modelle (Robustheit, ab 08.11.2026)

Anlass: Belastungstest mit der Abschlussarbeit des Nutzers (Archicad 29, IFC4, 361 MB, 6 Geschosse, 551 Wände, 106 Decken, 99 Vorhangfassaden, 5.136 Proxys, 4,46 Mio. Dreiecke). Der Nutzer meldete Ruckeln und einen Absturz beim Erzeugen eines Schnitts. Freigabe der Änderungskarte S1–S5 am 08.11.2026 („Go, beide PRs“).

| Teil  | Inhalt                                                      | PR  |
| ----- | ----------------------------------------------------------- | --- |
| S1    | Minimum und Maximum langer Listen ohne Argumentliste        | A   |
| S2    | Fehler einer Ansicht bleiben in der Ansicht                 | A   |
| S3    | Schnitt leichter: winzige Möbelflächen, begrenzter Speicher | A   |
| S4    | IFC im Hintergrund lesen                                    | B   |
| S5    | Importmeldungen, Geschosse, schwere Bauteile                | B   |
| S6    | Lesegrenzen angehoben                                       | C   |
| F1–F5 | Grundriss und 3D flüssig                                    | D   |

## Befund vor den Änderungen

- **Absturz beim Schnitt:** `sectionDrawing` bildete die Grenzen mit `Math.min(...allePunkte)`. JavaScript übergibt dabei jeden Punkt als Argument und bricht ab etwa 125.000 Werten mit „Maximum call stack size exceeded“ ab. Bei der Datei des Nutzers (ohne Vorhangfassaden) stürzten 3 von 7 Schnitten und Ansichten ab: Längsschnitt mit Blick nach rechts, Querschnitt mit Blick nach links, Ansicht Süd. Ob es abstürzte, hing nur von Lage und Blickrichtung ab.
- **Speicher:** Jede Schnittlinie blieb je Geschossteil gespeichert, bei diesem Modell 150–190 MB je Linie. Nach 7 Schnitten war über 1 GB belegt.
- **Last:** 138.000–158.000 sichtbare Flächen in einem Schnitt, fast alle winzige Facetten importierter Küchen und Möbel.

## S1 – Minimum und Maximum

- `src/geometry/primitives/extent.ts`: `minOf`, `maxOf` für Listen jeder Länge, mit denselben Ergebnissen wie `Math.min`/`Math.max` (leere Liste ±Infinity, NaN, −0).
- Alle 106 Aufrufe `Math.min(...)`/`Math.max(...)` über eine ausgebreitete Liste in 31 Dateien ersetzt. Bei zusätzlichen Argumenten bleibt `Math.max(maxOf(liste), 1)`.
- `selection-move-preview.ts`: Flächen eines verschobenen Bauteils per Schleife statt `push(...)`.
- Test `extent.test.ts`: gleiche Ergebnisse, 1 Mio. Werte; ein Suchtest verhindert, dass das Muster in den Produktionscode zurückkommt.

## S2 – Fehler bleiben in der Ansicht

- `cachedSectionDrawing` (`section-graphic.ts`) fängt einen Fehler der Schnittberechnung ab und gibt eine leere Zeichnung mit Grund zurück (`SectionDrawing.error`). Schnitt-Tab, Layout und Filter zeigen dann „Die Zeichnung konnte nicht berechnet werden (…). Das Modell ist unverändert.“, statt das Programm abzubrechen.
- `ViewErrorBoundary.tsx` um die Zeichenfläche (Grundriss, 3D, Layout) und um die Schnittansicht: Ein Fehler beim Zeichnen zeigt eine Meldung in diesem Feld; Modell, Speichern und Rückgängig bleiben. Der nächste Modellstand versucht es erneut.

## S3 – Schnitt leichter

- **Winzige Möbelflächen:** Flächen eines Freien Bauteils hinter der Schnittebene, die in der Zeichnung kleiner als 1 cm² sind, werden in der Ansicht weggelassen (`MIN_FREE_VIEW_AREA`). Sie sind im Maßstab nicht sichtbar. Geschnittene Flächen und alle eigenen Bauteile bleiben unverändert.
- **Speicher:** Je Geschossteil bleiben die letzten 4 Schnittlinien gespeichert (`REMEMBERED_LINES`); ältere werden beim Zeigen neu berechnet.
- Schlüssel der Kanten ohne Zwischenlisten gebildet (gleicher Text wie vorher).
- Test in `free-element.test.ts`: Ein Bauteil aus 0,5-cm-Facetten fällt aus der Ansicht, die Kiste davor bleibt.

**Messung mit der Datei des Nutzers** (ohne Vorhangfassaden, Node, nach Speicherbereinigung):

| Schnitt                    | vorher                        | nachher               |
| -------------------------- | ----------------------------- | --------------------- |
| Längsschnitt, Blick links  | 2,3 s, 18.964 Ansichtsflächen | 2,1 s, 7.328          |
| Querschnitt, Blick rechts  | 0,4 s, 21.176                 | 0,5 s, 10.952         |
| Längsschnitt, Blick rechts | **Absturz** (138.517 Flächen) | 0,6 s, 48.305         |
| Querschnitt, Blick links   | **Absturz** (137.872)         | 0,7 s, 55.121         |
| Diagonale                  | 0,4 s, 31.294                 | 0,5 s, 10.315         |
| Ansicht Süd                | **Absturz** (157.800)         | 1,0 s, 56.246         |
| Speicher nach 9 Schnitten  | über 1 GB, wächst je Linie    | etwa 540 MB, begrenzt |

Der erste Schnitt nach einer Modelländerung braucht etwa 2 s, weil die Kanten aller 329.000 Flächen einmal geordnet werden; jeder weitere unter 1 s.

**Abnahme im Browser (08.11.2026)** auf dem Rechner des Nutzers (Ryzen 5 3600, 16 GB, RTX 4070), Datei des Nutzers ohne Vorhangfassaden importiert (Grenzen dafür nur lokal angehoben, nicht übernommen), drei Schnitte mit dem Schnittwerkzeug quer durch das Gebäude:

| Schnitt                             | Öffnen | Ergebnis                           |
| ----------------------------------- | ------ | ---------------------------------- |
| A-A, Längsschnitt, Blick nach unten | 2,2 s  | gezeichnet                         |
| B-B, gleiche Linie, Blick nach oben | 0,4 s  | gezeichnet                         |
| C-C, Querschnitt                    | 0,6 s  | gezeichnet                         |
| C-C, Blickrichtung umgekehrt        | 0,6 s  | gezeichnet                         |
| Zoomen im Schnitt                   |        | 128 Bilder/s, längstes Bild 0,28 s |

Kein Absturz, keine Fehlermeldung; Speicher der Seite 460–510 MB.

## S4 – IFC im Hintergrund lesen

- `src/interop/ifc-import/worker.ts`: Die Datei wird in einem Web-Worker gelesen (`readIfcFile` in `browser.ts`). Die Seite bleibt bedienbar; die Dreiecke kommen ohne Kopie zur Seite.
- Danach wird der Worker beendet. Das gibt den Speicher von web-ifc frei; WebAssembly-Speicher schrumpft sonst nie, bei der Datei des Nutzers etwa 1–1,5 GB.
- Fortschritt in der Statuszeile: „Datei wird geladen“, „Leser wird geladen“, „Datei wird geöffnet“, „Geschosse und Beziehungen“, dann alle 250 Bauteile „… Bauteile gelesen“ (`readIfc` mit Rückruf `progress`).
- Ohne Web-Worker im Browser wird wie bisher auf der Seite gelesen.
- `vite.config.ts`: Worker im ES-Modulformat, damit der Worker web-ifc bei Bedarf lädt.

## S5 – Importfenster: Größe, Geschosse, schwere Bauteile

- **Projektgröße:** Das Fenster zeigt die geschätzte Projektgröße („Geschätzte Projektgröße: 20 MB (höchstens 128 MiB)“). Wäre sie zu groß, ist „Übernehmen“ gesperrt und der Grund steht da. Nach der Übernahme wird die echte Größe geprüft und eine Ablehnung im Fenster gemeldet. Vorher scheiterte der Import dann ohne jede Meldung.
- **Geschosshöhen:** „Geschosshöhen aus der IFC übernehmen“ (`ifcStoreyHeights` in `ifc-walls.ts`): Ab dem Geschoss auf der Höhe des Erdgeschosses bekommt jedes eigene Geschoss den Abstand zum nächsten IFC-Geschoss. Die übrigen IFC-Geschosse kommen darüber neu hinzu, statt alle im nächsten darunter zu landen. Vorgewählt, wenn die Geschosse über dem Erdgeschoss leer sind (`storeysAboveGroundEmpty`), wie in einem neuen Projekt. Alles ist ein Rückgängig-Schritt.
- **Schwere Bauteile:** Bauteile einer IFC-Klasse mit gleichem Namen bilden eine Gruppe (die 96 Teile der Vorhangfassade „Fassade-019“). Hat eine Gruppe mehr als 200.000 Dreiecke, wird sie genannt, mit der Wahl „vollständig“, „vereinfacht“ (vorgewählt) oder „weglassen“.
  - Vereinfacht wird mit einem Raster (`src/geometry/solids/mesh-simplify.ts`): Ecken in derselben Rasterzelle werden eine, zusammengefallene und doppelte Dreiecke fallen weg.
  - Das Raster wächst von 2 cm bis 1 m, bis die Gruppe höchstens 100.000 Dreiecke hat. Große Flächen bleiben, kleine Profile verschwinden.
  - Die Meldung nach der Übernahme nennt die vereinfachten Gruppen.

Tests:

- `mesh-simplify.test.ts`: Fläche bleibt, keine zusammengefallenen Dreiecke, kleinstes passendes Raster, kleine Netze unverändert.
- `large-import.test.ts`: Geschosshöhen der IFC halten die Geschosse auseinander; nicht angeboten ohne passendes Geschoss oder mit Bauteilen darüber. Schwere Gruppe gleichen Namens: vereinfacht, vollständig, weggelassen.

**Messung mit der Datei des Nutzers, mit Vorhangfassaden** (Node):

| Schritt                    | vorher                                   | nachher                                |
| -------------------------- | ---------------------------------------- | -------------------------------------- |
| Fassade-019 (96 Teile)     | 4.113.824 Dreiecke                       | 65.920 Dreiecke (Raster 20 cm)         |
| Geschosse im neuen Projekt | OG, 2, 3, 4 und Dach im 1. Obergeschoss  | alle 6 getrennt: 2, 3, 4, Dach neu     |
| Projektgröße               | 214 MB, Übernahme scheitert ohne Meldung | 23 MB, übernommen                      |
| Schnitt durch das Gebäude  | –                                        | 3,5 s (erster) und 0,7 s, ohne Absturz |

**Abnahme im Browser (08.11.2026)** auf dem Rechner des Nutzers. Die Grenzen für Datei (256 MiB) und Dreiecke (2 Mio.) waren dafür nur lokal angehoben und wurden nicht übernommen.

| Schritt                  | Ergebnis                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lesen der 361-MB-Datei   | 23 s, Seite bedienbar: kein Bild über 100 ms (vorher 18 s ohne jedes Bild)                                                                              |
| Fortschritt              | „Datei wird geladen“ … „17.750 Bauteile gelesen“                                                                                                        |
| Speicher nach dem Lesen  | 320 MB (vorher etwa 1 GB, der Speicher des Lesers blieb belegt)                                                                                         |
| Importfenster            | Geschosshöhen vorgewählt, 6 Geschosse zugeordnet; „Fassade-019 (IfcCurtainWall, 96 Teile): 4.113.824 Dreiecke → 65.920 (Raster 20 cm)“; geschätzt 20 MB |
| „vollständig“ gewählt    | geschätzt 210 MB, „zu groß“, Übernehmen gesperrt                                                                                                        |
| Übernehmen (vereinfacht) | 4,5 s; 6 Geschosse, 538 Wände, 5.295 Freie Bauteile                                                                                                     |
| 3D-Ansicht               | 1,8 s, ganzes Gebäude mit Fassaden                                                                                                                      |

Bildraten in 3D ließen sich am Ende nicht messen: Der Browser im App-Fenster wurde gedrosselt (auch einfache Timer liefen nur 2-mal je Sekunde, ohne lange Aufgaben auf der Seite; Rechner zu 27 % ausgelastet), wie bei einem verdeckten oder minimierten Fenster.

## S6 – Lesegrenzen angehoben

Freigabe des Nutzers vom 08.11.2026 („Ja, anheben“). Seit S4 liest ein Worker die Datei und gibt den Speicher danach frei, und seit S5 werden schwere Gruppen vereinfacht, bevor sie ins Projekt kommen. Deshalb gilt jetzt:

| Grenze                | vorher  | jetzt   |
| --------------------- | ------- | ------- |
| IFC-Datei             | 256 MiB | 512 MiB |
| Dreiecke beim Lesen   | 2 Mio.  | 6 Mio.  |
| Projekt (unverändert) | 128 MiB | 128 MiB |

Die Meldungen nennen die Grenze aus derselben Konstante (`IFC_FILE_LIMIT_TEXT`), damit Text und Prüfung nicht auseinanderlaufen. Die Meldung „Zu viele Dreiecke für eine Referenz“ heißt jetzt „Zu viele Dreiecke“, weil der Import keine Referenz mehr anlegt.

Speicher: Die Datei des Nutzers (344 MiB, 4,46 Mio. Dreiecke) brauchte im Worker etwa 1,5 GB, danach auf der Seite 320 MB. Eine Datei an der neuen Grenze braucht im Worker etwa das Anderthalbfache; WebAssembly mit einem Thread kann bis 4 GB nutzen.

**Abnahme im Browser (08.11.2026)** mit der Datei des Nutzers über den normalen Importweg, ohne lokale Anpassung: gelesen in 23 s, keine Ablehnung; Importfenster mit 6 Geschossen, „Fassade-019“ vereinfacht, geschätzt 20 MB; übernommen (13 s, der Browserbereich war dabei gedrosselt, vorher 4,5 s): 6 Geschosse, 538 Wände, 106 Decken.

## F1–F5 – Grundriss und 3D flüssig

Rückmeldung des Nutzers nach PR704: „3D ist immer noch laggy, und Erdgeschoss Grundriss lädt lange, alle anderen Geschosse ok“. Freigabe der Änderungskarte F1–F3 am 09.11.2026 („Go“); F4 und F5 kamen bei der Messung dazu.

**Befund** (Browser auf dem Rechner des Nutzers, Modell mit 5.162 Freien Bauteilen im EG):

- Jedes Neuzeichnen des EG-Grundrisses baute in React alle 5.162 Freien Bauteile neu auf: 260–670 ms je Bild bei Zoomen, Überfahren und Geschosswechsel.
- Der Grundriss bleibt hinter der 3D-Ansicht eingehängt, damit das Umschalten schnell ist. Jede Drehung in 3D löste deshalb denselben Neuaufbau aus.
- In 3D filterte der Fang bei jeder Kameraänderung alle 398.000 Flächen nach Ebenen (46 ms), obwohl keine Ebene ausgeblendet war.
- Bei der ersten Mausbewegung nach jeder Drehung baute der Fang einen Bildschirmindex aller Flächen neu auf: 1,3–1,8 s.

**Änderungen:**

- **F1** `PlanSceneRun.tsx`: Jedes Freie Bauteil ist ein eigener, gemerkter Baustein (`PlanFreeElement`) auf einfachen Werten. Er bekommt Kennung, Ansicht, ausgewählt ja/nein, Zeichnen, Platzieren und die Handler, aber weder Zoom noch die ganze Auswahl. Zoom, Mausbewegung und 3D lassen ihn in Ruhe.
- **F2** Zwei SVG-Knoten je Freiem Bauteil statt drei (keine Hüllgruppe). Im EG sind es 5.911 statt 11.074 Knoten.
- **F3** `benchmarks/free-element-plan.test.ts` sichert F1 und F2.
- **F4** `visibleSurfacesFor` (`layer-display.ts`): Die Flächen auf sichtbaren Ebenen werden je Körper und Sichtbarkeit gemerkt. Sind alle Ebenen sichtbar, ist der Körper selbst die Antwort. Genutzt im Fang (`wall-point-candidates.ts`) und in der 3D-Ansicht. Kosten je Kameraänderung: 46 ms → 0,1 ms. Test in `layer-display.test.ts`.
- **F5** `wall-depth.ts`: Der Bildschirmindex ist ein festes Raster mit 256 × 256 Feldern, in zwei linearen Durchgängen gebaut. Vorher war es ein Baum, der auf jeder Ebene alle Flächen sortierte. Die Abfrage liefert dieselben Flächen in derselben Reihenfolge, die vorhandenen Vergleiche mit der vollen Suche bleiben grün.
  - `orthographicProjector` rechnet Kosinus, Sinus und Maßstab einmal je Kamera statt für jeden Punkt, mit derselben Rechenreihenfolge.
  - Aufbau mit dem Modell des Nutzers: 1.440 ms → 221 ms (Node).

**Abnahme im Browser (09.11.2026)**, gleiche Datei und gleicher Rechner:

| Messung                                 | vorher                   | nachher                                                       |
| --------------------------------------- | ------------------------ | ------------------------------------------------------------- |
| Wechsel ins EG                          | 0,67–0,71 s              | 0,33–0,40 s                                                   |
| EG zoomen und überfahren, längstes Bild | 0,5 s (React 260–670 ms) | 0,16 s, sonst 60–100 ms                                       |
| 3D drehen, Bilder je Sekunde            | 75                       | 138                                                           |
| 3D, längstes Bild                       | 1,8 s                    | 0,17–0,19 s, einmal nach jeder Drehung beim ersten Überfahren |

Das verbleibende kurze Stocken in 3D ist der neu gebaute Bildschirmindex für die neue Kameraposition. Ganz verschwinden würde es nur mit einem Index, der nicht von der Kamera abhängt (z. B. ein Raster im Raum mit Strahlabfrage). Das wäre ein eigener Schritt. Beim Zoomen im EG bleiben 60–100 ms für das Neuzeichnen der 5.162 gestrichelten Umrisse durch den Browser; schneller ginge es nur mit einer Canvas statt SVG.

## K1–K3, Z1–Z2 – Kleinteile bündeln, Freie Bauteile in Blöcken

Befund: Im EG der Datei des Nutzers liegen 5.116 Objekte „Object_1…5116“, je etwa 30 cm groß, zusammen 12 × 14 m in 2,53–3,00 m Höhe (ein Raster unter der Decke eines Raums). Archicad exportiert jedes Teil als eigenes Bauteil; in den anderen Geschossen sind es 25–46 Freie Bauteile. Freigabe der Änderungskarte K1–K3, Z1–Z2 am 09.11.2026 („Go“).

- **K1 Erkennen** (`walls.ts`): Kleinteile sind Freie Bauteile, deren längste Kante unter 1 m liegt (`SMALL_PART_SIZE`). Ab 200 Stück (`SMALL_PART_GROUP`) mit gleichem Geschoss, gleicher IFC-Klasse und gleichem Namensstamm bilden sie eine Gruppe. Der Namensstamm ist der Name ohne angehängte Nummer: „Object_12“, „Leuchte-003“, „Kachel 7“ werden zu „Object“, „Leuchte“, „Kachel“.
- **K2 Bündeln:**
  - Eine Gruppe wird ein Freies Bauteil mit der vollständigen Geometrie, Teile gleicher Farbe in einem Netzteil, z. B. „Object (5.116 Teile)“.
  - Über 500.000 Dreiecken (`BUNDLE_MAX_TRIANGLES`) wird die Gruppe auf mehrere Bauteile aufgeteilt.
- **K3 Importfenster:**
  - Abschnitt „Kleinteile“ je Gruppe mit Anzahl, Teilgröße, Fläche und Höhe, wählbar „bündeln“ (vorgewählt) oder „einzeln“.
  - Die Meldung nach der Übernahme nennt die Bündel („gebündelt: 5.116 × Object“).
- **Z1 Blöcke im Grundriss** (`PlanSceneRun.tsx`, wie die DXF-Linien in `docs/DXF_IMPORT.md`):
  - Freie Bauteile werden in Blöcken zu 256 gezeichnet (`PlanFreeElementChunk`). Je Block gibt es einen gestrichelten Umrisspfad und einen Schnittpfad.
  - Der Umrisspfad nimmt Klick und Rechtsklick an und sucht das Bauteil über die Geometrie: das oberste, dessen Umriss den Punkt enthält, sonst der nächste Umriss innerhalb von 6 Pixeln.
  - Ein ausgewähltes Bauteil wird einzeln mit Hervorhebung und eigenem Knopf gezeichnet (`PlanFreeElement`).
  - Gemerkt pro Block: Zoom, Mausbewegung und 3D bauen nichts neu.
- **Z2 Bedienung:**
  - Klick, Strg+Klick und Kontextmenü wirken wie bisher.
  - Doppelklick und Zielauswahl finden ein Bauteil unter einem Block über die Geometrie (`domPick` in `BimPlan.tsx`).
  - Nicht ausgewählte Freie Bauteile sind wie die DXF-Linien nicht mehr einzeln mit der Tabulatortaste erreichbar. Der Tab-Wechsel durch überlappende Elemente (`TAB_AUSWAHL.md`) läuft über die Geometrie und bleibt.

Tests:

- `large-import.test.ts`: 250 Würfel „Object_n“ werden ein Bündel mit allen Dreiecken; 20 Leuchten bleiben einzeln (unter 200); „einzeln“ gibt 271 Bauteile; Übernahme ins Projekt.
- `benchmarks/free-element-plan.test.ts`: Blöcke zu 256, gemerkt, auf einfachen Werten; ein Block hat zwei Pfade; ein ausgewähltes Bauteil hat zwei Knoten.

**Abnahme im Browser (09.11.2026)**, Datei des Nutzers, gleicher Rechner:

| Messung                  | vor K/Z (PR705) | gebündelt (Vorgabe)         | einzeln                                                           |
| ------------------------ | --------------- | --------------------------- | ----------------------------------------------------------------- |
| Freie Bauteile im EG     | 5.162           | 47                          | 5.162 in 21 Blöcken                                               |
| SVG-Knoten im Grundriss  | 5.911           | 707                         | 728                                                               |
| Wechsel ins EG           | 0,33–0,40 s     | 0,07–0,15 s                 | 0,18–0,29 s                                                       |
| EG zoomen, längstes Bild | 0,16 s          | 49 ms                       | 49 ms                                                             |
| Anklicken                | –               | Bündel per Klick ausgewählt | Kachel per Klick, zweite per Strg+Klick, Kontextmenü „2 Elemente“ |

Hinweis aus der Abnahme: An den meisten Stellen über dem Kachelraster liegt im Grundriss eine Decke der Datei über den Kacheln; ein Klick dort wählt die Decke. Das war schon vorher so (Zeichenreihenfolge der Decken).

Nicht enthalten: „Auflösen“ eines Bündels nach dem Import; dafür müsste das Dateiformat die Einzelteile kennen. Bis dahin: erneut importieren mit „einzeln“.

## Grenzen

- Die Projektgrenze (128 MiB) bleibt; sie schützt Speichern und Autosicherung. Das Importfenster nennt sie vor der Übernahme.
- Gelesen werden IFC-Dateien bis 512 MiB und 6 Mio. Dreiecke (S6). Mehr wird mit Meldung abgelehnt.
- Ansichten mit sehr vielen großen Flächen (z. B. eine fein modellierte Fassade) bleiben aufwendig; S5 nennt solche Bauteile beim Import.
