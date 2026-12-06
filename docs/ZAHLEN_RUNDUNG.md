# Zahlen und Rundung (ZR1–ZR4)

Stand: 04.12.2026, Nutzerauftrag vom selben Tag.

Die Einstellung steht unter **Zahnrad (Einstellungen) → Zahlen und Rundung**, ganz oben. Sie gilt für diesen Rechner und nicht für das Projekt. Sie bleibt nach dem Neustart erhalten (lokaler Speicher `novikov.numbers`).

## ZR1 – Längen beim Zeichnen runden

Zur Auswahl stehen **Aus** (Vorgabe, wie bisher), **1 mm**, **5 mm (Architektur)** und **1 cm**.

- Gerundet wird die **Länge vom letzten gesetzten Punkt** aus, die Richtung bleibt. Bei 5 mm wird aus 3,8837 m die Länge 3,885 m, auch bei einer schrägen Wand.
- **Exakt bleibt**, was der Fang an echter Geometrie findet: Ecke, Endpunkt, Mittelpunkt, Schnittpunkt sowie ein Rasterpunkt. Wer eine PDF-Innenecke trifft, bekommt die Ecke, keine gerundete Länge.
- **Gerundet wird** ein freier Punkt und ein Punkt auf einer Führung durch den letzten Punkt (waagerecht, senkrecht, Verlängerung, parallel, rechtwinklig, Shift-Richtung). Bei einer Führung zu einem anderen Punkt (z. B. „auf Höhe der Ecke dort“) bleibt der Punkt auf der Führung und wird nicht gerundet.
- **Getippte Längen** bleiben, wie sie eingegeben werden.
- **Wo:** in jedem Werkzeug des Grundrisses, das von einem gesetzten Punkt aus weiterzeichnet. Das sind Wand, Linie und Polylinie, Raum, Decke, Dach und Schraffur als Vieleck, Maßkette sowie Verschieben und Kopieren mit Basispunkt. Ein kürzerer Weg als ein halber Schritt wird nicht auf null gerundet.

Code: `src/application/snapping/length-rounding.ts` (`roundLengthFrom`, `lengthRoundable`, `roundSnapLength`), eingebunden in `resolveToolSnap` (`src/application/tools/snapping.ts`, Option `lengthStep`). Den Wert reicht `BimPlan.tsx` aus der Einstellung weiter.

## ZR2 – Längen anzeigen als

Zur Auswahl stehen **Meter, 3 Stellen** (3,885, Vorgabe), **Architektur** (3,88⁵: zwei Stellen, ein halber Zentimeter als hochgestellte 5) und **Zentimeter** (388,5).

- Die Einstellung gilt für die **Länge in der Eingabe beim Zeichnen** (Vorschlag „Länge m“) und die **Messstrecke** (Messen). Die Eingabe beim Zeichnen bleibt bei „Zentimeter“ in Metern, weil eine getippte Länge in Metern gelesen wird.
- **Neue Maßketten** ohne eigene Einheit im Werkzeug übernehmen das Format (Architektur → m/cm hochgestellte 5, Meter → Meter, Zentimeter → Zentimeter). Bestehende Maßketten behalten ihre Einheit.
- **Unverändert:** Eingabefelder der Eigenschaftenleiste zeigen den gespeicherten Wert als normale Zahl (z. B. 3.267 an einer gefangenen Ecke), damit er bearbeitbar und ehrlich bleibt. Flächen in m² behalten ihre 2 Stellen.

Code: `src/application/measurement/length-format.ts` (`formatLength`, `formatLengthWithUnit`, `dimensionUnitsFor`), Einstellung in `src/components/cad/number-settings.ts` und `useNumberSettings.ts`, Oberfläche in `CanvasDisplaySettings.tsx`. Tests: `src/application/snapping/length-rounding.test.ts`.

## ZR3 – Browser-Abnahme (04.12.2026)

- Eingestellt wurden 5 mm und Architektur. Der Wert steht im Speicher und bleibt nach dem Neuladen.
- Wand frei und schräg (356,5°) gezeichnet: Die Eingabe zeigte nur 5-mm-Schritte (2,10 · 2,27 · 2,48⁵ · 2,70⁵ …), die Wand hat danach genau 3,12 m.
- Wand frei begonnen und auf der Ecke einer bestehenden Wand beendet: 3,267 m, also exakt und nicht gerundet.
- Messen: „Messstrecke 1,78⁵ m“.
- Beide Testwände rückgängig gemacht, Einstellung zurückgesetzt.

## ZR4 – Fast rechte Winkel fangen (06.12.2026, WoFlV-Aufgabe W1)

Auftrag aus der WoFlV-App: Wände werden manchmal mit 89,99° statt 90° gezeichnet. Daraus entstehen Splitter-Teilflächen und Versätze von Millimetern (docs/WOFLV_SCHNITTSTELLE.md, W1–W3).

- **Einstellung:** „Fast rechte Winkel fangen“ mit **Aus**, **± 0,05°**, **± 0,1°** (Vorgabe) und **± 0,5°**. Sie steht in derselben Gruppe und im selben Speicher (`rightAngle`).
- **Wirkung:** Liegt ein frei gesetzter Punkt innerhalb der Toleranz bei 0°, 90°, 180° oder 270°, dreht er sich um den letzten Punkt auf den exakten Winkel. Die Länge bleibt, ZR1 rundet sie danach wie bisher.
  - Bezug sind die vorige Wand oder Linie des Zuges, die erste des Zuges und die Achsen des Plans.
  - Ein gefangener Punkt (Ecke, End-, Mittel-, Schnittpunkt, Hilfslinie) bleibt exakt und hat Vorrang.
  - Eine bewusst schräge Wand (87°) liegt außerhalb jeder Toleranz und bleibt.
- Code: `src/application/snapping/right-angle.ts` mit Tests; angewendet in `resolveToolSnap`.
- **Abnahme im Browser (06.12.2026):** Fang aus, Raum per Polygon 1 Pixel schräg gezeichnet (etwa 0,11°).
  - Mit ± 0,5° ergab das ein Rechteck („1,1704 * 4,6712“).
  - Mit „Aus“ entstand ein Dreieck „0,0103 * 4,6712 / 2“ als eigene Teilfläche.
  - Fotos in `Claude_Ablage_Code/NOVIKOV-Winkel-Abnahme-2026-12-06`. Danach rückgängig gemacht, Einstellung auf ± 0,1° zurück.

## Nicht enthalten

- Winkel auf Stufen runden (z. B. auf 0,5° oder 15°); ZR4 fängt nur fast rechte Winkel.
- Schon gezeichnete Elemente nachträglich runden.
- Rundung beim Ziehen von Griffpunkten (Direktbearbeitung) und im 3D-Fenster: Beide haben einen eigenen Fang.
