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
| R2    | Excel-Datei im Archicad-Aufbau, geprüft mit der Leselogik des Nutzers         | PR753     |
| R3    | Raumliste zeigt den Rechenweg, markiert Unlesbares, Knopf „Excel für WoFlV“   | PR754     |
| R4    | Ordner „Berechnungen“ im Navigator; die Raumliste öffnet im Layoutbuch-Tab    | PR755     |
| R5    | Feste Raumnummern R-001 …, neu nummerieren, Raum ohne Namen als „Raum“        | PR756     |
| R6    | Vereinfachte Raumliste: Abzüge nur über gekennzeichnete Schraffuren           | dieser PR |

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

## R3 – Raumliste zum Prüfen und Export

Die Raumliste (`src/components/cad/RoomListPanel.tsx`; bis R3 ein schwebendes Fenster, seit R4
ein Tab) führt jeden Raum des Projekts. Neu:

- **Rechenweg je Raum.** Der Pfeil vor der Raumnummer klappt den Rechenweg auf: die Zeilen
  „Fläche“, je Abzug ein Block mit Name, Vorschrift und „Summe (50%)“, die Rundungskorrektur
  und die Fläche des Raums. Es sind dieselben Zeilen und Zahlen, die in der Excel-Datei stehen
  (`partLine`, `figure`). „Rechenwege aufklappen“ öffnet alle auf einmal. Ein Klick auf die
  Zeile wählt wie bisher den Raum im Plan aus.
- **Spalte „Fläche Excel“.** Die Fläche nach dem Rechenweg mit vier Nachkommastellen; in der
  Fußzeile die Summe, die als „Summe Wohnfläche [m²]“ in der Datei steht.
- **Räume, die fehlen würden.** Ein Raum, den das WoFlV-Programm nicht lesen könnte (R2), trägt
  ein Warnzeichen, seine Fläche ist durchgestrichen, und über der Liste steht ein Hinweis mit
  Geschoss, Raum und Grund. Ein Klick auf den Eintrag wählt den Raum aus, damit Nummer oder
  Name gleich geändert werden können. Nichts wird still umbenannt.
- **Knopf „Excel für WoFlV exportieren“.** Schreibt das Blatt aus R2 als `.xlsx`. Gesperrt,
  wenn kein Raum in die Datei kann. „Als CSV speichern“ bleibt daneben.
- **Dateiname** (`areaTableFileName`): die Adresse aus den Projektangaben, sonst der
  Projektname, sonst „NOVIKOV-Raumliste“. Das WoFlV-Programm nimmt den Dateinamen als
  Objektadresse, deshalb steht die Adresse an erster Stelle. Zeichen, die Windows in
  Dateinamen nicht zulässt, werden zu Leerzeichen; höchstens 120 Zeichen.

## Prüfung R3

- `area-table.test.ts` (2 neue Tests): Dateiname aus Adresse, Name und Ersatz, verbotene
  Zeichen, Länge; eine Zeile liest sich wie im Blatt.
- Insgesamt 1936 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (15.11.2026):** Beispielgebäude aus R2 mit zwei zusätzlichen Räumen
  („A1“ und ein Raum ohne Namen), Adresse in den Projektangaben. Die Liste zeigt 10 Räume, den
  Hinweis mit beiden Räumen und Grund, den Rechenweg für „Schlafen“ (20 − 2 − 2 = 16), „Erker“
  (Zeile mit „/ 2“) und „A1“. Der Knopf schlägt „Musterweg 3d, 22179 Hamburg.xlsx“ vor; die
  Datei hat 13 403 Bytes, enthält R-001 bis R-008 und die Summe 71,3293, nicht aber die beiden
  markierten Räume. Keine Meldung in der Konsole.

## Grenzen R3

- Im Browser legt der Knopf die Datei in den Download-Ordner; der Name ist ein Vorschlag des
  Programms und wird dort nicht abgefragt.
