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
- **Grenzen:** höchstens 50 000 Linien und 5000 Texte. Eine größere Zeichnung wird abgelehnt, nicht stillschweigend gekürzt.

Tests: `src/interop/dxf/parse.test.ts` (Einheit, Ebenen, Farben, Strichstärke; Bögen, Bulge, Kreis mit Spiegelung, Ellipse, Spline; Blöcke, Raster-Einfügung, Bemaßung; Texte mit Codes und Ausrichtung; Ablehnungen), `src/application/references/dxf-import.test.ts` (Ebene, Maße in Metern, Texte, Speichern und Laden, Ausblenden in Abbildern, freier Ebenenname, Grenzen, Teilen langer Pfade).

## Stand

D0 und D1 umgesetzt (PR 1). Offen: D2 (das Werkzeug Bildunterlage nimmt `.dxf` an, Vorschau mit Einheit, Größe und Anzahl, Setzen per Klick), D3 (Browser-Abnahme, Doku).
