# Oberfläche Milchglas

Der Entwurf „Variante B“ aus dem Design-Canvas (09.11.2026) wird Schritt für Schritt in die App übernommen. Ziel: hell, schlicht, weiß, eine einzige Glasstufe, ein Akzent.

Die Umsetzung kommt in drei Pull Requests:

| PR  | Teile                                                                                                                                 | Stand     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| A   | M1 Look, M7 Ansichts-Tabs, M8 Kontextmenü                                                                                             | dieser PR |
| B   | M2 Menüleiste in zwei Zeilen, M3 Eigenschaftenleiste mit Piktogramm, M5 Statusleiste mit Minimal- und Vollmodus                       | offen     |
| C   | M4 Werkzeugdock (frei verschiebbar, links senkrecht, Animation), M6 Navigator mit Abbildern und Layoutbuch, Transparenzpause darunter | offen     |

## M1 Look

- **Eine Glasstufe:** `.glass-panel`, `.glass-panel-strong` und `.command-glass` sind kühles Weiß (`rgb(248 251 253)`) mit 72, 84 bzw. 88 % Deckung und 20 px Unschärfe. Dazu kommen ein weißer Rand und eine feine Haarlinie (`rgb(14 40 60 / 7 %)`). Der weiche Schatten fällt nach unten.
- **Hintergrund:** Die Zeichenfläche (`--workspace`) und der Rahmen (`.cad-shell`) sind fast weiß, der Verlauf ist entfallen.
- **Linienraster:** Das Raster im Grundriss (Schalter „Raster“) hat feine Linien in jedem Schritt und eine kräftigere Linie in jedem fünften Schritt. Es hängt am Nullpunkt und wandert mit. Die Farben sind `--grid-minor` und `--grid-major`, das Raster geht nicht in den PDF-Export.
- **Akzent Petrol `#0B6E78`:**
  - Es gibt ihn als `--akzent` und als weiche Fläche `--akzent-weich` mit 12 %.
  - Er ist der Fokusring (`--ring`) und die neue Vorgabe für aktive Piktogramme im hellen Design. Vorher war das `#0E9AA0`. Eine selbst gewählte Farbe bleibt erhalten.
  - Auf Weiß hat Petrol rund 5,9 : 1 Kontrast.
- **Schrift etwa 1 px kleiner:** Die Wurzelgröße ist 15 statt 16 px. Alles, was in `rem` angegeben ist, schrumpft dadurch um gut 6 %, also Schrift, Abstände und Knöpfe. Feste Pixelgrößen wie `text-[11px]` bleiben gleich.
- **Radien:** `--radius` ist 10 statt 8 px.
- **Schriftarten:** Es bleiben DM Sans und Inter, beide waren schon eingebunden. Es wird keine neue Schrift geladen.

## M7 Ansichts-Tabs

Die Tab-Leiste oben mittig ist eine Glas-Pille mit 11 px Radius. Der offene Tab ist ein weißer Chip mit leichtem Schatten, die anderen sind gedämpft. Schließen, „+“ und Teilen per Rechtsklick sind unverändert.

## M8 Kontextmenü

- In der Titelzeile steht vor dem Namen das Piktogramm des Bauteils unter dem Zeiger. Es ist dasselbe wie in der Werkzeugleiste, Objekte nehmen das der Bibliothek. Bei mehreren gewählten Elementen und auf der leeren Zeichenfläche steht kein Piktogramm.
- Jeder Eintrag hat ein feines Liniensymbol:

  | Eintrag                 | Symbol             |
  | ----------------------- | ------------------ |
  | Bewegen                 | Kreuzpfeil         |
  | Drehen                  | Drehpfeil          |
  | Spiegeln                | Spiegelachse       |
  | Ausschneiden            | Schere             |
  | Kopieren                | Kopie              |
  | Einfügen                | Klemmbrett         |
  | Löschen                 | Papierkorb         |
  | Pipette                 | Pipette            |
  | Ähnliche auswählen      | Lupe               |
  | Werkzeugeinstellungen   | Regler             |
  | Trimmen                 | Zuschnitt          |
  | Trimmung aufheben       | gelöste Verbindung |
  | Darstellungsreihenfolge | Ebenen             |

  Einträge ohne Symbol halten die Spalte frei, damit die Texte bündig bleiben.

- Hover und Fokus sind in `--akzent-weich` hinterlegt, Menü und Untermenü haben 12 px Radius.

## Nachweis

- **Browser (1440 × 900):**
  - Die Glasflächen haben `rgba(248, 251, 253, 0.84)`, die Wurzelschrift ist 15 px, der offene Tab ist weiß.
  - Das Rastermuster hat zwei Linien, fein und kräftig.
  - Das Kontextmenü auf einer Wand zeigt „Wand“ mit Wand-Piktogramm und alle 13 Symbole.
  - In der Konsole stehen keine Fehler.
- **Nicht im Browser geprüft:** das dunkle Design, weil es keinen Schalter dafür in der Oberfläche gibt, und die Darstellung auf kleinen Bildschirmen.