- Die Liste ändert nichts am Modell; Nummer und Name werden wie bisher am Raum geändert.
- Weiter offen wie bei R2: Test mit dem WoFlV-Programm des Nutzers, Zuordnung zu Wohnungen.

## R4 – „Berechnungen“ im Navigator, Raumliste als Tab

Nutzerentscheidung 15.11.2026: Die Raumliste gehört in den Navigator und öffnet groß, in dem
Tab, in dem auch Layouts liegen.

- **Navigator.** Unter „Gebäudestruktur“, „Schnitte“ und „Ansichten“ steht der Ordner
  **„Berechnungen“** mit dem Eintrag „Raumliste (WoFlV)“. Die Einträge kommen aus
  `CALCULATIONS` (`src/application/views/canvas-tabs.ts`); eine weitere Berechnung ist dort
  ein weiterer Eintrag. Der offene Eintrag ist im Navigator hervorgehoben.
- **Tab.** Eine Berechnung ist die Ansicht `calculation:<id>` und gehört zur Tab-Art
  „Layoutbuch“: Sie nimmt den Platz eines offenen Layouts oder Plankopfplaners ein, und ein
  Layout nimmt ihren Platz wieder ein. Es gibt keine fünfte Tab-Art. Der Tab ist wie alle
  anderen Sitzungszustand; das Projektformat ändert sich nicht.
- **Inhalt.** Die Liste aus R3 füllt die Fläche zwischen den Paletten. Die Zeichenfläche
  darunter ist verdeckt und nimmt keine Eingaben an (`inert`); was dort offen war, bleibt, wie
  es war.
- **Raum anklicken.** Ein Klick auf eine Zeile wechselt in den Grundriss und wählt den Raum
  aus. Der Tab der Liste bleibt offen; ein Klick darauf führt zurück.
- **Schließen.** Über das Kreuz am Tab, über einen anderen Tab oder über ein Geschoss im
  Navigator.
- **Menü.** Organisation → Raumliste öffnet denselben Tab. Das schwebende Fenster gibt es nicht
  mehr (eine Raumliste, ein Ort).

## Prüfung R4

- `canvas-tabs.test.ts` (1 neuer Test): Ansicht, Tab-Art, Titel, Platz im Layoutbuch-Tab in
  beide Richtungen, Bestand ohne Projektinhalt.
- Insgesamt 1937 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (15.11.2026)** mit dem Projekt aus R3: Ordner und Eintrag im Navigator;
  Klick öffnet den Tab „Raumliste (WoFlV)“ mit 10 Räumen und dem Hinweis; Navigator, Werkzeuge
  und Tab-Leiste bleiben bedienbar. Klick auf „R-003“ zeigt den Grundriss Erdgeschoss mit
  einem ausgewählten Element, der Tab bleibt; zurück über den Tab; ein Geschoss im Navigator
  schließt die Liste; Organisation → Raumliste öffnet den Tab, kein Fenster; das Kreuz schließt
  den Tab.

## Grenzen R4

- Der Layoutbuch-Tab lässt sich nicht im Splitscreen neben den Grundriss legen; das gilt auch
  für die Raumliste.
- Tastenkürzel der Werkzeuge wirken weiter, während die Liste offen ist; gezeichnet werden
  kann erst wieder im Grundriss.
- Wohnflächenliste und Bauteilliste sind weiter Fenster unter „Organisation“.

## R5 – feste Raumnummern

Nutzerentscheidung 15.11.2026: Raumnummern haben immer die Form `R-001`, `R-002` … und werden
vom Programm vergeben. Freie Nummern wie „A1“ gibt es nicht mehr.

- **Vergabe.** Ein neuer Raum bekommt die nächste Nummer nach der höchsten im Projekt (wie
  bisher). `addRoom` nimmt eine mitgegebene Nummer nur noch in der Form R-Zahl an,
  `updateRoom` ändert die Nummer nicht mehr; beides meldet sonst „Raumnummern haben die Form
  R-001 und werden vom Programm vergeben.“ Das gilt auch für KI-Befehle und MCP.
