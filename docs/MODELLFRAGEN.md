# Modellfragen per Text und Sprache (L17)

Freigabe des Nutzers vom 08.11.2026 („Go“) für die Änderungskarte Q1–Q5. Fragen werden im Programm selbst nach einer festen deutschen Satzliste verstanden: ohne Internet, ohne Kosten, ohne Datenversand, immer mit derselben nachprüfbaren Antwort. Eine Cloud-AI für frei formulierte Fragen ist ein späterer, eigener Schritt, der Anbieter, Schlüssel und eine ausdrückliche Freigabe des Datenversands braucht (A11).

## Q1 – Fragen verstehen

`src/application/queries/model-question.ts`, `answerModelQuestion(project, text)`:

- **Frage oder Befehl:** `isModelQuestion` erkennt eine Frage am Fragezeichen am Ende oder an einem Fragewort am Anfang („wie“, „wieviel“, „welche“, „was“, „gibt es“, „zeig“, „liste“, „anzahl“, „summe“ …). Befehle für die Auswahl wie „Wandlänge auf 6 m“ bleiben Befehle.
- **Bauteil:** Wände, Außenwände, Innenwände, Fenster, Türen, Stützen, Decken, Dächer, Treppen, Räume, Dachflächenfenster, Freie Bauteile, Geländer, Objekte, Geschosse. Erkannt werden Einzahl, Mehrzahl und Umschreibungen ohne Umlaut („Tueren“, „Aussenwaende“).
- **Größe:**
  - Anzahl (Standard)
  - Länge („wie lang“, „Länge“, „lfm“)
  - Fläche („Fläche“, „wie groß“, „m²“, „qm“; bei Wänden „brutto“, bei Dächern „Grundfläche“)
  - Volumen („Volumen“, „m³“, „Kubik“)
- **Geschoss:** der Name des Geschosses oder eine Kurzform:
  - „EG“, „OG“, „UG“, „DG“
  - „Erdgeschoss“, „Obergeschoss“, „Keller“, „erstes OG“
  - Mehrere Geschosse lassen sich zusammen nennen.
  - „OG“ trifft „1. Obergeschoss“, wenn nur ein Geschoss so heißt. Sonst fragt das Programm nach.
  - Ohne Angabe gilt das ganze Projekt. Ein nicht vorhandenes Geschoss ergibt eine Meldung mit der Liste der Geschosse.
- **Vergleiche:**
  - Wörter: „breiter/schmaler“, „höher/niedriger“, „länger/kürzer“, „dicker/stärker/dünner“, „größer/kleiner“ + „als“ + Zahl.
  - Einheit mm, cm oder m, bei Flächen m².
  - Nur Werte, die das Bauteil hat. Ein Raum hat zum Beispiel keine Breite.
- **Nicht verstanden:** Das Programm sagt, was fehlt, und zeigt Beispiele. Es rät nicht.

## Q2 – Antwort

Die Zahlen kommen aus der Mengenabfrage (`quantitySchedule`, docs/MENGEN.md) und für Räume aus `roomArea`. Nichts wird doppelt gerechnet.

Jede Antwort enthält:

- Titel, z. B. „Länge der Außenwände im Erdgeschoss“
- Wert mit Einheit und deutschem Komma
- Werte je Geschoss, wenn mehrere betroffen sind
- Rechenweg
- Hinweise
- die gezählten Elemente

Weitere Regeln:

- **Außen- und Innenwand** richten sich nach der Ebene der Wand („Außenwand“ / „Innenwand“).
- **Fehlende Werte:** Werte ohne Zahl werden nicht mitgezählt und genannt, z. B. die Höhe einer gebundenen Stütze ohne Geschosshöhe.
- **Freie Bauteile:** Ein Freies Bauteil aus einer passenden IFC-Klasse wird genannt, aber nicht mitgezählt, z. B. „Dazu 2 Freie Bauteile aus IfcStair/IfcStairFlight“.
- **Fehlende Bauteile:** Fragen nach Bauteilen, die es nicht gibt, ergeben 0.
- **Raumfläche** ist die Grundfläche der Raumpolygone, keine Wohnfläche nach WoFlV (dafür die Wohnflächenberechnung).
- Eine Frage ändert das Modell nie.

## Q3 – Befehlsleiste

