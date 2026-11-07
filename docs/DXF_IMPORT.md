# DXF-Import (L23 Teil 3)

Eine DXF-Zeichnung wird als 2D-Linien und Texte ins Arbeitsgeschoss übernommen, auf eine eigene neue Ebene „DXF: Dateiname“. Über diese Ebene lässt sich der Import ausblenden oder löschen. Anders als PDF und Bild bleibt eine DXF Vektorgrafik: Die Linien lassen sich fangen, messen und bearbeiten.

**DWG wird nicht gelesen.** DWG ist ein geschlossenes Format. Lesen ginge nur mit einer Bibliothek: LibreDWG steht unter GPL, eingebunden müsste die App (bisher nicht veröffentlicht, ohne Lizenz) selbst unter GPL stehen; die Bibliothek der Open Design Alliance kostet Geld. Weg: die DWG im eigenen CAD-Programm als DXF speichern.

## D0 – Leser

`src/interop/dxf/parse.ts`, ohne neue Abhängigkeit. Liest ASCII-DXF der Versionen R12 bis 2018, nur den Modellbereich (Objekte im Papierbereich werden übergangen).

| DXF                                 | Übernahme                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------- |
| LINE                                | Linie                                                                                         |
| LWPOLYLINE, POLYLINE (2D)           | Polylinie; Bögen (Bulge) in Stücke von höchstens 5° zerlegt; geschlossene bleiben geschlossen |
| ARC, CIRCLE, ELLIPSE                | Polylinie, höchstens 5° je Stück                                                              |
| SPLINE                              | Polylinie, nach de Boor ausgewertet (auch rational); ohne gültige Knoten über die Fitpunkte   |
| TEXT, ATTRIB                        | Text mit Höhe, Drehung, Ausrichtung; `%%c` → Ø, `%%d` → °, `%%p` → ±                          |
| MTEXT                               | Text; Formatcodes entfernt, `\P` wird Zeilenumbruch, `\U+00B2` → ²                            |
| INSERT                              | Block aufgelöst: Einfügepunkt, Maßstab, Drehung, Raster (Spalten/Zeilen), bis 8 Ebenen tief   |
| DIMENSION                           | über ihren Block aufgelöst: Maßlinien und Maßzahl kommen als Linien und Text                  |
| HATCH, SOLID, IMAGE, 3D-Netze u. a. | übergangen und mit Anzahl gemeldet                                                            |

- **Einheit:** aus `$INSUNITS` (mm, cm, dm, m, km, Zoll, Fuß, Yard, Meile). Fehlt sie oder steht „ohne Einheit“, liefert der Leser `null`, die Einheit wählt dann der Nutzer (D2).
- **Farbe:** Farbnummer (ACI) des Objekts oder seiner Ebene, echte Farbe (Gruppencode 420) hat Vorrang. Farbe 7 (weiß/schwarz) wird schwarz, weil das Blatt weiß ist. Die Nummern 10–249 werden über das übliche Farbrad angenähert.
- **Strich:** Linienstärke (370) in mm, sonst 0,18 mm; Linientypen wie DASHED, HIDDEN, CENTER oder „Strich“ werden gestrichelt.
- **Ebenen:** Objekte auf ausgeschalteten oder gefrorenen DXF-Ebenen werden übergangen und gezählt. Objekte auf Ebene 0 in einem Block nehmen die Ebene des Blocks an.
- **Spiegelung:** Extrusion (0, 0, −1), wie sie gespiegelte Kreise und Bögen haben, wird berücksichtigt.
- **Schutz:** Binär-DXF wird mit Hinweis abgelehnt; nach dem Auflösen der Blöcke höchstens 200 000 Objekte (gegen sich selbst aufblähende Blöcke).

## D1 – Übernahme

`importDxfContent` in `src/application/references/dxf-import.ts`:

