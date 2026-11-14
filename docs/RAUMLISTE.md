# Raumliste mit Rechenweg und Excel-Export (ab 14.11.2026)

**Nutzerauftrag 14.11.2026:** Alle gezeichneten Räume sollen in einer Liste geführt werden, die
sich öffnen und prüfen lässt. Danach soll die Liste so exportiert werden, dass das eigene
WoFlV-Programm des Nutzers damit weiterarbeitet. Bisher kommt diese Excel-Datei aus Archicad.

## Vorlage

Die Vorlage ist ein Archicad-Export. Das WoFlV-Programm liest daraus die ersten drei Spalten:

| Spalte A                       | Spalte B               | Spalte C         |
| ------------------------------ | ---------------------- | ---------------- |
| `Nr.`                          | `Raumbeschreibung`     | `Fläche [m²]`    |
| Raumnummer (`R-001`, `01`)     | Raumname               | Fläche des Raums |
| `Fläche`                       |                        |                  |
| `1:`, `2:` …                   | Rechenzeile `a * b`    |                  |
| `Summe:`, `Rundungskorrektur:` |                        |                  |
| `Schraffurabzug`               |                        |                  |
| `1:`, `2:` …                   | Rechenzeile des Abzugs |                  |
| `Summe Wohnfläche` (Ende)      |                        |                  |

Die Archicad-Datei selbst hat mehr: elf Kopfzeilen, hinter jeder Rechenzeile „=“ und das
Teilergebnis, alle Zahlen als Text mit Komma und vier Nachkommastellen, beim Abzug einer
Terrasse dieselben Rechtecke noch einmal und „Summe (75%)“. NOVIKOV bildet diesen Aufbau nach.

Die Kundendatei des Nutzers dient nur als Vorlage für den Aufbau. Sie liegt nicht im Projekt;
die Tests haben eigene Beispiele.

## Stufen

| Stufe | Inhalt                                                                        | Stand     |
| ----- | ----------------------------------------------------------------------------- | --------- |
| R1    | Rechenweg: Raumumriss als Rechtecke und Dreiecke, Abzüge als „Schraffurabzug“ | dieser PR |
| R2    | Excel-Datei im Archicad-Aufbau, geprüft mit der Leselogik des Nutzers         | offen     |
| R3    | Raumliste zeigt den Rechenweg, markiert Unlesbares, Knopf „Excel für WoFlV“   | offen     |

## R1 – Rechenweg

`roomAreaSheet(room, sources, blockers)` in `src/application/area-rules/area-sheet.ts` liefert
je Raum:

- **Zeilen** (`parts`): Rechtecke `a * b` und Dreiecke `a * b / 2`, Maße und Ergebnis auf vier
  Nachkommastellen.
- **Summe** der gerundeten Zeilen und die **Rundungskorrektur**: Grundfläche minus Summe.
- **Abzüge** (`deductions`), je Block mit Bezeichnung, Regel, Zeilen und Summe.
- **Fläche** (`area`): Grundfläche minus Abzüge – der Wert für Spalte C.

### Zerlegung des Umrisses (`outlineParts`)

1. Der Umriss wird bereinigt: doppelte Punkte und Punkte auf einer Geraden entfallen.
2. Er wird so gelegt, dass möglichst viel Kantenlänge gerade läuft. Ein gedrehtes Gebäude
   ergibt deshalb dieselben Zeilen wie ein ungedrehtes.
3. Er wird in Streifen geschnitten, einmal längs und einmal quer; genommen wird die Richtung
   mit weniger Zeilen.
4. Ein Streifen zwischen zwei waagerechten Kanten ist ein **Rechteck**. Läuft es im nächsten
   Streifen zwischen denselben Kanten weiter, bleibt es ein Rechteck.
5. Ein Streifen unter einer schrägen Kante ist ein Trapez. Es wird als Rechteck plus **Dreieck**
   geschrieben; die Summe ist die Fläche des Trapezes.

Rechtwinklige Räume ergeben nur Rechtecke. Für manche Räume gibt es zwei gleich kurze
Zerlegungen (ein L als 1,83 × 4,74 + 0,27 × 4,51 oder als 2,10 × 4,51 + 0,23 × 1,83); beide
sind richtig, Archicad kann die andere wählen.

### Abzüge

| Raumart                              | Abzug                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Wohnraum                             | Teile unter 1 m lichter Höhe ganz; Teile von 1 m bis unter 2 m zur Hälfte, geschrieben als `a * b / 2`   |
| Balkon, Loggia, Dachgarten, Terrasse | wie Archicad: dieselben Zeilen noch einmal, davon der nicht angerechnete Teil in Prozent („Summe (75%)“) |
| Unbeheizt, geschlossen               | ebenso mit 50 %                                                                                          |
| Keine Wohnfläche (Keller, Garage)    | keiner: Der Raum steht mit seiner Grundfläche in der Liste, wie in der Vorlage                           |

- Die Höhenzonen kommen aus dem vorhandenen Höhenfeld des Raums (`roomHeightField`, jetzt mit
  den Teilflächen je Zone). Aneinanderliegende Teilflächen werden zu ihrem Umriss verbunden
  (`mergePieces`) und wie ein Raum zerlegt.
- Stützen und Treppen, die nach § 3 Abs. 3 nicht zählen, kommen dort ab, wo sie stehen: unter
  voller Höhe ganz, zwischen 1 m und 2 m zur Hälfte, unter 1 m gar nicht mehr.
- **Eingetragene Korrekturen** haben keine Maße. Sie stehen als „Fläche × 1“ in der Liste, und
  die Hinweise des Raums sagen das.
- Ein Teil ohne Decke oder Dach darüber zählt voll; der Hinweis steht beim Raum.

Für Wohnräume, Balkone und unbeheizte Räume ist `area` dieselbe Zahl wie die Wohnfläche aus
`roomLivingResult` (docs/WOHNFLAECHE.md), nur auf vier Stellen gerundet. Tests halten das fest.

## Prüfung R1

- `area-sheet.test.ts` (8 Tests): Rechteck, L, U; gedrehtes Gebäude; Trapez und Dreieck; vier
  freie Umrisse mit Summenprobe; Verbinden von Teilflächen; Wohnraum unter flacher Decke mit
  Rundungskorrektur; Höhenregel (4 × 3 m unter einem Dach: 3 m² ganz, 3 m² zur Hälfte, 7,50 m²
  bleiben); Terrasse mit 75 %, Balkon mit 50 %, unbeheizter Raum; Keller; Korrekturen; Stütze
  in jeder Höhenzone.
- Insgesamt 1927 Tests, Prüfsumme der Geometrie unverändert.
- Keine Abnahme im Browser: R1 rechnet nur, zu sehen ist es ab R3.

## Grenzen R1

- **Trapez als Rechteck plus Dreieck:** Sind beide Kanten eines Streifens schräg, stimmt die
  Fläche, aber die Maße der Zeilen sind nicht die Maße einer Wand. Bei Räumen mit einer
  schrägen Wand tritt das nicht auf.
- **Sehr verwinkelte Räume** können mehr Zeilen haben als bei Archicad.
- **Höhenzone mit Loch** (etwa um eine Gaube): Die Teilflächen werden dann einzeln zerlegt; das
  ergibt mehr Zeilen, die Summe bleibt richtig.
- **Halbe Anrechnung als `a * b / 2`:** ob das WoFlV-Programm des Nutzers diese Zeilen so
  darstellt wie gewünscht, zeigt erst sein Test mit der Datei aus R2/R3.
- Räume sind noch keiner Wohnung zugeordnet; die Liste gilt für das ganze Projekt.
