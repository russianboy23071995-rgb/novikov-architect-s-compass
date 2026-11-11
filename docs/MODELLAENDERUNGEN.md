# Modelländerungen per Text und Sprache (L18)

Freigabe des Nutzers vom 08.11.2026 („Go“) für die Änderungskarte A1–A5, mit Löschen. Änderungen werden wie die Modellfragen (docs/MODELLFRAGEN.md) im Programm selbst nach einer festen deutschen Satzliste verstanden: ohne Internet, ohne Datenversand, ohne Raten. Nichts ändert sich ohne Vorschau und den Klick auf „Übernehmen“; eine Übernahme ist ein Schritt im Verlauf.

## A1 – Änderungen verstehen

`src/application/queries/model-change.ts`, `previewModelChange(project, visibility, text)`.

Ein Satz hat drei Teile:

- **Welche Elemente:** Bauteil, Geschoss und Vergleich mit denselben Wörtern wie bei den Fragen (`modelElements` in `model-question.ts`), z. B. „Türen im UG“, „Außenwände im EG“, „Fenster schmaler als 1 m“.
- **Welcher Wert:**

  | Bauteil                   | Werte                                                |
  | ------------------------- | ---------------------------------------------------- |
  | Wände, Außen-, Innenwände | Stärke (auch „Dicke“), Höhe                          |
  | Fenster                   | Breite, Höhe, Brüstung                               |
  | Türen                     | Breite, Höhe                                         |
  | Decken                    | Dicke (auch „Stärke“)                                |
  | Stützen                   | Breite, Tiefe (rechteckig), Durchmesser (rund), Höhe |

  Das Wort darf im Bauteil stecken („Wandhöhe“, „Türbreite“, „Fensterbrüstung“).

- **„auf“ + Zahl + Einheit** (mm, cm, m) oder **„löschen“** / „entfernen“.

Beispiele:

- „Alle Türen im UG auf 1 m Breite“
- „Außenwände im EG auf 36,5 cm Stärke“
- „Fenster im EG schmaler als 1 m auf 1,26 m Höhe“
- „Wandhöhe im OG auf 2,75 m“
- „Alle Innenwände im OG löschen“

**Nicht verstanden** wird mit einer Meldung beantwortet, nie mit einer Vermutung:

- Einheit fehlt
- Wert passt nicht zum Bauteil („Für Türen kann ich setzen: Breite, Höhe“)
- zwei Werte in einem Satz
- Wert setzen und löschen zugleich
- unbekanntes Geschoss, mit Liste der Geschosse
- keine passenden Elemente
- Maß über 100 m: Einheit prüfen

## A2 – Vorschau als Modellvergleich

Die Vorschau ist das vollständige Ergebnis, berechnet mit den vorhandenen, geprüften Aktionen (`updateWall`, `updateWindow`, `updateDoor`, `updateSlab`, `updateColumn`, `previewDeleteSelection`). Das sind dieselben Regeln wie im Eigenschaftenfenster und bei den Befehlen der Auswahl.

Sie zeigt:

- Titel, z. B. „Breite der Türen im UG auf 1 m“
- Anzahl der geänderten Elemente, bei mehreren Geschossen je Geschoss; passt etwas nicht: „2 von 15 Fenster passen nicht“
- je Element vorher → nachher, z. B. „Tür 3: 0,885 → 1 m“. Fenster und Türen heißen nach ihrer Positionsnummer, sonst nach ihrem Platz in der Geschossliste.
- **Passen nicht** (aufgeklappt, rot), je Element mit dem Grund aus der Prüfung, z. B. „Das Fenster muss vollständig in die Wand passen“ oder „hat einen Wandaufbau; die Stärke kommt aus dem Aufbau“
- **Hinweise**:
  - Elemente, die den Wert schon haben
  - Wände oder Stützen, die ihre Geschossbindung verlieren, weil eine feste Höhe gesetzt wird (wie im Eigenschaftenfenster)
  - Überschneidungen von Öffnungen
  - Elemente auf ausgeblendeten Ebenen, die unverändert bleiben
  - beim Löschen die mitgelöschten Fenster und Türen und die gelösten Wandanschlüsse

