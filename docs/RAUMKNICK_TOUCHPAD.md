# Räume knicken und Touchpad-Navigation (RK1–RK3, TP1–TP3)

Stand: 06.12.2026, Nutzerauftrag vom selben Tag:

- Gezeichnete Raumflächen lassen sich nicht mehr knicken. Gewünscht ist das On-Demand-Menü wie bei anderen Elementen, mit einem Knick in einer Ecke oder in einer Linie.
- Auf dem MacBook soll Zwei-Finger-Wischen den Grundriss verschieben und Zwei-Finger-Zoomen sauber zoomen.

## RK1 – Raumseiten über den Wänden anklickbar

**Ursache:** Das On-Demand-Menü kannte „Knicken“ und „Seite strecken“ schon für Räume, aber nur nach einem Klick genau auf eine Raumseite (höchstens 6 Pixel daneben). Ein Raum, der mit „Klick in Raum zwischen Wänden“ entsteht, hat seine Seiten auf den Wandflächen. Dort traf jeder Klick die Wand.

**Neu:** Ist ein Raum gewählt, liegt über jeder seiner Seiten eine unsichtbare Klickfläche von 12 Pixel Breite, über den Wänden. Ein Klick darauf öffnet das Menü dieser Seite („Raum R-001 · Seite 1“) mit **Seite strecken** und **Knicken**.

- Gilt für jede gewählte geschlossene Kontur (Raum, Schraffur, Decke, Deckendurchbruch, Dach, geschlossene Linie).
- Die Eckgriffe und die Streckpfeile liegen weiter darüber.
- Code: `BimPlan.tsx`, Block „RK1“.

## RK2 – Ecke knicken

Neu im Punktmenü einer Ecke (Rechtsklick auf den Eckgriff; ein Linksklick verschiebt die Ecke wie bisher sofort): **Ecke knicken**.

- Die Ecke wird zur Stufe. Zwei neue Punkte liegen auf den beiden Seiten der Ecke, dort wo die Maus sich auf sie projiziert, und der Mauspunkt ist die neue Ecke dazwischen.
  - Innerhalb des Raums entsteht ein Rücksprung, außerhalb ein Vorsprung.
  - Auf einer Seite gesetzt entsteht ein einfacher Knick auf der anderen.
- Fang, Zahleneingabe (Winkel, Länge) und Rückgängig wie beim Knicken einer Seite.
- Ein Punkt, der die Kontur sich selbst schneiden ließe oder hinter dem Ende einer Seite liegt, wird abgelehnt.
- Code:
  - `kinkContourCorner` in `src/geometry/polygons/edit-edge.ts`
  - Aktion `corner` in `src/application/direct-edit/session.ts` und `contour.ts`
  - Menüeintrag und Piktogramm in `DemandMenu.tsx` und `demand-icons.ts`

## RK3 – Fläche

Raumliste, Raumstempel und WoFlV-Export rechnen nach jedem Knick sofort mit dem neuen Umriss. Es gibt keine eigene Logik dafür; das macht der vorhandene Umriss.

## TP1–TP3 – Touchpad

`wheelGesture` in `src/rendering/viewport/wheel-gesture.ts` entscheidet je Radereignis:

- **TP1 – Zwei-Finger-Wischen verschiebt** den Grundriss in alle Richtungen.
  - Erkannt wird ein Touchpad an einer waagerechten Bewegung, an Werten mit Nachkommastellen oder daran, dass Chromium dort für den alten Wert das Dreifache der Pixel meldet.
  - Ein Mausrad meldet 120 oder ein Vielfaches und zoomt weiter.
- **TP2 – Pinch zoomt fein:** Der Browser meldet Pinch als „Strg + Rad“ mit kleinen Werten. Diese zoomen jetzt etwa 1 % je Pixel um die Fingermitte. Strg + Mausrad zoomt wie bisher.
- **TP3 – Schnitt- und Ansichtszeichnung:** gleiche Regeln.

## Prüfung

- Tests:
  - `edit-edge.test.ts` (Ecke knicken: Rücksprung, Ecke 0, Vorsprung, Knick auf einer Seite, abgelehnte Punkte)
  - `wheel-gesture.test.ts` (Mausrad unter Windows und Mac, Wischen in beide Richtungen, Pinch, Strg + Mausrad)
- Insgesamt 2006 Tests.

**Browser-Abnahme (06.12.2026):** Fotos in `Claude_Ablage_Code/NOVIKOV-Raumknick-Abnahme-2026-12-06`. Danach rückgängig gemacht.

1. Drei Wände an eine bestehende Wand gezeichnet. Mit „Klick in Raum zwischen Wänden“ entstand R-001 (4,27 m²); das Menü zeigte nur Verschieben, Offset und Löschen.
2. Klick auf die linke Raumseite, genau auf der Wandfläche: „Raum R-001 · Seite 1“ mit **Seite strecken** und **Knicken**. Geknickt nach innen: 3,37 m².
3. Rechtsklick auf die Ecke oben rechts: „Raum R-001 · Punkt 5“ mit **Ecke knicken**. Punkt im Raum gesetzt: Rücksprung, 3,06 m².
4. Touchpad mit nachgestellten Radereignissen am Grundriss:
   - Wischen 40 px nach rechts: Ausschnitt 0,24 m verschoben, Maßstab gleich.
   - Wischen nach unten: senkrecht verschoben.
   - Pinch 6 px: 6 % gezoomt, Standardverhalten unterdrückt.
   - Mausrad 100: wie bisher gezoomt.

## Grenzen

- **Nicht auf einem Mac geprüft:** Die Ereignisse wurden im Browser nachgestellt. Wie es sich auf dem MacBook anfühlt, prüft der Nutzer.
- **Mäuse mit freilaufendem Rad** (z. B. Logitech MX) können feine Werte wie ein Touchpad senden und würden dann verschieben statt zoomen. Bei Bedarf kommt eine Einstellung dazu.
- **Shift + Mausrad** verschiebt jetzt waagerecht.
- **3D-Fenster:** Es behält seine Steuerung.
- **Schnittzeichnung:** In der Schnitt- und Ansichtszeichnung nicht im Browser geprüft, nur über dieselbe getestete Entscheidung.