- **Eigenschaften.** Das Feld „Nummer“ zeigt die Nummer nur noch an. Der Name bleibt frei.
- **Löschen lässt Lücken.** Wird ein Raum gelöscht, behalten die anderen ihre Nummer. So
  ändern sich Nummern nie von selbst, auch nicht auf schon ausgegebenen Plänen.
- **„Räume neu nummerieren“** (Knopf in der Raumliste, `renumberRooms`): lückenlos von R-001
  an, Geschoss für Geschoss von unten nach oben, innerhalb eines Geschosses in der Reihenfolge
  der bisherigen Nummern. Ein Undo-Schritt. Ist schon alles lückenlos, passiert nichts.
- **Ältere Projekte** (`fixRoomNumbers` in `prepareProjectOpen`): Beim Öffnen einer Datei oder
  eines Wiederherstellungsstands bekommt jeder Raum mit anderer Nummer die nächste freie
  R-Nummer; Räume mit R-Nummer behalten sie. Das Fenster „Projektdatei laden?“ nennt Geschoss,
  alte und neue Nummer. Das Projektformat bleibt Schema 73.
- **Raum ohne Namen.** Er fehlt nicht mehr in der Excel-Datei, sondern steht dort mit der
  Beschreibung „Raum“ (`sheetName`). Die Raumliste nennt diese Räume in einer Zeile über der
  Tabelle und zeigt „(Raum)“ in der Namensspalte.

## Prüfung R5

- `rooms/numbering.test.ts` (4 Tests): Vergabe und Ablehnung; älteres Projekt; Öffnen einer
  Datei mit Meldung; neu nummerieren mit Lücke, vertauschten Geschossen und freier Nummer.
- `area-table.test.ts` angepasst: freie Nummern nur noch als Altbestand; Raum ohne Namen steht
  als „Raum“ im Blatt.
- Insgesamt 1941 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (15.11.2026):** Datei im alten Stand mit „Küche 1“ und „A1“. Das
  Ladefenster meldet „Küche 1“ → R-011 und „A1“ → R-012. Die Raumliste zeigt keine Warnung
  mehr, nur den Hinweis zum Raum ohne Namen. „Räume neu nummerieren“ ergibt R-001 bis R-010
  ohne Lücke; Undo nimmt es zurück. In den Raum-Eigenschaften ist die Nummer nur Anzeige.

## Grenzen R5

- Ein Modell, das beim Programmstart schon offen ist (nicht über Datei oder Wiederherstellung
  geladen), behält freie Nummern, bis „Räume neu nummerieren“ gedrückt wird. Solche Räume
  bleiben in der Raumliste als „fehlt in der Excel-Datei“ markiert.
- Raumstempel in schon platzierten Zeichnungen auf Layouts ändern sich erst, wenn der Plan
  aktualisiert wird.
- Die Nummer hat mindestens drei Stellen; ab R-1000 werden es vier.

## R6 – vereinfachte Raumliste mit Abzügen über Schraffuren

Nutzerauftrag 15.11.2026: eine zweite Berechnung, in der nicht Höhenlinien die Abzüge
erzeugen, sondern Schraffuren, die dafür gekennzeichnet sind.

### Schraffur: „Abziehen von Raumfläche“

- Neue Eigenschaft der Schraffur `areaDeduction: { percent }` (1 bis 100, Vorgabe 100); fehlt
  sie, zieht die Schraffur nichts ab. **Projektformat Schema 74**; Dateien mit Schema 73 werden
  unverändert gelesen (`projectV73Schema`).