„Elemente zeigen“ wählt die betroffenen Elemente aus. Liegen sie alle in einem anderen Geschoss, wird es zum Arbeitsgeschoss. Die Vorschau bleibt dabei gültig, weil das Arbeitsgeschoss eine Ansichtseinstellung ist.

## A3 – Übernehmen, Rückgängig, Abbruch

- **Ganz oder gar nicht** (PR-B2, Nutzerentscheidung 10.11.2026, docs/BEFEHLSSCHICHT.md): Passen alle genannten Elemente, schreibt **Übernehmen** das Ergebnis als einen Schritt in den Verlauf; Strg+Z nimmt die ganze Änderung zurück.
- **Passt ein Element nicht**, gibt es keinen Knopf „Übernehmen“. Stattdessen steht dort ausdrücklich **„Nur die passenden übernehmen (12 von 15)“**. Er übernimmt nur die passenden Elemente, ebenfalls als ein Schritt; die Meldung nennt danach auch die unveränderten („1 Element, 1 unverändert“). Er wird nie automatisch ausgelöst, auch nicht per Sprache.
- **Über den Katalog** (PR-B3, docs/BEFEHLSSCHICHT.md): Jedes Element läuft über den Update-Befehl seiner Art (`wall.update`, `window.update` …). Jedes nicht passende Element trägt seinen Fehlercode (`PASST_NICHT`, `GESCHOSS_OFFEN` …).
- `applyModelChange` lehnt eine unvollständige Vorschau ohne diese Wahl mit dem Fehlercode `PASST_NICHT` ab („Nichts geändert: 1 von 2 passen nicht. …“). Das gilt auch, wenn die Vorschau auf einem neuen Stand erneut geprüft wird.
- **Gültigkeit:** Ändert sich das Modell oder die Sichtbarkeit der Ebenen zwischen Vorschau und Übernehmen, verfällt die Vorschau („Bitte Änderung erneut prüfen“). Das eigene, unveränderte Ergebnis wird direkt übernommen. Nach einem Wechsel des Arbeitsgeschosses wird derselbe Satz auf dem aktuellen Modell neu geprüft, damit das Arbeitsgeschoss bleibt.
- **Grenze:** höchstens 500 Elemente je Änderung (`MODEL_CHANGE_LIMIT`), sonst die Meldung, nach Geschoss oder Vergleich einzuschränken.
- **Geschosse ohne Höhe:** Ihre Elemente passen nicht, mit Grund.
- **Abbrechen** verwirft die Vorschau; das Modell bleibt unverändert.

## A4 – Befehlsleiste und Katalog

`AiCommandBar.tsx`:

- **Ohne Auswahl:** Fragen und Änderungen, getippt oder gesprochen. Der Platzhalter zeigt eine Beispieländerung.
- **Mit Auswahl:** Eine Änderung wirkt nur dann auf das Modell, wenn sie eine Menge nennt: „alle“, ein Geschoss oder einen Vergleich (`changeNamesSet`). Sonst bleibt alles wie bisher. „Fensterbreite auf 1,2 m“ wirkt also auf das ausgewählte Fenster, „Auswahl …“ immer auf die Auswahl.
- **Spracheingabe mit Auswahl:** Eine gesprochene Änderung mit Menge wird über den Rückruf `change` von `startSelectionVoice` erkannt.

`MODEL_CHANGE_CATALOG` beschreibt maschinenlesbar (A11):

- je Bauteil die Werte mit Einheit
- Einheiten, Löschen und Mengenregel
- die Grenze von 500 Elementen
- die Übernahmeregel
- die Beispiele

## A5 – Tests und Abnahme

`src/application/queries/model-change.test.ts` prüft:

