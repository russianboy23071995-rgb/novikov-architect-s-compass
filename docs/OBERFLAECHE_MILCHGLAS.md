# Oberfläche Milchglas

Der Entwurf „Variante B“ aus dem Design-Canvas (09.11.2026) wird Schritt für Schritt in die App übernommen. Ziel: hell, schlicht, weiß, eine einzige Glasstufe, ein Akzent.

Die Umsetzung kommt in drei Pull Requests:

| PR  | Teile                                                                                                                                 | Stand |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| A   | M1 Look, M7 Ansichts-Tabs, M8 Kontextmenü                                                                                             | PR708 |
| B   | M2 Menüleiste in zwei Zeilen, M3 Eigenschaftenleiste mit Piktogramm, M5 Statusleiste mit Minimal- und Vollmodus                       | PR709 |
| C   | M4 Werkzeugdock (frei verschiebbar, links senkrecht, Animation), M6 Navigator mit Abbildern und Layoutbuch, Transparenzpause darunter | PR710 |

## Variante 2 vollständig (V1–V10)

Nach Teil A bis C fehlte noch der Aufbau des Entwurfs. Der Nutzer wollte ihn vollständig („Go“, 09.11.2026), mit Inter und ohne „Teilen“. Öffnen und IFC sind ins Menü Datei gezogen.

| PR  | Teile                                                                             | Stand |
| --- | --------------------------------------------------------------------------------- | ----- |
| D   | V1 Aufbau, V2 Kopfleiste, V3 Eigenschaftenleiste, V7 Befehlsfeld, V8 Statusleiste | PR711 |
| E   | V4 Navigator, V5 Transparenzpause, V6 Dock, V9 Schrift und Farben                 | PR712 |

### V1 Aufbau

- Das ganze Fenster ist das Zeichenblatt. Der graue Rahmen und die eingerahmte Zeichenfläche sind entfallen.
- Kopfleiste, Eigenschaftenleiste, Werkzeugleiste, Navigator und Statusleiste schweben mit 16 px Abstand zum Fensterrand darüber.
- Die Maße stehen in `palette-layout.ts`:

  | Maß                 | Wert  |
  | ------------------- | ----- |
  | `CHROME_MARGIN`     | 16 px |
  | `HEADER_HEIGHT`     | 75 px |
  | `CHROME_TOP`        | 95 px |
  | `PROPERTIES_HEIGHT` | 44 px |
  | `STATUS_SPACE`      | 36 px |

- Die Zeichnung hält sich an die freie Fläche dazwischen. Das ist auch der Rahmen für „Einpassen“.

### V2 Kopfleiste

- Zeile 1:
  - die Wortmarke „NOVIKOV“ statt Logo-Bild und „NOVIKOV CAD“
  - daneben „BIM-Projekt · Geschoss“
  - die Menüs
  - rechts Navigator, Einstellungen und Profil
- Zeile 2 rechts: „x von y Ebenen sichtbar“ statt Öffnen und IFC.
  - Die beiden Befehle stehen jetzt im Menü Datei: „Projektdatei öffnen“ und „IFC exportieren“.
  - Die Browser-Abnahme `school-acceptance` öffnet dafür das Menü.
- „Teilen“ aus dem Entwurf fehlt bewusst, weil das Programm keine Teilen-Funktion hat.
- Radius 16 px, beide Zeilen 36 px hoch.

### V3 Eigenschaftenleiste

- 44 px hoch und 14 px rund. Sie endet vor dem Navigator.
- Die Beschriftung steht links neben dem Feld.
- Die Felder haben keinen Rahmen, sondern einen ruhigen grauen Grund. Beim Fokus werden sie weiß mit Petrol-Rand.
- Das gilt nur in der Leiste (Klasse `props-inline` in `styles.css`). Fenster und Dialoge behalten ihre Felder.

### V7 Befehlsfeld