- Bedienung (`HatchDeductionFields`): Haken „Abziehen von Raumfläche“ und Feld „Abzugsfaktor %“
  im Schraffurwerkzeug (gilt für die nächsten Schraffuren) und in den Eigenschaften einer
  gewählten Schraffur. Die Pipette übernimmt die Einstellung.
- Auf Layouts und im Plankopfplaner wird die Einstellung nicht angeboten und nicht gesetzt.

### Rechnung (`roomSimpleSheet`)

- Fläche des Raums: sein Umriss als Rechtecke und Dreiecke wie in R1.
- Je gekennzeichneter Schraffur desselben Geschosses ein Block „Schraffurabzug“ mit dem Teil,
  der im Raum liegt, und „Summe (50%)“ mit ihrem Faktor. Liegt eine Schraffur über mehreren
  Räumen, bekommt jeder Raum seinen Teil. Berührt sie einen Raum nur an der Kante, ist die
  überdeckte Fläche null und es gibt keinen Block.
- **Überlappen sich gekennzeichnete Schraffuren**, zählt im gemeinsamen Bereich nur der höhere
  Faktor (Nutzerentscheidung): Die Schraffuren werden nach Faktor absteigend abgearbeitet,
  jede behält nur, was keine vorige überdeckt (`subtractPieces` in
  `src/geometry/polygons/overlap.ts`). Keine Stelle verliert mehr als ihre Fläche.
- Nicht berücksichtigt: lichte Höhen, Raumart (Terrasse, Keller, unbeheizt), Stützen, Treppen,
  eingegebene Zu- und Abschläge.

### Liste und Export

- Zweiter Eintrag **„Raumliste (vereinfacht)“** unter „Berechnungen“ (`CALCULATIONS`), im
  Layoutbuch-Tab wie die erste. Spalten: Nr., Name, Grundfläche, Abzug Schraffuren, Fläche
  Excel; Rechenweg zum Aufklappen; „Räume neu nummerieren“ und „Excel für WoFlV exportieren“.
- `roomAreaTable(project, "simple")` schreibt dasselbe Blatt wie R2; nur die zweite Kopfzeile
  nennt die vereinfachte Berechnung. Die Leselogik des WoFlV-Programms liest es gleich.
- Die „Raumliste (WoFlV)“ bleibt unverändert; gekennzeichnete Schraffuren wirken dort nicht.

## Prüfung R6

- `area-rules/simple-sheet.test.ts` (6 Tests): Flächen-Differenz; Raum ohne Schraffur;
  Schraffur innen, über den Rand, an der Kante, über dem ganzen Raum, schräg; Überlappung mit
  höherem Faktor; Tabelle mit zwei Räumen unter einer Schraffur samt Rücklesen; Eigenschaft
  anlegen, ändern, entfernen, mit der Pipette aufnehmen, speichern, Schema 73 lesen.
- Insgesamt 1947 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (15.11.2026):** zwei Räume (20 und 12 m²), eine Schraffur zu 50 % über
  beiden, eine zu 100 % im ersten, die erste überlappend, eine nicht gekennzeichnete. Liste:
  14,7500 und 11,0000, Summe 25,7500; die Excel-Datei enthält dieselben Zahlen. Faktor der
  zweiten Schraffur in den Eigenschaften auf 40 gestellt: 17,4000. Haken entfernt: 19,0000.
  Mit dem Werkzeug bei gesetztem Haken gezeichnete Schraffur trägt den Abzug 100 %.

## Grenzen R6

- Die Excel-Datei der vereinfachten Liste bekommt denselben vorgeschlagenen Namen wie die der
  WoFlV-Liste.
- Schraffuren wirken nur im eigenen Geschoss und nur als Schraffur des Modells, nicht als
  Schraffur in einem Abbild-Dokument oder auf einem Layout.
- Im Plan ist einer Schraffur nicht anzusehen, ob sie abzieht; das steht in ihren
  Eigenschaften.
- Ein älteres Programm (Schema 73) kann Dateien dieses Stands nicht öffnen.
