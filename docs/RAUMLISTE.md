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
| R1    | Rechenweg: Raumumriss als Rechtecke und Dreiecke, Abzüge als „Schraffurabzug“ | PR751     |
| R2    | Excel-Datei im Archicad-Aufbau, geprüft mit der Leselogik des Nutzers         | dieser PR |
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

| Raumart                              | Abzug                                                                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Wohnraum                             | Teile unter 1 m lichter Höhe ganz („Summe (100%)“); Teile von 1 m bis unter 2 m zur Hälfte („Summe (50%)“), wie in der Vorlage |
| Balkon, Loggia, Dachgarten, Terrasse | wie Archicad: dieselben Zeilen noch einmal, davon der nicht angerechnete Teil in Prozent („Summe (75%)“)                       |
| Unbeheizt, geschlossen               | ebenso mit 50 %                                                                                                                |
| Keine Wohnfläche (Keller, Garage)    | keiner: Der Raum steht mit seiner Grundfläche in der Liste, wie in der Vorlage                                                 |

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

**Nachtrag mit R2:** Die Zeilen eines Abzugs nennen immer die ganze Teilfläche; der Block nennt,
wie viel davon abgeht. So steht es auch in der Vorlage („Summe (50%)“ unter einer Dachschräge).
Die erste Fassung von R1 schrieb die halbe Anrechnung als `a * b / 2`; das ist ersetzt. Die
Zeilen des Umrisses nennen das kleinere Maß zuerst.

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
- Räume sind noch keiner Wohnung zugeordnet; die Liste gilt für das ganze Projekt.

## R2 – Excel-Datei

### Aufbau des Blatts (`roomAreaTable`)

`src/application/area-rules/area-table.ts` liefert alle Räume des Projekts mit ihrem Rechenweg
und dieselben als Zeilen des Blatts:

| Zeile    | Spalte A                | Spalte B             | Spalte C      | E   | F          |
| -------- | ----------------------- | -------------------- | ------------- | --- | ---------- |
| 1–11     | Kopf wie in der Vorlage |                      |               |     |            |
| 12       | `Nr.`                   | `Raumbeschreibung`   | `Fläche [m²]` |     |            |
| 13       | leer                    |                      |               |     |            |
| Raum     | Raumnummer              | Raumname             | Fläche        |     |            |
|          | `Fläche`                |                      |               |     |            |
|          | `1:`, `2:` …            | `1,8300 * 4,7400`    |               | `=` | `8,6742`   |
|          | `Summe:`                |                      |               |     | Summe      |
| je Abzug | `Schraffurabzug`        |                      |               |     |            |
|          | `1:` …                  | Zeile der Teilfläche |               | `=` | Wert       |
|          | `Summe (50%)`           |                      |               |     | was abgeht |
|          | `Rundungskorrektur:`    |                      |               |     | Wert       |
| Ende     | `Summe Wohnfläche [m²]` |                      | Summe         |     |            |

- Alle Zellen sind Text. Zahlen haben ein Komma und vier Nachkommastellen (`7,1615`).
- Reihenfolge: Geschoss für Geschoss, darin nach Raumnummer.
- Kopf: Projektname, Adresse, Auftraggeber und Verfasser aus den Projektangaben, soweit
  vorhanden; die übrigen Kopfzeilen tragen nur die Überschriften der Vorlage.
- Die Summe am Ende ist die Summe der Flächen in Spalte C, wie in der Vorlage.

### Räume, die das WoFlV-Programm nicht lesen könnte

Das Programm erkennt einen Raum an seiner Nummer (`R-001`, `E-02` oder ein bis vier Ziffern)
und braucht einen Namen. Ein Raum mit anderer Nummer oder ohne Namen bekäme keine eigene
Kopfzeile, und seine Rechenzeilen würden dem **Raum davor** zugeschlagen. Deshalb gilt:

- Die Tabelle führt jeden Raum, auch einen unlesbaren, mit dem Grund (`problem`).
- **Im Blatt fehlen unlesbare Räume ganz.** Sie stehen nicht in der Summe.
- Nichts wird still umbenannt. Die Liste in R3 zeigt diese Räume an, bevor exportiert wird.

Das weicht von der Karte ab („die Datei wird trotzdem geschrieben“): Geschrieben wird sie, aber
ohne diese Räume, weil sie sonst die Rechenwege anderer Räume verfälschen würden.

### Gegenprobe mit der Leselogik (`readAreaRows`)

`area-table-reader.ts` bildet die Leseregeln des WoFlV-Programms nach, wie der Nutzer sie am
14.11.2026 beschrieben hat: Kopfzeile in den ersten 40 Zeilen, Raum an Nummer und Name, Zeilen
`1:` mit Formel, Wechsel bei `Schraffurabzug` und `Fläche`, `Summe` und `Rundungskorrektur`
übersprungen, Ende bei `Summe Wohnfläche`. NOVIKOV liest damit sein eigenes Blatt zurück.

### Die Datei (`writeXlsx`)

`src/interop/xlsx/writer.ts` schreibt eine `.xlsx`-Datei **ohne Zusatzpaket**: ein ZIP-Archiv
aus sieben XML-Teilen, unkomprimiert abgelegt. Dieselbe Tabelle ergibt jedes Mal dieselben
Bytes (kein Datum, keine Zufallswerte). Ein Blatt, nur Textzellen, Spaltenbreiten.

## Prüfung R2

- `area-table.test.ts` (5 Tests): Tabelle mit lesbaren und unlesbaren Räumen; Aufbau des
  Blatts Zeile für Zeile (Raum, Terrasse mit „Summe (75%)“, Raum mit schräger Wand); Rücklesen
  mit der Leselogik – jeder Raum, jede Zeile, jede Fläche; die Datei als gültiges Archiv mit
  Prüfsummen, zweimal geschrieben gleich, Zelle für Zelle zurückgelesen; Sonderzeichen in
  Zellen und Blattnamen.
- `benchmarks/raumliste-beispiel.test.ts` (2 Tests): Beispielgebäude mit echtem Dach. Der Raum
  unter der Dachschräge (4 × 5 m) verliert 2 m² ganz und 2 m² zur Hälfte, es bleiben 16 m²; die
  Flächen stimmen mit der Wohnflächenrechnung von NOVIKOV überein.
- Insgesamt 1934 Tests, Prüfsumme der Geometrie unverändert.
- **Beispieldatei:** `node --experimental-strip-types scripts/generate-raumliste-beispiel.mjs
<Ordner>` schreibt `NOVIKOV-Raumliste-Beispiel.xlsx` (8 Räume in zwei Geschossen).
- **Geöffnet mit Excel** auf dem Rechner des Nutzers (15.11.2026, ohne Reparaturhinweis): Blatt
  „WoFlV“, 71 Zeilen, A12 = „Nr.“. `unzip -t` meldet keine Fehler.

## Grenzen R2

- **Mit dem WoFlV-Programm des Nutzers noch nicht geprüft.** Die Gegenprobe folgt seiner
  Beschreibung, nicht seinem Programm. Erst sein Test mit der Beispieldatei schließt das.
- Die Spalten G und H der Vorlage („Von den Behörden auszufüllen …“), die verbundenen Zellen,
  Schriften und die Fußzeilen (Unterschrift) fehlen. Das WoFlV-Programm liest sie nicht.
- Ein Blatt für das ganze Projekt; Räume sind keiner Wohnung zugeordnet.
- Einen Knopf zum Exportieren gibt es erst mit R3.