- Es ist klein (240 px) und sitzt unten links in der freien Fläche. Steht das Dock links, rückt es mit.
- Sobald Text, eine Antwort, eine Vorschau oder ein Fehler da ist, wächst es auf bis zu 620 px.
- Das Logo ist entfallen. Der Absenden-Pfeil erscheint erst, wenn Text eingegeben ist. Enter sendet ebenfalls.
- Der Wiederherstellungshinweis beim Start sitzt darüber.

### V8 Statusleiste

- Sie schwebt 16 px vom Rand und 8 px über der Unterkante.
- Der Minimalstreifen hat rechts einen kleinen Pfeil nach oben. Das Ausfahren nach 0,5 s bleibt.

### V4 Navigator

- Er ist schmal: 220 px statt 320 px. Ziehen am linken Rand macht ihn breiter, mindestens 180 px.
  - Die gespeicherte Breite hat einen neuen Schlüssel (`novikov.navigator.width.v2`), damit die alte 320-px-Breite nicht bleibt.
- Es gibt keine Kopfzeile mehr. Oben stehen die Reiter **Gebäude · Abbilder · Layoutbuch**, daneben der Knopf zum Schließen.
  - Die Tooltips nennen die vollen Namen.
- Die oberste Ebene (Gebäudestruktur, Schnitte, Ansichten) erscheint als kleine Überschrift in Großbuchstaben. Ein Klick wählt wie bisher aus, der Pfeil rechts klappt zu.
- Die Zeilen sind 28 px hoch, mit Piktogramm und Namen.
  - Bei Geschossen steht rechts die Höhe, z. B. ±0,00 oder +3,00 (`resolveStoreyLevels`).
  - Die aktive Zeile ist Petrol auf weichem Grund.
- Der Balken „Model elements“ ist entfallen, wie im Entwurf.

### V5 Transparenzpause

Die Transparenzpause ist eine eigene Glaskarte mit 16 px Radius unter dem Navigator. Der Kopf zeigt das Kästchen, das Pausen-Piktogramm (zwei versetzte Blätter) und den Titel. Der Inhalt ist unverändert.

### V6 Werkzeugdock

- Die Knöpfe sind 40 × 40 px mit 11 px Radius, die Leiste ist 52 px breit bzw. hoch.
- Die Gruppen sind nur noch durch feine Linien getrennt. Die Namen 3D, 2D und DOK stehen weiter im Tooltip und als Screenreader-Name.

### V9 Schrift und Farben

- Die Schrift ist überall **Inter**.
  - Die Stärke 400 kommt neu von Google Fonts dazu. Der Nutzer hat das mit „Go“ freigegeben.
  - DM Sans bleibt als Ersatz.
- Haupttext `#0B1B26`, Nebentext und Beschriftungen `#4A5C69`.
  - Das ersetzt die Regel UI1 vom 02.11.2026 („Beschriftungen schwarz“), weil der Nutzer den Entwurf vollständig wollte.
- **Zeichnungen bleiben unverändert:** Schnittfüllungen, Höhenkoten, Schnittlinien und Drehhilfen nehmen `--zeichnung-ink`, das alte Schwarz.
  - Sonst wären die Wände im Grundriss mit der neuen Nebentextfarbe heller geworden. Das ist bei der Abnahme aufgefallen und behoben.

## Symbole, Dock, Eigenschaftenleiste (P1–P4)

Der Nutzer verglich die App am Abend des 09.11.2026 mit dem Entwurf und wollte die Piktogramme des Entwurfs, dazu den Dock-Look und eine aufgeräumte Eigenschaftenleiste („Go“, mit Umschalter zurück aufs Paket).

| PR  | Teile                                                           | Stand |
| --- | --------------------------------------------------------------- | ----- |
| F   | P1 Werkzeug-Piktogramme, P2 Navigator-Piktogramme, P3 Dock-Look | PR713 |
| G   | P4 Eigenschaftenleiste aufräumen                                | PR714 |

### P1 Werkzeug-Piktogramme

