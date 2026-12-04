# Easter Egg: Ein kleines Universum (EE1)

Stand: 04.12.2026, Nutzerauftrag vom selben Tag.

Rechts unten in der Statusleiste sitzt ein kleiner, blasser **Stern** („Kleines Universum“). Er ist in der schmalen und in der aufgeklappten Leiste zu sehen. Ein Klick darauf startet im aktiven Grundriss Folgendes:

1. **Anheben (0,28 s):** Eine zufällige große Rasterkachel (fünf Rasterschritte, wie im Raster gezeichnet), die ganz im Sichtfeld liegt, hebt sich leicht an und wirft einen Schatten.
2. **Fallen (1 s):** Die Kachel fällt wie unter Schwerkraft nach unten aus dem Bild. Sie wird dabei schneller (quadratisch mit der Zeit), driftet etwas zur Seite und dreht sich um 8–18°.
3. **Universum:** In der Lücke ist ein Stück Weltall zu sehen: tiefblauer bis violetter Grund, blaue, violette und rosa Nebel, ein Band der Milchstraße mit dichteren Sternen und funkelnde Sterne in Weiß, Hellblau, Flieder und Warmweiß. Einige helle Sterne leuchten. Der Rand der Lücke ist innen abgeschattet und wirkt dadurch tief.
4. **Schließen (ab 3,3 s, 0,8 s lang):** Eine neue Kachel wächst weich aus 90 % auf 100 % und blendet dabei ein. Nach etwa 4,2 s ist alles wie vorher.

- **Ohne Bewegung:** Ist im System „Bewegung reduzieren“ eingestellt, fällt und dreht sich nichts. Die Kachel blendet aus, das Universum ist zu sehen, die Sterne stehen still, und die Kachel blendet wieder ein.
- **Ohne Wirkung auf das Modell:** Die Kachel ist nur eine Überlagerung über dem Grundriss. Auswahl, Modell und Rückgängig bleiben unberührt, Klicks gehen durch sie hindurch. Ein weiterer Klick, solange die Kachel offen ist, wird übergangen.
- **Wo:** nur im aktiven Grundriss, nicht in 3D und nicht im Layout. Ist das Raster ausgeblendet, fällt eine weiße Kachel ohne Linien. Liegen Bauteile auf der Kachel, verdeckt die Lücke sie für diese Sekunden. Ist eine Kachel größer als das Sichtfeld, fällt die Kachel unter der Bildmitte.

Code: Stern in `src/components/cad/StatusBar.tsx`, Ereignis `novikov:universum`, Animation in `src/components/cad/UniverseEgg.tsx` (Web Animations), Wahl der Kachel in `src/components/cad/universe-tile.ts`, Farben in `src/styles.css` (`.universe-hole`, `.universe-milkyway`, `.universe-star`). Test: `src/components/cad/universe-tile.test.ts`.

**Browser-Abnahme:** Stern geklickt. Die Kachel hebt sich, fällt mit Schatten und Drehung, dahinter ist das Universum. Nach etwa 4 s ist die Lücke geschlossen und die Überlagerung entfernt. Die Auswahl bleibt, wie sie war. Die Ersatzkachel ist weiß wie die Zeichenfläche. „Bewegung reduzieren“ wurde nachgestellt: Die Kachel blendet nur aus, ohne Verschiebung.
