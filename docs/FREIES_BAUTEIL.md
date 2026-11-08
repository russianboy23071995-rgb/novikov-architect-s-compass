# Freies Bauteil (L22 K4)

Ein **Freies Bauteil** ist ein fester 3D-Körper aus einer importierten IFC, für Bauteile, die es als eigene Art nicht gibt oder die sich nicht sicher umwandeln lassen: Treppen, Bauteilteile, Möbel, runde Wände, geneigte Dachflächen. Es verhält sich wie ein eigenes Element; nur seine Form wird nicht bearbeitet.

## Modell (Format 70)

`src/domain/elements/free-element/model.ts`, Liste `freeElements` im Geschoss:

- `name` (aus der Datei, z. B. „Treppe-003“), `ifcType` (z. B. `IfcStair`), Ebene.
- `position` (Grundrissmitte), `rotation` (Grad, gegen den Uhrzeigersinn), `baseOffset` (Fuß über dem Geschoss).
- `mesh`: die Dreiecke in eigenen Koordinaten (x, y um die Position, z ab dem Fuß), mit Teilen je Farbe. Wie bei der IFC-Referenz ein einmal geprüfter, eingefrorener Datenblock: Verschieben, Rückgängig, Kopieren und Speichern teilen ihn, statt ihn zu kopieren oder neu zu prüfen. Dateigröße und Rückgängig-Speicher zählen jeden Block einmal; der Text eines Geschosses wird ohne die Blöcke gemessen, damit eine Änderung nicht Megabytes neu umwandelt.
- Format 69 lädt unverändert. Auf Layouts und in Schriftfeldern sind Freie Bauteile wie alle Bauteile nicht erlaubt.

## Verhalten

- **Grundriss** (`plan-scene.ts`, `PlanSceneRun.tsx`): Schnitt auf Schnitthöhe (1 m über dem Geschoss) als Schnittlinie, dazu der Umriss von oben gestrichelt; ausgewählt blau gefüllt. Der Umriss ist die Klickfläche; Rahmenauswahl und Tab-Durchschalten wie bei Objekten.
- **3D** (`free-element-solid.ts`): die Dreiecke in den Farben der Datei, je Element und Geschosshöhe einmal berechnet; im 3D auswählbar.
- **Schnitt:** wie alle Körper geschnitten und in Ansicht gezeichnet. Kanten zeigt ein Freies Bauteil nur, wo seine Fläche um mehr als 20° knickt; gekrümmte Flächen (gewendelte Treppenunterseite) kommen als viele leicht geknickte Dreiecke und blieben sonst als Linienwirrwarr stehen.
- **Bewegen, Drehen, Kopieren, Löschen** über Kontextmenü und Tasten wie bei Objekten; die Mitte ist der Bezugspunkt. **Spiegeln** wird abgelehnt („Freie Bauteile lassen sich nicht spiegeln.“).
- **Ebene:** „Freie Bauteile“, beim ersten Import angelegt.
- **IFC-Export** (`writer.ts`): `IfcBuildingElementProxy` mit Name und IFC-Klasse, je Farbteil ein `IfcTriangulatedFaceSet` mit Oberflächenfarbe und Transparenz.

## Tests

`src/application/walls/free-element.test.ts`: Lage um die Mitte, Fuß, Ebene, Speichern und Laden mit genauer Dateigröße; Auswahl über den Umriss, Verschieben (Datenblock geteilt), Drehen um 90°, Löschen; 3D-Flächen mit Farbe und Höhen, Grundrissschnitt, IFC-Export als Proxy.

## Abnahme (08.11.2026)

Mit der Archicad-Datei des Nutzers: Treppe und Treppenlauf kommen als zwei Freie Bauteile ins EG. Treppe angeklickt: blau, Ebene „Freie Bauteile“, Schnittlinien der Stufen. Entf löscht, Rückgängig bringt zurück. „Bewegen“ aus dem Kontextmenü verschiebt um rund 2 m, Rückgängig zurück. Schnitt A-A durch die Treppe: Stufen, gewendelte Unterseite und Podest.

Nicht enthalten: Form bearbeiten, Spiegeln, Fangen an Ecken des Körpers, Eigenschaftenfenster, Mengen in Auswertungen.