- Eine neue Ebene „DXF: Dateiname“, bei Namensgleichheit „(2)“, „(3)“ usw. Wie jede neue Ebene ist sie in den vorhandenen Abbildern ausgeblendet: Auf Layouts und im PDF erscheint der Import erst, wenn man ihn im Abbild einschaltet (wie Bildunterlagen, `docs/BILDUNTERLAGE.md`, B6).
- Umrechnung in Meter mit der Einheit; ein Punkt der Zeichnung (`from`) landet auf einem Modellpunkt (`to`).
- Geschlossene Pfade bekommen den Anfangspunkt als Endpunkt (wie die eigenen geschlossenen Polylinien). Pfade über 10 000 Punkte werden in aneinander anschließende Stücke geteilt.
- Stiftbreite auf 0,05–2 mm begrenzt; Texthöhe im Modell in Metern.
- **Grenzen:** höchstens 100 000 Linien und 5000 Texte (siehe D2, Geschwindigkeit). Eine größere Zeichnung wird abgelehnt, nicht stillschweigend gekürzt.

Tests: `src/interop/dxf/parse.test.ts` (Einheit, Ebenen, Farben, Strichstärke; Bögen, Bulge, Kreis mit Spiegelung, Ellipse, Spline; Blöcke, Raster-Einfügung, Bemaßung; Texte mit Codes und Ausrichtung; Ablehnungen), `src/application/references/dxf-import.test.ts` (Ebene, Maße in Metern, Texte, Speichern und Laden, Ausblenden in Abbildern, freier Ebenenname, Grenzen, Teilen langer Pfade).

## D2 – Werkzeug

Das Werkzeug **Bildunterlage** nimmt auch `.dxf` an („Bild, PDF oder DXF wählen…“). Nach der Wahl zeigt die Werkzeugleiste statt der Bildfelder:

- **Einheit der DXF:** mm, cm, dm, m, Zoll, Fuß. Vorgewählt ist die Einheit der Datei („aus der Datei“); nennt die Datei keine, steht mm da und der Hinweis „Datei nennt keine Einheit“. Die Größe rechnet sich beim Umstellen sofort um.
- **Koordinaten der DXF behalten:** Aus: Ein Klick setzt die obere linke Ecke der Zeichnung. Ein: Der Nullpunkt der DXF liegt auf dem Nullpunkt des Modells, der Klick übernimmt nur.
- **Übersicht:** Dateiname, Anzahl Linien, Texte und DXF-Ebenen, Größe in Metern, übergangene Objekte mit Anzahl (z. B. „HATCH 1“).
- **Vorschau beim Zielen:** der Rahmen der Zeichnung und ihre ersten 1500 Pfade; erst der Klick übernimmt alles.
- Der Import ist ein Schritt: Einmal Rückgängig entfernt Ebene, Linien und Texte zusammen. Die Meldung danach nennt Linien, Texte und Ebene.

Code: `src/components/cad/useDxfImport.ts`, `DxfToolFields` in `UnderlayToolFields.tsx`, eingebunden in `useImageImport.ts` und `CadWorkspace.tsx`.

### Geschwindigkeit

Der Plan zeichnet Linien gebündelt (seit 07.11.2026, `PlanSceneRun.tsx`, `src/rendering/viewport/line-bundle.ts`):

- **Blöcke zu 256 Linien.** Aufeinanderfolgende Linien gleicher Darstellung (Farbe, Stiftbreite, gestrichelt oder nicht) sind ein Pfad aus Teilpfaden. Die Zeichenreihenfolge bleibt; ein Strichmuster beginnt wie bisher an jeder Linie neu. Linien mit eigenem Linienmuster (`LinePattern`) bleiben einzeln.
- **Zoom baut nichts neu.** Ein Block wird nur neu gezeichnet, wenn sich eine seiner Linien oder ihre Auswahl ändert; der Maßstab zählt nur bei Blöcken mit eigenem Linienmuster.
- **Auswahl über die Geometrie.** Je Block gibt es einen unsichtbaren Trefferstreifen (12 px wie bisher). Klick, Rechtsklick, doppelter Rechtsklick (Übernehmen) und die Zielwahl finden die nächstgelegene Linie des Blocks (`nearestLine`). Eine ausgewählte Linie hat weiter ihre Hervorhebung und einen eigenen Knopf „Select line …“ mit `aria-pressed`. Rahmenauswahl, Tab-Durchschalten und Fang rechnen mit den Modelldaten und sind unverändert.
- **Einschränkung:** Nicht ausgewählte Linien sind nicht mehr einzeln per Tabulator erreichbar (vorher ein Tastaturstopp je Linie).

