# Seite strecken mit Shift: bündig an Ecke oder Linie (KS1)

Stand: 05.12.2026, Nutzerauftrag vom 04.12.2026.

Beim **Strecken einer Konturseite** (Pfeil an einer Seite einer Schraffur oder eines anderen geschlossenen Umrisses) wandert die Seite parallel, senkrecht zu sich selbst. Bisher rastete sie nur an Punkten ein, die genau auf dieser Bewegungsachse liegen.

## Neu: Shift halten

- **Shift + Ecke/Endpunkt:** Die Seite fängt eine Ecke oder einen Endpunkt in der Nähe des Mauszeigers, auch wenn der Punkt **nicht** auf der Achse liegt. Die Seite wird so weit verschoben, dass sie mit dem Punkt **bündig** ist (Projektion auf die Bewegungsachse). Beispiel: Die rechte Seite einer Schraffur endet genau auf Höhe des Wandendes.
- **Shift + Linie:** Liegt eine Linie oder Kante **parallel** zur gezogenen Seite (Abweichung unter 1°) in Fangweite, wird die Seite bündig auf diese Linie gesetzt. Schräge Linien werden dafür nicht verwendet.
- Ein Punkt hat Vorrang vor einer Linie.
- Die Fangmarke heißt **„Bündig“**, eine gestrichelte Führung zeigt zum gefangenen Punkt.
- Ohne Shift bleibt alles wie bisher. Die Grenze, dass die Seite nicht über die Gegenseite gezogen werden kann, gilt weiter.
- Der Hinweis in der Eingabe lautet: „Versatz senkrecht zur Seite · Shift: bündig an Ecke oder Linie“.

## Technik

- `src/application/direct-edit/flush-snap.ts` (`flushEdgeSnap`): Sie sucht den nächsten Punkt oder die nächste parallele Linie und projiziert das Ergebnis auf die Achse. Der Kandidat hat die Art `flush`.
- `src/application/direct-edit/snapping.ts` (`resolveEditSnap`): Sie nutzt den Bündig-Fang nur bei der Aktion `edge` und nur, wenn Shift gehalten wird (`context.angleOrigin`).
- Die Fangquelle (`src/application/tools/snapping.ts`) bietet dafür `nearPrimitives` an, also Punkte und Segmente in Fangweite (Typ in `src/constraints/snapping/engine.ts`).
- `BimPlan.tsx`: Der Bestätigungsklick und das Loslassen einer Bearbeitung lesen Shift jetzt wie die Vorschau, also aus Mausereignis **oder** Tastaturzustand. Damit übernimmt der Klick genau das, was die Vorschau zeigt.
- Tests: `src/application/direct-edit/flush-snap.test.ts`.

## Browser-Abnahme (05.12.2026)

- Rechte Seite einer Schraffur mit Shift an das Wandende gezogen: Die Marke zeigte „Bündig“. Danach war die rechte Kante der Schraffur pixelgenau gleich dem Wandende (1078,30 = 1078,30 px).
- Linke Seite mit Shift an eine senkrechte Linie gezogen: Die linke Kante lag pixelgenau auf der Linie (451,00 = 451,00 px).
- Die Testelemente wurden danach gelöscht.
- Grenze: Shift wurde im Test über ein synthetisches Tastaturereignis gehalten.