- **Liniensymbole wie im Entwurf:**
  - ein Pfad auf dem 24-px-Raster, Strich 1,6 (aktiv 1,9), runde Enden, keine Fläche
  - alle 22 Werkzeuge der Leiste und die Konstruktionen Kreis, Polygon und Rechteck, gesammelt in `line-pictograms.ts`
  - 14 Symbole stammen aus dem Entwurf. Die übrigen sind im selben Stil nachgezeichnet: Auswahl, Deckendurchbruch, Dachflächenfenster, Geländer, Gelände, Bibliothek, Bildunterlage, technische Zeichnung, Ansicht, Kreis, Polygon, Rechteck.
- `Pictogram.tsx` zeigt das Liniensymbol oder das Paket. Damit gilt der Stil überall gleich: Dock, Eigenschaftenleiste, Kontextmenü, Konstruktionen, Navigator.
- **Umschalter:** Darstellung → Piktogramme → „Stil: Linie (Entwurf Milchglas) / Paket (eigene Piktogramme)“.
  - Voreingestellt ist Linie. Die Wahl wird in diesem Browser gespeichert.
  - Technisch setzt sie `data-pikto-stil` auf das Dokument, CSS blendet die andere Art aus.

### P2 Navigator-Piktogramme

- **Geschosse:** Dach (über den Namen), Erdgeschoss (Höhe ±0), Untergeschoss (Höhe unter 0), sonst Obergeschoss.
- **Schnitte, Ansichten, Abbilder:** Liniensymbole.
- **Layoutbuch:** Blatt, Masterlayout und Plankopf als Liniensymbole. Ordner behalten das Ordnersymbol.
- **Paket-Stil:** Namen, die es nur als Linie gibt, nehmen dort ein Paket-Ersatzsymbol (`PACKAGE_FALLBACK`).

### P3 Dock-Look

- 18 px Radius, 6 px Innenabstand, 2 px Lücken
- Knöpfe 40 px ohne Rahmen. Hover ist ein leichtes Grau, aktiv eine weiche Petrol-Fläche mit Petrol-Symbol, ohne Seitenstrich.
- Symbole 21 px
- Trennlinien 26 px. Vor „Werkzeugleiste anpassen“ steht ebenfalls eine Linie statt eines Rahmens.

### P4 Eigenschaftenleiste aufgeräumt

- **Links:** das Piktogramm und der deutsche Name des Werkzeugs oder des gewählten Bauteils („Wand“, `kindName` in `rail-tools.ts`), danach eine Trennlinie. Dahinter folgen die Felder in der Reihenfolge von `docs/EIGENSCHAFTENLEISTE.md`.
- **Keine Doppelungen:** „Wandeigenschaften“ bzw. „Fenstereigenschaften“, die interne Kennung („wall-1“) und „Wand: …“ stehen nur noch für Screenreader in der Leiste.
- **Einheit hinter dem Feld:**
  - Aus „Wandhöhe (m) [2.8]“ wird „Wandhöhe [2.8] m“.
  - Das gilt für alle Werkzeuge und Bauteile auf einmal: `unit-label.ts` zieht die Einheit (m, cm, mm, °, %, m², m³, px, pt) aus der Beschriftung und gibt sie dem Feld als `data-unit` mit, das CSS hinter dem Feld zeigt.
  - Es beobachtet die Leiste, auch neu erscheinende Felder folgen. Die aria-Namen der Felder und alle Fenster und Dialoge bleiben unverändert.
- **Nicht gemacht:**
  - Kürzere Wörter („Höhe“ statt „Wandhöhe“): die Beschriftungen stammen aus rund 20 Feldsätzen und gelten auch in Fenstern.
  - Komma statt Punkt: Das ändert die Zahleneingabe in allen Feldern.
  - Länge als reine Anzeige rechts: In der App ist die Länge ein änderbares Feld, im Entwurf eine Anzeige. Sie bleibt ein Feld.

### P5 Feinschliff nach erneutem Abgleich (10.11.2026)

Beim erneuten Abgleich mit dem Entwurf hat der Nutzer auf drei Abweichungen hingewiesen. Die Ursachen:

- **Rahmen um die Werkzeugknöpfe:**
  - Ursache war die globale Regel `* { border-color }` in `styles.css`. Sie stand außerhalb der Ebenen und schlug deshalb `border-transparent`, um jeden Knopf erschien ein grauer 1-px-Rahmen.
  - Die Regel steht jetzt in `@layer base`, damit Utilities wieder gewinnen. Das wirkt in der ganzen App, auch bei Schaltern und Listen.
  - Die Dock-Knöpfe haben zusätzlich `border-0`.
- **Symbol nicht mittig:**
  - Ursache: Der Button gibt jedem SVG darin 16 px vor (`[&_svg]:size-4`). Das Liniensymbol schrumpfte dadurch auf 15 px und saß links oben in seinem 21-px-Feld.
  - Das Symbol hält seine Größe jetzt per Inline-Stil. Das Abzeichen in der Eigenschaftenleiste zentriert per Flex.
- **Radien der Navigator-Reiter:** Die Reiter sind jetzt 7 px rund (Pille 10 px minus 3 px Rand), die Ansichts-Tabs 8 px (11 minus 3). Die Formen sind dadurch gleichlaufend.
- **Rahmen um das ganze Fenster:** Die aktive Ansicht ist nur noch in der geteilten Ansicht markiert. Allein ist sie das ganze Blatt, ohne dunklen Rand.
- **Einheiten:** Die Einheit hinter dem Feld greift jetzt auch nach einem vollen Neuladen. Die Leiste entsteht nach dem ersten Rendern, die Beobachtung hängt sich nun an das jeweils aktuelle Element.

## OD1 On-Demand-Menü nur mit Symbolen (10.11.2026)

Das On-Demand-Menü (`DemandMenu.tsx`, „Elementmenü“) öffnet sich beim Anklicken eines Elements. Es ist nicht das Rechtsklickmenü der Zeichenfläche (`CanvasContextMenu.tsx`).

- **Vorlage:** Die Symbole stammen aus dem Design-Canvas „On-Demand-Menü Milchglas“. Der Nutzer wollte nur die Symbole übernehmen, ohne Gruppenüberschriften und Fußzeile, damit das Menü so klein wie möglich bleibt.
- **Befehle:**
  - 30-px-Knöpfe mit 18-px-Liniensymbolen in einem Raster aus fünf Spalten
  - Hover und Fokus in Petrol-weich, Löschen in Rot
  - Pfade in `demand-icons.ts`
  - Reihenfolge und Bedingungen sind unverändert: welcher Befehl bei welchem Element, Punkt oder welcher Seite erscheint.
- **Name:**
  - Der Befehlsname bleibt als Tooltip (`title`) und als Name für Screenreader (`aria-label`) erhalten.
  - Die Browser-Benchmarks finden die Befehle über diesen Namen. `school-acceptance` sucht jetzt Text oder Namen.
- **Griff:**
  - Er ist nur noch ein schmaler Punktstreifen.
  - Der Titel („Wand · Punkt 2“) steht im Tooltip und für Screenreader.
  - Verschieben per Ziehen und Pfeiltasten sowie zurücksetzen per Doppelklick funktionieren wie bisher.
- **Größe:** 164 × 86 px bei einer Wand mit 7 Befehlen. Vorher waren es 144 px Breite mit einer Zeile pro Befehl.
- **Kalibrierung:** Die Knöpfe der Referenz-Kalibrierung (`calibrationControls`) bleiben Text und stehen über den Symbolen.

## OD2 Einheitliche Reihenfolge, ohne „Referenzen auswählen“ (10.11.2026)

Wunsch des Nutzers: Bewegungen zuerst, dann Änderungen der Form, zuletzt Werkzeugeigenschaften und Löschen, für alle Bauteile gleich.