Mitbehoben, weil jede Modelländerung mit vielen Linien langsam war: Der Musterabgleich nach jeder Änderung prüft einen schon geprüften, unveränderlichen Projektstand nicht erneut und zählt die Bytes unveränderter Geschosse nicht neu (gemeinsamer Cache `ownedStoreyBytes`); die Ansicht berechnet die Planausdehnung nur noch beim ersten Anzeigen.

Gemessen im Browser (Vite-Dev-Server, Werkzeug Bildunterlage, DXF voller kurzer LINE-Objekte, Zeit bis zum zweiten Bildaufbau):

| Linien  | Zoomschritt vorher | Zoomschritt jetzt | Wand löschen / Rückgängig jetzt          |
| ------- | ------------------ | ----------------- | ---------------------------------------- |
| 0       | 13 ms              | 7 ms              | 100 ms / 45 ms                           |
| 20 000  | 950 ms             | 12 ms             | 190 ms / 135 ms (vorher 380 ms / 320 ms) |
| 40 000  | 2 s                | 17 ms             | 270 ms / 170 ms                          |
| 100 000 | –                  | 35 ms             | 570 ms / 300 ms                          |

Wechseln Farbe oder Strichart von Linie zu Linie, werden die Bündel kleiner: 20 000 Linien mit Rot alle 5 und Strich alle 7 Linien ergeben rund 11 000 Pfade und 50 ms je Zoomschritt. Messungen nur im sichtbaren Browser-Tab; ein Tab im Hintergrund wird gedrosselt und misst Sekunden.

Was bei Änderungen noch mit der Linienzahl wächst, ist die Übernahme ins Modell (Löschen, Prüfen, Rückgängig-Verlauf), nicht der Plan. Deshalb:

- ab 20 000 Linien die Warnung „Viele Linien: Bearbeiten wird langsamer (100 000 Linien ≈ 0,5 s je Änderung)“,
- über 100 000 Linien „Zu viele Linien für den Plan“, der Import wird abgelehnt.

Ein Bogen oder Kreis zählt als eine Linie (Polylinie).

## D3 – Browser-Abnahme

- Selbst erzeugte DXF in mm mit Ebenen „Wände“ (rot, 0,5 mm), „Achsen“ (blau, DASHED), Kreis, Block „TUER“ mit Bogen als INSERT, Bemaßung über Block `*D1`, TEXT mit `%%d`, eine HATCH. Übersicht: „6 Linien · 2 Texte · 5 DXF-Ebenen · 10,00 × 8,00 m · übergangen: HATCH 1“, Einheit „mm (aus der Datei)“.
- Gesetzt per Klick: Kreis 1,2 m Durchmesser, Wand 1 m unter der Klickecke (die Achse ragt 1 m über die Wand), Achse bei 5 m; Wände rot, Achse blau gestrichelt, Tür mit Bogen, Maßlinie mit „10,00“, Text „Wohnen 60 m°“. Alle Linien auf Ebene „DXF: grundriss.dxf“.
- Rückgängig entfernt alles, Wiederherstellen bringt es zurück.
- 40 000 Linien ohne Einheit: in 0,23 s gelesen, „Datei nennt keine Einheit“, mm vorgewählt; übernommen, dann die Messung oben. Warnung und Ablehnung bei 10 000 und 25 000 Linien geprüft, bei 100 keine Warnung.

## Stand

L23 Teil 3 fertig (D0–D3). Nicht enthalten: DWG (siehe oben), binäre DXF, Schraffuren und Flächen aus der DXF (gezählt, nicht übernommen), DXF-Export, Drehen der DXF beim Setzen.