`AiCommandBar.tsx`:

- **Fragen** gehen mit und ohne Auswahl, getippt oder gesprochen. Ohne Auswahl ist das Mikrofon für Fragen frei; der Platzhalter zeigt eine Beispielfrage.
- **Antwortkarte:** Die Antwort steht unter der Leiste und hat zwei Knöpfe:
  - „Auswählen (n)“ markiert die gezählten Elemente.
  - „Schließen“ schließt die Karte.
- **Geschosswechsel:** Liegen alle gezählten Elemente in einem anderen Geschoss, wird es wie beim Anklicken zum Arbeitsgeschoss.
- **Gültigkeit:** Ändert sich das Modell, verschwindet die Antwort, weil sie nicht mehr stimmen muss.
- **Spracheingabe mit Auswahl:** Mit Auswahl gilt sie weiter für Befehle. Eine gesprochene Frage wird erkannt und beantwortet (`startSelectionVoice`, Rückruf `question`).

## Q4 – Fähigkeitskatalog

`MODEL_QUESTION_CATALOG` ist maschinenlesbar (A11) und beschreibt:

- je Bauteil die Größen mit Einheit und Rechenweg und die möglichen Vergleiche
- die Vergleichswörter
- die Geschossregel
- die Beispielfragen

Er wird aus derselben Tabelle erzeugt, nach der die Fragen verstanden werden, und kann nicht auseinanderlaufen. Ein späterer AI-Anbieter liest ihn, statt zu raten.

## Q5 – Tests und Abnahme

`src/application/queries/model-question.test.ts` prüft:

- Frage gegen Befehl
- Zählen je Geschoss und im Projekt
- Längen, Flächen und Volumen gegen die Bauteilliste
- Außen- und Innenwände
- Vergleiche in cm, m und m²
- den Hinweis auf Freie Bauteile
- Meldungen bei fehlendem Bauteil, unbekanntem Geschoss, falscher Größe und falschem Vergleich
- dass das Modell unverändert bleibt
- dass alle Beispielfragen des Katalogs funktionieren

**Abnahme im Browser (08.11.2026)** mit der Archicad-Datei des Nutzers (Rauchstraße 60, über Datei → Importieren → IFC, dazu die Beispielwand der Vorlage):

| Frage                                  | Antwort                                                         |
| -------------------------------------- | --------------------------------------------------------------- |
| Wie viele Türen hat das UG?            | 6                                                               |
| Wie viele Türen gibt es?               | 16 (UG 6 · Erdgeschoss 10)                                      |
| Wie viele Fenster hat das Erdgeschoss? | 10                                                              |
| Wie lang sind die Außenwände im EG?    | 79,40 m (19 Wände)                                              |
| Wie viele Innenwände im UG?            | 19                                                              |
| Welche Türen sind breiter als 90 cm?   | 4 (UG 1 · Erdgeschoss 3)                                        |
| Wie viele Treppen?                     | 0, mit Hinweis auf 2 Freie Bauteile aus IfcStair/IfcStairFlight |
| Wandfläche im ganzen Haus?             | 640,63 m² netto (UG 374,02 · Erdgeschoss 266,62)                |
| Wie viele Geschosse hat das Haus?      | 3                                                               |
| Wie viele Fenster hat das DG?          | Meldung: „DG“ gibt es nicht, mit Liste der Geschosse            |
| Volumen der Fenster?                   | Meldung: für Fenster nur Anzahl und Fläche                      |

„Auswählen (6)“ bei den Türen im UG wechselt aus dem Erdgeschoss ins UG und wählt 6 Elemente aus.

## Grenzen

- Nur die Satzliste wird verstanden; frei formulierte Fragen brauchen die spätere Cloud-AI.
- Keine Rückfragen über mehrere Schritte und keine Fragen zu Vorschriften (Abstandsflächen, WoFlV-Bewertung).
- Die Spracherkennung macht der Browser: Chrome und Edge schicken die Aufnahme an ihren eigenen Dienst, Firefox hat keine. Die gesprochene Frage wurde in der Abnahme nicht mit Mikrofon geprüft; der Weg von der erkannten Zeichenkette zur Antwort ist derselbe wie beim Tippen und ist getestet.
- Änderungen am Modell per Text und Sprache: docs/MODELLAENDERUNGEN.md (L18).