| Gruppe     | Befehle, sofern das Element sie hat                                                                                                                                                           |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Bewegen  | Auswahl bzw. Element frei bewegen · Ganze Kette verschieben (Maßkette) · Element entlang Achse bzw. Fenster/Tür entlang Wand · Element auf X-Achse · Element auf Y-Achse · Punkt frei bewegen |
| 2 Ändern   | Punkt in Flucht strecken · Seite strecken · Knicken · Kontur versetzen (Offset) · Punkt hinzufügen · Punkt entfernen · Maßlinie verschieben (Maßkette)                                        |
| 3 Weiteres | Werkzeugeigenschaften · Löschen                                                                                                                                                               |

- Jede Gruppe beginnt eine neue Reihe, dazwischen liegt eine Haarlinie. Leere Gruppen entfallen.
- **Welcher Befehl erscheint, ist unverändert.** Es gelten dieselben Bedingungen wie bisher: Punkt oder Seite gewählt, Öffnung, Decke und Dach im 3D, Gelände. Neu ist nur die Reihenfolge.
- **„Referenzen auswählen“ wird vorerst nicht angeboten.** Der Nutzer hat die Funktion nicht verstanden, sie hat nie verlässlich gewirkt, und an erster Stelle war sie im Weg. Der Code dahinter (`onReferences`, `ReferenceSelectionPanel`) bleibt bestehen. Die Prop wird weiter übergeben, nur nicht mehr angezeigt.
- Ohne Auswahl (früher „Fanghilfen“ mit nur diesem Befehl) erscheint das Menü nicht mehr.

## PL Prüflücken geschlossen (10.11.2026)

Nachgeprüft wurde, was nach PR708–PR717 offen war. Gefunden und behoben:

### PL1 Elementmenü bei Mehrfachauswahl

- Vorher standen zwei gleiche Bewegen-Symbole nebeneinander („Auswahl frei bewegen“ und „Element frei bewegen“). Dazu kamen Achse, X und Y, die nur auf das erste Element wirkten.
- Jetzt zeigt das Menü bei mehreren Elementen nur „Auswahl frei bewegen“, „Werkzeugeigenschaften“ und „Auswahl löschen“.
- Ist ein Punkt gewählt, steht „Punkt frei bewegen“ an erster Stelle (Wunsch aus OD2: zuerst die Punktbewegung).

### PL2 Menü unter 1280 px Breite

- Unter 1280 px blendet die Kopfleiste die Menüs aus. Das ≡-Symbol hatte keine Funktion, Öffnen, IFC-Export und DXF-Import waren dann nicht erreichbar.
- Jetzt öffnet ≡ dieselben Menüs als Untermenüs. Beide Wege nutzen eine gemeinsame Liste (`applicationMenus` in `TopToolbar.tsx`), damit sie nicht auseinanderlaufen.

### PL3 Abnahmeskript

- `benchmarks/school-acceptance.tsx` suchte die Geschosse noch über den alten Knopftext und den alten Kopftext „BIM Project · …“.
- Es wartete nicht, bis das Datei-Menü offen war. Deshalb scheiterten der IFC-Export und der IFC-Abgleich.
- Jetzt findet es die Geschosszeile über ihren Namen, prüft „BIM-Projekt · …“ und wartet auf den Menüpunkt.

### Kein Befund

- Die Eigenschaftenleiste schneidet nichts ab. Sie lässt sich seitlich scrollen (Mausrad, Ziehen, Verlauf am Rand), auch bei 768 px.
- Ein dunkles Design gibt es in der Oberfläche nicht, daher war nichts zu prüfen.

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

## Nachweis PL

- **school-acceptance (Schulmodell s, frisch):** 50 von 50 Schritten bestanden, keine Fehler in der Konsole.
  - Geschosswechsel, Wand, Fenster und Tür ändern, Tür in 3D ziehen, Z-Bewegung mit Undo/Redo, Speichern, IFC-Export (alle Wände, Fenster und Türen), Neu öffnen, Wiederherstellung.
  - Projektdatei und IFC sind nach der Wiederherstellung gleich.
  - Die Zeiten sind nicht verwertbar: Der Browserbereich war verdeckt und lief gebremst.
