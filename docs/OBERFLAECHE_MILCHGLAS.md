# Oberfläche Milchglas

Der Entwurf „Variante B“ aus dem Design-Canvas (09.11.2026) wird Schritt für Schritt in die App übernommen. Ziel: hell, schlicht, weiß, eine einzige Glasstufe, ein Akzent.

Die Umsetzung kommt in drei Pull Requests:

| PR  | Teile                                                                                                                                 | Stand     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| A   | M1 Look, M7 Ansichts-Tabs, M8 Kontextmenü                                                                                             | PR708     |
| B   | M2 Menüleiste in zwei Zeilen, M3 Eigenschaftenleiste mit Piktogramm, M5 Statusleiste mit Minimal- und Vollmodus                       | PR709     |
| C   | M4 Werkzeugdock (frei verschiebbar, links senkrecht, Animation), M6 Navigator mit Abbildern und Layoutbuch, Transparenzpause darunter | dieser PR |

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

## M2 Menüleiste in zwei Zeilen

- **Zeile 1:**
  - Logo, „NOVIKOV CAD“ und „BIM-Projekt · Geschoss“
  - die Menüs, jetzt deutsch: Datei, Bearbeiten, Ansicht, Einfügen, Ändern, Werkzeuge, Organisation
  - rechts Navigator, Einstellungen und Profil
- **Zeile 2 (Schnellzugriff):**
  - Rückgängig, Wiederherstellen, Speichern
  - der Ebenenumschalter mit allen bisherigen Knöpfen
  - Messen und Filter als Piktogramme
- **Rechts außen** stehen „Projekt öffnen“ und „IFC“.
  - Der Entwurf sah dafür keinen Platz vor.
  - Sie bleiben trotzdem Knöpfe, weil die Browser-Abnahme (`benchmarks/school-acceptance.tsx`) Speichern und IFC-Export über diese Knöpfe auslöst.
- Die Knöpfe sind 28 px groß. Hover ist Petrol-weich.
- Die Tooltips von Rückgängig, Speichern und Öffnen sind noch englisch, weil sie zugleich die Namen sind, die die Benchmarks suchen.

## M3 Eigenschaftenleiste

- Statt der Überschrift „Werkzeugeigenschaften“ steht links das Piktogramm des aktiven Werkzeugs in Petrol auf weichem Grund.
- Im Auswahlwerkzeug mit einem gewählten Element steht dessen Piktogramm, also Wand, Fenster usw.
- Die Überschrift bleibt für Screenreader erhalten.
- Die Feldreihenfolge aus PR707 ist unverändert.
- Piktogramme kommen aus `pictogramOf` (`rail-tools.ts`), das auch das Kontextmenü nutzt.

## M5 Statusleiste

- **Minimal:**
  - Ein 20 px hoher, leicht durchsichtiger Streifen zeigt Raster, Fang und Ortho als Punkte, die Zahl der gewählten Elemente und das Geschoss.
  - Ein voller Punkt bedeutet an, ein Ring bedeutet aus.
- **Ausgefahren:**
  - Ruht der Zeiger 0,5 s auf dem Streifen, wächst er auf 30 px. Dann zeigt er die volle Leiste: Wiederherstellung, Zoom, Raster, Rasterengine, Rasterfang, Ortho, Auswahl, Geschoss.
  - Er wächst nach oben über die Zeichenfläche. Das Layout behält 20 px, die Zeichenfläche springt also nicht.
- **Einklappen:**
  - Sie klappt 0,25 s nach dem Verlassen wieder ein.
  - Sie bleibt offen, solange der Fokus in ihr liegt, etwa bei offenem Rastermenü.
  - Mit der Tastatur fährt sie sofort aus.
- „Grid“ heißt jetzt „Raster“, „selected“ heißt „ausgewählt“.

## M4 Werkzeugdock

- Die Werkzeugleiste hat oben (senkrecht) bzw. links (waagerecht) einen **Griff**.
- **Ziehen:**
  - Links ablegen: Liegt die linke Kante beim Loslassen weniger als 96 px vom Rand der Zeichenfläche entfernt, steht die Leiste wie bisher **senkrecht** am linken Rand und schiebt die Zeichnung zur Seite.
  - Überall sonst schwebt sie als **waagerechte** Leiste über der Zeichnung. Sie hält sich dabei an Zeichenfläche und Navigator, und die Zeichnung nutzt dann die volle Breite.
  - Schon während des Ziehens springt die Leiste in die passende Ausrichtung.
