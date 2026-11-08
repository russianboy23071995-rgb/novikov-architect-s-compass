# Große Modelle (Robustheit, ab 08.11.2026)

Anlass: Belastungstest mit der Abschlussarbeit des Nutzers (Archicad 29, IFC4, 361 MB, 6 Geschosse, 551 Wände, 106 Decken, 99 Vorhangfassaden, 5.136 Proxys, 4,46 Mio. Dreiecke). Der Nutzer meldete Ruckeln und einen Absturz beim Erzeugen eines Schnitts. Freigabe der Änderungskarte S1–S5 am 08.11.2026 („Go, beide PRs“).

| Teil | Inhalt                                                      | PR  |
| ---- | ----------------------------------------------------------- | --- |
| S1   | Minimum und Maximum langer Listen ohne Argumentliste        | A   |
| S2   | Fehler einer Ansicht bleiben in der Ansicht                 | A   |
| S3   | Schnitt leichter: winzige Möbelflächen, begrenzter Speicher | A   |
| S4   | IFC im Hintergrund lesen                                    | B   |
| S5   | Importmeldungen, Geschosse, schwere Bauteile                | B   |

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

## Grenzen

- Die Grenzen für IFC-Datei (256 MiB), Projekt (128 MiB) und Dreiecke (2 Mio.) bleiben; sie schützen Speicher, Speichern und Autosicherung.
- Ansichten mit sehr vielen großen Flächen (z. B. eine fein modellierte Fassade) bleiben aufwendig; S5 nennt solche Bauteile beim Import.