- **Elementmenü:** Komponente gerendert für Wand, Wand mit Punkt, Fenster, Tür, Decke mit Seite und mit Punkt, Maßkette und drei Elemente. Bei drei Elementen stehen nur noch „Auswahl frei bewegen“, „Werkzeugeigenschaften“ und „Auswahl löschen“ darin.
- **Browser (768 × 1024):** ≡ öffnet Datei, Bearbeiten, Ansicht, Einfügen, Ändern, Werkzeuge; Datei zeigt speichern, öffnen, IFC exportieren, Importieren, Wiederherstellung. Die Eigenschaftenleiste scrollt mit dem Mausrad (2521 px Inhalt in 506 px).
- **Tests:** 1803 bestanden.
- **Nicht geprüft:** Bedienung mit dem Finger auf dem Tablet.

## Nachweis P5

- **Browser (1440 × 900), per DOM gemessen:**
  - Dock-Knopf: Rand 0 px, Symbol 21 px, mittig (9,5 px Abstand in 40 px).
  - Abzeichen: Symbol 18 px, mittig (4,1 px in 26,3 px).
  - Navigator-Reiter: Radius 7 px.
  - Einheiten nach dem Neuladen: 4 Felder mit „m“ dahinter.
- **Tests:** 1803.

## Nachweis PR-G

- **Browser (1440 × 900):**
  - Gewählte Wand: „Wand | Ebene · Z-Versatz zum Geschoss [0] m · Höhenmodus · Wandhöhe [2.8] m · Länge [3] m · Stärke …“, ohne „Wandeigenschaften“ und ohne „wall-1“.
  - Wandwerkzeug: „Wand | Ebene · Wandhöhe [2.8] m · Wandstärke [0.36] m · Achslage · Körperversatz [0.18] m“, wie im Entwurf.
  - keine Konsolenfehler
- **Tests:** `unit-label.test.ts` (Einheiten, Fälle ohne Einheit). Insgesamt 1803 Tests.

## Nachweis PR-F

- **Browser (1440 × 900):**
  - Das Dock zeigt die Liniensymbole (21 px).
  - Der Navigator zeigt das Erdgeschoss-Symbol bei ±0,00.
  - Umschalten auf Paket blendet die Linie aus und das Paket ein, zurück ebenso.
  - Die Navigator-Reiter passen in die Breite.
- **Tests:** `pictograms.test.ts` prüft zusätzlich, dass jedes Werkzeug und jeder Navigator-Name ein Liniensymbol hat und jedes Ersatzsymbol im Paket existiert. `pictogram-settings.test.ts` prüft den Stil.

## Nachweis PR-E

- **Browser (1440 × 900):**
  - Inter 400 ist geladen (`document.fonts.check`).
  - Navigator: Reiter „Gebäude · Abbilder · Layoutbuch“ passen in die Breite, Geschosse zeigen +3,00 und ±0,00, Überschriften GEBÄUDESTRUKTUR, SCHNITTE und ANSICHTEN.
  - Dock-Knöpfe 40 px, Trenner ohne Text.
  - Die Wände sind wieder dunkel wie vorher.
  - Die Transparenzpause ist eine eigene Karte.
  - keine neuen Konsolenfehler
- **Nicht geprüft:** `school-acceptance`. Dort heißen die Reiter jetzt „Gebäude“ und „Layoutbuch“.

## Nachweis PR-D

- **Browser (1440 × 900):**
  - Zeichenfläche über das ganze Fenster mit der Wand in der Mitte
  - Kopfleiste schwebend, „16 von 16 Ebenen sichtbar“
  - Eigenschaftenleiste mit Beschriftungen links, endet vor dem Navigator
  - Befehlsfeld 225 px, beim Tippen 620 px
  - Menü Datei: speichern, öffnen, IFC exportieren, Importieren, Wiederherstellung
  - keine neuen Konsolenfehler
- **Nicht geprüft:** `school-acceptance` mit dem neuen Menüweg (der Menüpunkt öffnet im Browser per Klick sofort) und kleine Bildschirme.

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