- Änderung gegen Frage und Befehl der Auswahl, Mengenregel, Katalog
- Türen eines Geschosses: Vorschau gleich übernommenem Ergebnis, Grundlage unverändert, Arbeitsgeschoss bleibt, Wechsel des Arbeitsgeschosses hält die Vorschau, geändertes Modell macht sie ungültig
- Wände nach Ebene, Höhen je Geschoss, Vergleich, schon vorhandener Wert
- zu breite Fenster passen nicht, mit Grund; Übernehmen ändert dann nichts, nur „Nur die passenden“ übernimmt; ist nichts übrig, gibt es keine Vorschau
- Löschen mit mitgelöschter Tür
- die Meldungen statt Vermutungen

**Abnahme im Browser (08.11.2026)** mit der Archicad-Datei des Nutzers (Rauchstraße 60, über Datei → Importieren → IFC, dazu die Beispielwand der Vorlage):

| Eingabe                                           | Ergebnis                                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Alle Türen im UG auf 1 m Breite                   | 5 geändert (0,885 bzw. 1,49 → 1 m), 1 ausgelassen: „Tür darf einen Wandabschluss weder berühren noch überschreiten“                   |
| „Elemente zeigen“                                 | wechselt ins UG, 5 Elemente ausgewählt, Vorschau bleibt                                                                               |
| Übernehmen, dann „Türen im UG breiter als 95 cm?“ | 5 (vorher 1); Strg+Z → 1, Wiederherstellen → 5: ein Schritt                                                                           |
| Außenwände im EG auf 36,5 cm Stärke               | 16 geändert, 3 haben den Wert schon; danach 0 Außenwände unter 36 cm, Länge unverändert 79,40 m                                       |
| Wandhöhe im UG auf 2,75 m                         | 40 Wände 3 → 2,75 m                                                                                                                   |
| Fenster im EG schmaler als 1 m auf 1,26 m Höhe    | 3 Fenster 1,5 → 1,26 m                                                                                                                |
| Alle Innenwände im UG löschen                     | 19 Wände; 9 Fenster/Türen werden mitgelöscht, 27 Anschlüsse gelöst; nach Übernehmen 0 Innenwände und 0 Türen im UG, Strg+Z → 19 und 6 |
| Fenster im EG auf 20 m Breite                     | keine Vorschau: alle Fenster mit Grund ausgelassen                                                                                    |
| Türen im DG auf 1 m Breite                        | Meldung: „DG“ gibt es nicht, mit Liste der Geschosse                                                                                  |
| Türen auf 1 m                                     | Meldung: für Türen Breite oder Höhe                                                                                                   |
| Decken auf 25 cm Dicke                            | Meldung: keine Decken gefunden                                                                                                        |

Jede Vorschau war in unter 0,2 s berechnet.

## Grenzen

- Nur die Satzliste wird verstanden; frei formulierte Sätze brauchen die spätere Cloud-AI mit eigener Freigabe (A11).
- Nicht enthalten:
  - neues Zeichnen per Text
  - Verschieben ganzer Gruppen ohne Auswahl
  - Ebenen oder Aufbauten per Text wechseln
  - mehrere Schritte in einem Satz
  - Ändern von Längen und Lagen
  - Werte von Dächern, Treppen, Räumen und Objekten; diese lassen sich nur löschen
- Eine automatische Übernahme ohne Klick gibt es nicht; sie wäre eine spätere, ausdrückliche Einstellung (A11).
- Gesprochene Änderungen wurden in der Abnahme nicht mit Mikrofon geprüft. Der Weg von der erkannten Zeichenkette zur Vorschau ist derselbe wie beim Tippen und ist getestet.

**Abnahme im Browser (11.11.2026, PR-B2)** mit einer 3-m-Wand und einer 1,5-m-Wand, je ein 1,2-m-Fenster:

| Eingabe                           | Ergebnis                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Alle Fenster im EG auf 2 m Breite | „1 von 2 Fenster passt nicht“, Grund aufgeklappt, nur der Knopf „Nur die passenden übernehmen (1 von 2)“ |
| Klick auf diesen Knopf            | oberes Fenster 2 m, unteres unverändert; „Änderung übernommen: 1 Element, 1 unverändert“                 |
| Alle Fenster im EG auf 1 m Breite | beide passen: normaler Knopf „Übernehmen“; danach ein Strg+Z stellt beide zurück                         |