- **Animation:** Beim Umklappen gleiten alle Knöpfe in 0,36 s von der alten an die neue Stelle, leicht nacheinander, und die Glasfläche ändert weich ihre Größe (`dock-flip.ts`). Bei „Bewegung reduzieren“ im System entfällt die Animation.
- **Tastatur:** Auf dem Griff verschieben die Pfeiltasten um 24 px, mit Umschalt um 96 px. Aus der senkrechten Lage führt „Pfeil rechts“ heraus, „Pfeil links“ an der Zonengrenze legt sie wieder senkrecht.
- **Speicher:** Die Lage wird pro Rechner gespeichert (`novikov.toolDock`), nicht im Projekt. Sie wird erst nach dem Laden gelesen, weil die Seite zuerst auf dem Server entsteht. Wird das Fenster kleiner, rückt eine schwebende Leiste wieder hinein.
- Gruppen (3D, 2D, DOK) und „Werkzeugleiste anpassen“ bleiben erhalten. Waagerecht stehen die Gruppenkürzel als schmale Trenner, und Tooltips erscheinen oben.
- Das aktive Werkzeug ist Petrol auf weichem Grund, mit einer Markierung links bzw. unten.
- Logik und Grenzen: `tool-dock.ts` mit Test (`tool-dock.test.ts`).

## M6 Navigator

- Die Reiter Gebäudestruktur, Abbilder und **Layoutbuch** sind eine Pille wie die Ansichts-Tabs. „Layoutbuch“ war vorher „Layouts“, der Tooltip nennt den alten Namen.
- Die Kopfzeile ist deutsch: „Projektbrowser“.
- **Abbilder:** Jedes Abbild zeigt das Piktogramm seiner Art aus dem Paket (Grundriss, Schnitt, Ansicht). Beim offenen Abbild ist es aktiv. Ordner behalten das Ordnersymbol.
- **Gebäudestruktur** hatte schon Paket-Piktogramme. Das Layoutbuch behält seine Symbole für Layout, Masterlayout und Plankopf, weil das Paket dafür keine hat.
- Die **Transparenzpause** sitzt wie im Code unter dem Navigator (`TracingPanel`). Sie hat jetzt dieselbe Glasstufe.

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

## Nachweis Teil C

- **Browser (1440 × 900):**
  - Die Leiste am Griff in die Zeichenfläche gezogen: Sie wird waagerecht (961 × 45 px), und die Zeichenfläche verliert ihren linken Rand.
  - Sie endet vor dem Navigator (rechter Rand bei 1088 px, Navigator ab 1104 px).
  - Nach dem Neuladen steht sie an derselben Stelle.
  - Zurück an den linken Rand gezogen: Sie wird senkrecht, und die Animation lief (Startgröße 961 × 45 px, Übergang 360 ms, danach aufgeräumt).
  - Navigator: Der Reiter „Abbilder“ ist ein weißer Chip. Ein Test-Abbild zeigte das Grundriss-Piktogramm und wurde danach wieder rückgängig gemacht.
- **Tests:** 1800, davon 4 neu für das Dock.
- **Nicht geprüft:** Ziehen mit dem Finger auf einem Tablet und die Browser-Benchmarks. In `school-acceptance` heißt der Reiter jetzt „Layoutbuch“.

## Nachweis Teil B

- **Browser (1440 × 900):**
  - Die Kopfleiste hat zwei Zeilen und deutsche Menüs.
  - In der Eigenschaftenleiste steht das Wand-Piktogramm bei gewählter Wand.
  - Statusleiste: Sie misst 18,75 px (20 px bei 15 px Wurzelschrift). Nach 0,3 s Hover ist sie noch minimal, nach 0,9 s ist sie 30 px hoch, 0,6 s nach dem Verlassen ist sie wieder minimal.
  - In der Konsole stehen keine Fehler.
- **Nicht geprüft:** die Browser-Benchmarks (`school-acceptance` usw.). Ihre Knopfnamen sind unverändert.

## Nachweis Teil A

- **Browser (1440 × 900):**
  - Die Glasflächen haben `rgba(248, 251, 253, 0.84)`, die Wurzelschrift ist 15 px, der offene Tab ist weiß.
  - Das Rastermuster hat zwei Linien, fein und kräftig.
  - Das Kontextmenü auf einer Wand zeigt „Wand“ mit Wand-Piktogramm und alle 13 Symbole.
  - In der Konsole stehen keine Fehler.
- **Nicht im Browser geprüft:** das dunkle Design, weil es keinen Schalter dafür in der Oberfläche gibt, und die Darstellung auf kleinen Bildschirmen.
