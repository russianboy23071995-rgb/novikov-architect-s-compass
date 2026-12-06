# Schnittstelle NOVIKOV CAD → WoFlV-Programm (`.woflv.json`) – Anforderungen an die CAD

**Nutzerauftrag 04.12.2026:** Das WoFlV-Programm des Nutzers soll die Wohn- und
Nutzflächenberechnung mit einer Skizze je Raum drucken. Dazu gehören:

- Teilflächen 1, 2 … und Abzüge A, B, C₁ … in Farbe;
- zwei Tabellen je Raum (Netto-Grundfläche, Abzüge);
- ein Ergebnisband (Wohnfläche nach WoFlV oder Nutzfläche);
- Geschosssummen und eine Zusammenfassung mit allen Räumen.

Der Entwurf dafür ist fertig (Design-Canvas „WoFlV Raumkarte Entwurf“, Musterberechnung mit KG,
EG und DG).

Die Excel-Datei (docs/RAUMLISTE.md, R2) trägt nur Rechenzeilen als Text. Die Form der Räume und
die Art der Abzüge gehen dabei verloren. Deshalb schreibt die CAD eine zweite Datei: **`.woflv.json`**.
Die Excel-Datei bleibt unverändert als zweiter Weg (Projekte aus Archicad).

Dieses Dokument ist die **Aufgabenliste für die CAD-Seite**. Import, Skizzen und Drucklayout
gehören zum WoFlV-Programm (eigenes Repository) und stehen hier nur, soweit die CAD dafür Daten
liefern muss.

Status: **WS1 bis WS6 und WS8 umgesetzt**, dazu die Felder von WS7 im Projektformat (Abschnitt 8), und **W1–W3 (fast rechte Winkel)**; WS7 (Bedienung) und WS9 geplant. Vor der Umsetzung gilt wie immer die
Änderungskarte (Masterplan §9).

---

## 0. Entscheidungen

Bis der Nutzer anders entscheidet, gelten die Empfehlungen.

| Nr. | Frage                                                         | Empfehlung (gilt vorläufig)                                                                                                                     |
| --- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | Welche Berechnung exportiert die CAD?                         | Beide, wie beim Excel-Knopf: „Raumliste (WoFlV)“ (Höhenlinien) und „Raumliste (vereinfacht)“ (Schraffuren). Die Datei nennt die Berechnung.     |
| E2  | Wer legt Wohn- oder Nutzfläche fest?                          | Die CAD schlägt sie aus der Raumart vor (§ 3.5). Im WoFlV-Programm bleibt sie änderbar und wird dort bestätigt.                                 |
| E3  | Rechnet das WoFlV-Programm nach oder übernimmt es die Zahlen? | Es rechnet nach seiner eigenen Rundungsregel nach. Die Zahlen der CAD stehen in der Datei als Gegenprobe; bei Abweichung gibt es einen Hinweis. |
| E4  | Bleibt der Excel-Export?                                      | Ja, unverändert.                                                                                                                                |

---

## 1. Was die CAD heute schon hat

- `roomAreaSheet` / `roomSimpleSheet` (`src/application/area-rules/area-sheet.ts`):
  - Sie zerlegen den Umriss in Rechtecke und Dreiecke (`outlineParts`).
  - Sie bilden Abzugsblöcke mit Faktor (`AreaDeduction`).
  - Sie liefern Summe, Rundungskorrektur und Fläche.
- `AreaPart` kennt **nur Maße** (`a`, `b`, `half`, `area`), **keine Lage und keine Form**.
- `AreaDeduction` kennt Bezeichnung, Regel, Teile und Faktor, aber **keine Art** (Schornstein,
  Vormauerung …) und **keine Form**.
- Schraffur: `areaDeduction: { percent }` (Schema 74), **ohne Art**.
- Raum: `livingArea.use` ∈ `living | unheated | outdoor | none` (Schema 65).
- Raumnummern `R-001 …` (R5), Geschosse mit Namen und Höhe, Projektangaben (Name, Adresse,
  Auftraggeber, Verfasser).

---

## 2. Aufgaben (Reihenfolge = Vorschlag für die PRs)

Jede Aufgabe ist ein eigener PR mit Tests. Kennungen **WS1 … WS9** (WoFlV-Schnittstelle).

### WS1 – Teilflächen mit Lage und Form (Rechenkern)

**Ziel:** Jede Teilfläche des Rechenwegs weiß, wo sie liegt.

1. `AreaPart` erhält zusätzlich:
   - `shape: "rect" | "triangle"`;
   - `polygon: Point2[]`: die Ecken der Teilfläche, gegen den Uhrzeigersinn, im **Rechenrahmen**
     (siehe Punkt 2);
   - `index`: laufende Nummer 1, 2, … im Raum, in der Reihenfolge der Zeilen.
2. **Rechenrahmen.** `outlineParts` dreht den Umriss so, dass möglichst viel Kantenlänge gerade
   läuft (R1, Schritt 2). Dieser Winkel wird mit ausgegeben (`frameAngleDeg`). Alle Formen
   eines Raums (Umriss, Teilflächen, Abzüge) stehen im **selben** gedrehten Rahmen, damit
   Rechtecke in der Skizze achsparallel sind. Der Ursprung ist die linke untere Ecke der
   Umrisshülle (kleinstes x, kleinstes y), y zeigt nach oben.
3. Ein Dreieck `a * b / 2` hat seine rechtwinklige Ecke im Polygon an erster Stelle. Dann kann
   das WoFlV-Programm die Maße an die Katheten schreiben.
4. **Unverändert bleiben** Zeilen, Maße, Reihenfolge, Summen und die Excel-Datei. Prüfsumme
   der Geometrie und alle bisherigen Tests bleiben gleich.

**Abnahme (Tests):**

- Rechteck, L, U, Raum mit schräger Wand, gedrehtes Gebäude, Trapez (Rechteck plus Dreieck).
- Die Polygone der Teilflächen überdecken den Umriss **lückenlos und ohne Überlappung**:
  - Summe der Polygonflächen = Umrissfläche (Toleranz 1e-6 m²);
  - Fläche paarweiser Schnitte = 0.
- Jede Polygonfläche = `area` der Zeile.
- Gedrehtes Gebäude: dieselben Polygone wie ungedreht (im Rechenrahmen).

### WS2 – Abzüge mit Lage, Form, Teilen und Buchstaben (Rechenkern)

**Ziel:** Jeder Abzug ist in der Skizze zeichenbar und trägt A, B, C … wie im Entwurf.

1. `AreaDeduction` erhält zusätzlich:
   - `letter`: A, B, C … je Raum, in der Reihenfolge der Blöcke. Ab dem 27. Abzug AA, AB …;
   - `kind` (siehe WS3/WS4);
   - je Teil `polygon` im Rechenrahmen des Raums (WS1) und `index` 1, 2 … Sind es mehrere
     Teile, heißen sie im Druck C₁, C₂;
   - `area` (ganze Fläche des Blocks, vor dem Faktor) zusätzlich zur vorhandenen `sum` (was
     abgeht).
2. Die Teile eines Abzugs sind die schon heute gebildeten Rechtecke/Dreiecke der verbundenen
   Teilflächen (`mergePieces` + `outlineParts`), jetzt mit Form.
3. Überlappende Schraffuren (R6, höherer Faktor gewinnt): Exportiert werden die **bereinigten**
   Teile (`subtractPieces`), also genau die Flächen, die gerechnet werden.
4. „Eingetragene Korrekturen“ ohne Maße (R1) haben kein Polygon: `polygon: null`, `kind:
"correction"`, in der Skizze nicht gezeichnet, in der Tabelle mit Begründung.

**Abnahme (Tests):**

- Raum unter Dachschräge 4 × 5 m (Benchmark aus R2): B (1–2 m, 50 %) und C (unter 1 m,
  100 %) mit Polygonen; die Flächen stimmen mit den Zeilen überein.
- Schraffur über zwei Räumen: Jeder Raum bekommt nur sein Stück als Polygon.
- Zwei überlappende Schraffuren: Die Polygone überlappen sich nicht mehr.
- Ein Abzug aus zwei getrennten Stücken ergibt C mit den Teilen 1 und 2.
- Buchstaben A, B, C stabil in Blockreihenfolge.

### WS3 – Abzugsart an der Schraffur (Projektformat Schema 75)

**Ziel:** Eine Schraffur sagt, _was_ sie abzieht. Daraus folgen Farbe, Bezeichnung und
Vorgabefaktor im WoFlV-Druck.

1. `hatchAreaDeductionSchema` wird zu `{ percent, kind?, label? }`:
   - `kind` ∈ `chimney` (Schornstein, Pfeiler, Säule) · `lining` (Vormauerung, Verkleidung) ·
     `niche` (Tür-/Fensternische) · `stair` (Treppe mit mehr als drei Stufen) · `height_1_2`
     (Raumhöhe 1 bis unter 2 m) · `height_below_1` (Raumhöhe unter 1 m) · `other`;
   - `label`: freier Text, Pflicht bei `other`, sonst optional (z. B. „Kaminzug Küche“);
   - fehlt `kind`, gilt `other` mit der Bezeichnung „Schraffurabzug“ (Altdateien).
2. **Projektformat Schema 75.** Dateien mit Schema 74 werden unverändert gelesen
   (`projectV74Schema`), Schema 73 wie bisher. Ein Programm mit Schema 74 kann Schema 75 nicht
   öffnen (wie bei R6 dokumentieren).
3. **Bedienung** (`HatchDeductionFields`, Werkzeug und Eigenschaften der gewählten Schraffur):
   - Auswahlfeld „Abzugsart“ unter dem Haken „Abziehen von Raumfläche“, dazu das Feld
     „Bezeichnung“;
   - bei Wechsel der Art wird der Faktor auf ihren Vorgabewert gesetzt. Vorgaben: 100 %,
     `height_1_2` 50 %, `height_below_1` 100 %. Danach bleibt der Faktor frei änderbar;
   - Einstellungsfenster des Schraffurwerkzeugs (AGENTS: alle Einstellungen im Fenster)
     enthält dieselben Felder;
   - die Pipette übernimmt Art und Bezeichnung;
   - auf Layouts und im Plankopfplaner nicht angeboten (wie R6).
4. **Im Plan erkennbar** (Grenze aus R6): Eine abziehende Schraffur zeigt in der Auswahl einen
   kleinen Hinweis mit Art und Faktor (z. B. „Abzug · Schornstein · 100 %“). Die Farbe der
   Schraffur selbst bleibt die des Nutzers.
5. Befehlsschicht/MCP: Art und Bezeichnung über dieselbe validierte Aktion wie der Faktor,
   Undo als ein Schritt.

**Abnahme:**

- Tests: Eigenschaft anlegen, ändern, entfernen, Pipette, speichern/laden; Schema 74 und 73
  lesen; `other` ohne Bezeichnung wird abgewiesen; Vorgabefaktor beim Wechsel der Art.
- Browser: Schraffur zeichnen, Art „Schornstein“ wählen, Faktor 100 %; Art auf „Raumhöhe
  1–2 m“ → Faktor springt auf 50 %; Datei speichern und neu laden.

### WS4 – Abzugsart in der Raumliste (WoFlV) aus Höhen, Stützen und Treppen

**Ziel:** Auch die Berechnung über Höhenlinien liefert Arten.

| Quelle in `roomAreaSheet`                  | `kind`           |
| ------------------------------------------ | ---------------- |
| Teil unter 1 m lichter Höhe                | `height_below_1` |
| Teil von 1 m bis unter 2 m                 | `height_1_2`     |
| Stütze (§ 3 Abs. 3)                        | `chimney`        |
| Treppe (§ 3 Abs. 3)                        | `stair`          |
| Balkon/Terrasse/unbeheizt (Wiederholblock) | `room_share`     |
| Eingetragene Korrektur                     | `correction`     |

- `room_share` ist kein Abzug im Sinne der Skizze. Das WoFlV-Programm stellt ihn als
  Raumfaktor dar (Terrasse 25 %, unbeheizt 50 %), nicht als farbige Fläche.

**Abnahme:** bestehende Tests aus R1 erweitert, jede Quelle mit ihrer Art.

### WS5 – Exportdatei bauen (`roomWoflvExport`)

**Ziel:** Eine reine Funktion in `src/application/area-rules/woflv-export.ts` baut das
Datenobjekt aus Projekt und Berechnungsart (`"woflv" | "simple"`). Kein UI, kein Dateizugriff.

1. Aufbau wie in § 3. Zod-Schema `woflvExportSchema` im selben Ordner. Die Funktion prüft ihr
   eigenes Ergebnis dagegen (Fehler = Programmfehler, Test schlägt an).
2. **Reihenfolge:** Geschosse von unten nach oben; Räume je Geschoss nach Raumnummer (wie
   Excel).
3. **Zahlen:** Längen in Metern, auf 4 Nachkommastellen gerundet (0,0001 m). Halbe Zentimeter
   (4,385) bleiben dadurch sichtbar. Flächen in m² auf 4 Stellen. Keine Texte mit Komma: JSON
   hat Dezimalpunkt; die Darstellung macht das WoFlV-Programm.
4. **Unlesbare Räume** (R2: ohne R-Nummer) stehen mit `problem` in der Datei, aber mit
   `included: false`. Sie zählen nicht in die Summen. So sieht das WoFlV-Programm, was fehlt.
5. **Gleiche Eingabe → gleiche Bytes:** keine Zeitstempel im Inhalt außer `exportedAt`, der als
   Parameter hereinkommt (Tests setzen ihn fest). Schlüsselreihenfolge fest, 2 Leerzeichen
   Einrückung, UTF-8 ohne BOM, Zeilenende `\n`.
6. Die Zahlen der Datei sind dieselben wie in Raumliste und Excel (Gegenprobe im Test: Fläche
   je Raum = Fläche Excel).

### WS6 – Knopf „Für WoFlV exportieren (.json)“

1. In beiden Raumlisten (WoFlV und vereinfacht) neben „Excel für WoFlV exportieren“.
2. Gesperrt unter denselben Bedingungen wie der Excel-Knopf. Der Hinweis zu unlesbaren Räumen
   gilt auch hier.
3. **Dateiname** wie `areaTableFileName`, Endung `.woflv.json`
   (z. B. „Musterweg 3d, 22179 Hamburg.woflv.json“). Bei der vereinfachten Liste wird
   „ (vereinfacht)“ vor der Endung angehängt; das behebt die Grenze aus R6 auch für Excel.
4. Desktop: Speichern-Dialog über den vorhandenen Datei-Port. Browser: Download.
5. Kein Eintrag im Undo-Verlauf, keine Modelländerung.

**Abnahme (Browser):** Beispielgebäude aus R2/R3. Export aus beiden Listen. Die Datei öffnet sich
in einem Texteditor; sie wird gegen das Schema geprüft (Testskript, § 5).

### WS7 – Projekt- und Objektangaben in der Datei

1. `project`:
   - aus den Projektangaben: `name`, `address`, `client`, `author`;
   - Ergänzung der Projektangaben um zwei optionale Felder: **`surveyKind`** („vor Ort
     aufgemessen“ | „nach Plänen“) und **`surveyDate`** (Datum). Damit wählt das WoFlV-Programm
     die passenden Vorbemerkungen (Deckblatt Abschnitt 3 „Aufmaß erfolgt am“);
   - leere Felder werden weggelassen, nicht als `""` geschrieben.
2. Die zwei neuen Felder liegen in den Projektangaben. Sind sie Teil des Projektformats, geht
   das mit in **Schema 75** (WS3), nicht in ein eigenes Schema.

### WS8 – Flächenart je Raum (Vorschlag für Wohn-/Nutzfläche)

| `livingArea.use` | `areaKind` in der Datei | `roomFactor`                  |
| ---------------- | ----------------------- | ----------------------------- |
| `living`         | `living`                | 1                             |
| `unheated`       | `living`                | 0,5                           |
| `outdoor`        | `living`                | `outdoorShare` (Vorgabe 0,25) |
| `none`           | `usable`                | 1                             |
| fehlt            | `living`                | 1                             |

- Ein Raum mit `areaKind: "usable"` hat in der vereinfachten Liste trotzdem Schraffurabzüge.
  Im Druck heißt das Ergebnis dann „Nutzfläche“ (Entwurf: Abstellraum DG).
- Ein drittes `areaKind: "none"` (weder noch, z. B. Schacht) ist im Format vorgesehen, die CAD
  erzeugt es noch nicht.

### WS9 – Dokumentation, Beispieldatei, Prüfschema

1. Dieses Dokument wird bei jedem PR fortgeschrieben (Stand je WS, Prüfung, Grenzen) wie
   docs/RAUMLISTE.md.
2. `docs/fixtures/woflv/musterberechnung.woflv.json`: die Musterberechnung aus dem Entwurf
   (Zahlen in § 4). Sie wird von einem Test aus einem Testprojekt erzeugt und Byte für Byte
   verglichen. So bleibt die Beispieldatei immer richtig.
3. `docs/fixtures/woflv/woflv-export.schema.json`: JSON Schema (Draft 2020-12), aus dem
   Zod-Schema erzeugt oder von Hand gepflegt und im Test gegen das Zod-Schema geprüft. Das
   WoFlV-Programm bekommt genau diese beiden Dateien.
4. Nach jedem Merge die üblichen Stellen: Masterplan-Kopf, `docs/STATUSPROTOKOLL.md`,
   `docs/STATUS_ANFORDERUNGEN.md`, `ZWISCHENSTAND.md`, `AUFGABENLISTE.md` (L64–L72).

---

## 3. Dateiformat `.woflv.json`, Version 1

```jsonc
{
  "format": "novikov.woflv",            // fest
  "version": 1,                         // ganze Zahl; neue Pflichtfelder = neue Version
  "generator": { "app": "NOVIKOV CAD", "appVersion": "…", "projectSchema": 75 },
  "exportedAt": "2026-12-04T10:00:00Z",
  "calculation": "woflv",               // "woflv" (Höhenlinien) | "simple" (Schraffuren)
  "project": {
    "name": "…", "address": "…", "client": "…", "author": "…",
    "surveyKind": "onSite",             // "onSite" | "fromPlans", optional
    "surveyDate": "2026-12-01"          // optional
  },
  "floors": [
    { "id": "…", "name": "Kellergeschoss", "order": 0, "elevation": -2.6 }
  ],
  "rooms": [
    {
      "id": "…",                        // stabile Element-ID der CAD (für späteren Abgleich)
      "number": "R-004",
      "name": "Wohnen / Essen",
      "floorId": "…",
      "included": true,
      "problem": null,                  // Text, wenn included = false
      "areaKind": "living",             // "living" | "usable" | "none"
      "roomFactor": 1,
      "frameAngleDeg": 0,
      "outline": [[0, 0], [4.385, 0], …],   // Meter, Rechenrahmen
      "parts": [
        { "index": 1, "shape": "rect", "a": 4.385, "b": 3.4, "area": 14.909,
          "polygon": [[0, 1.9], [4.385, 1.9], [4.385, 5.3], [0, 5.3]] }
      ],
      "netArea": 18.899,                // Summe der Teilflächen (gerundete Zeilen)
      "roundingCorrection": 0.0,
      "deductions": [
        { "letter": "A", "kind": "chimney", "label": "Schornstein",
          "percent": 100, "area": 0.225, "deducted": 0.225,
          "pieces": [ { "index": 1, "shape": "rect", "a": 0.5, "b": 0.45, "area": 0.225,
                        "polygon": [[…]] } ] },
        { "letter": "C", "kind": "height_below_1", "label": "Höhe unter 1 m",
          "percent": 100, "area": 1.7483, "deducted": 1.7483,
          "pieces": [ { "index": 1, … }, { "index": 2, … } ] }
      ],
      "deductionSum": 3.7273,
      "result": 15.1718,                // Gegenprobe; das WoFlV-Programm rechnet selbst
      "notes": [ "…" ]                  // Hinweise der CAD zum Raum (z. B. Teil ohne Decke)
    }
  ],
  "totals": { "living": 38.95, "usable": 43.5 }   // Gegenprobe
}
```

Regeln:

- `kind` der Abzüge: `chimney | lining | niche | stair | height_1_2 | height_below_1 | other |
room_share | correction`. Unbekannte Werte liest das WoFlV-Programm als `other`.
- `label` ist immer gesetzt (Anzeige in der Tabelle). Vorgaben: Schornstein, Vormauerung,
  Nische, Treppe, Höhe 1–2 m, Höhe unter 1 m, Schraffurabzug, Raumanteil, Korrektur.
- Polygone: Liste von `[x, y]`, gegen den Uhrzeigersinn, nicht geschlossen (letzter Punkt ≠
  erster), mindestens 3 Punkte.
- Zusätzliche Felder in späteren Versionen dürfen von älteren Lesern ignoriert werden.

---

## 4. Musterberechnung (Abnahmewerte aus dem Entwurf)

Das Testprojekt der Beispieldatei (WS9) muss genau diese Zahlen ergeben (vereinfachte Liste,
Abzüge über Schraffuren mit Art):

| Geschoss | Raum                     | Teilflächen                          | Abzüge                                                                                                               | Ergebnis |
| -------- | ------------------------ | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | -------- |
| KG       | R-001 Keller (Nutz)      | 4,60 × 3,88; 1,49 × 2,05 → 20,90     | A Schornstein 0,50 × 0,40 = 0,20 (100 %)                                                                             | 20,70    |
| EG       | R-002 Wohnen (Wohn)      | 5,20 × 4,10; 1,20 × 4,10 / 2 → 23,78 | keine                                                                                                                | 23,78    |
| EG       | R-003 Garage (Nutz)      | 3,00 × 6,00 → 18,00                  | keine                                                                                                                | 18,00    |
| DG       | R-004 Wohnen / Essen     | 4,385 × 3,40; 2,10 × 1,90 → 18,90    | A Schornstein 0,50 × 0,45 (100 %); B 1–2 m 4,385 × 0,80 (50 %); C unter 1 m C₁ 1,20 × 0,45 + C₂ 2,685 × 0,45 (100 %) | 15,17    |
| DG       | R-005 Abstellraum (Nutz) | 2,40 × 2,10 → 5,04                   | A Vormauerung 1,20 × 0,20 = 0,24 (100 %)                                                                             | 4,80     |

Summen: Wohnfläche 38,95 m² (KG 0,00 · EG 23,78 · DG 15,17), Nutzfläche 43,50 m² (KG 20,70 · EG
18,00 · DG 4,80).

---

## 5. Prüfung je PR (Mindestumfang)

- Unit-Tests wie bei WS1–WS8 genannt, neue Testdateien in `package.json` → `testFiles`.
- Volle Suite (`timeout 400 npm test`), Typprüfung (`tsc --noEmit -p .` und
  `-p benchmarks/tsconfig.json`), Prettier, Prüfsumme der Geometrie unverändert.
- Ab WS5: Testskript `scripts/check-woflv-export.mjs <Datei>` prüft eine Datei gegen das
  Schema und meldet Summenabweichungen (Teilflächen ↔ `netArea`, Abzüge ↔ `deductionSum`,
  Räume ↔ `totals`).
- Ab WS6: Abnahme im Browser mit dem Testprojekt aus § 4 und einem echten Projekt des
  Nutzers; Ergebnis in diesem Dokument festhalten.

## 6. Nicht Teil der CAD-Aufgaben

Diese Punkte liegen im WoFlV-Programm und werden dort geplant:

- Import der `.woflv.json` neben dem Excel-Import, Abgleich mit vorhandenen Räumen;
- eigene Nachrechnung und Hinweis bei Abweichung;
- Anrechnungsfaktor je Teilfläche (Spalte „Anrechnung“ in der Tabelle Netto-Grundfläche,
  Entwurf 04.12.2026): wird im WoFlV-Programm gewählt; die CAD liefert dafür keinen Wert;
- Skizzen zeichnen (Bemaßung, Schraffurfarben je `kind`, Buchstaben, Teilnummern);
- Drucklayout nach Entwurf, Seitenumbruch (ein Raum wird nie geteilt, Geschossband mit
  „Fortsetzung“), Zusammenfassung mit Räumen;
- Einstellungen: Liste der Abzugsarten mit Vorgabefaktor, Vorbemerkungen Aufmaß/Pläne.

## 7. Grenzen und offene Punkte

- Räume sind weiter keiner Wohnung zugeordnet. Die Datei gilt für das ganze Projekt. Eine
  spätere Version kann `units` (Wohnungen) ergänzen.
- Trapez mit zwei schrägen Kanten (Grenze R1): Die Teilflächen stimmen in der Fläche, ihre Maße
  sind aber keine Wandmaße. Die Skizze zeigt das ehrlich als Rechteck plus Dreieck.
- Höhenzone mit Loch (Gaube) ergibt mehrere Teile: In der Datei sind das mehrere `pieces`, im
  Druck C₁, C₂, C₃ …
- `frameAngleDeg`: Die Skizze ist im Rechenrahmen gezeichnet, nicht genordet (Nutzerentscheidung
  im Entwurf: Hinweis „genordet“ entfernt).

## 8. Stand der Umsetzung

### WS1 – Teilflächen mit Lage und Form (umgesetzt, PR758)

- `AreaPart` hat jetzt `shape` („rect“ | „triangle“), `polygon` (Ecken im Rechenrahmen, gegen
  den Uhrzeigersinn; `null` bei einer Zeile ohne Form, etwa einem eingetragenen Zuschlag) und
  `index` (1, 2 … je Block). Ein Dreieck beginnt mit seiner rechtwinkligen Ecke; seine Katheten
  sind die Maße der Zeile.
- `RoomAreaSheet` hat `frame: { angleDeg, origin }` und `outline` (Umriss im Rahmen).
  `roomFrame(points)` und `toFrame(frame, p)` in `area-rules/area-sheet.ts`.
- **Winkel des Rahmens:** `outlineParts` schneidet entlang oder quer, je nachdem, was weniger
  Zeilen gibt. Beide Schnitte liegen in einem Rahmen achsparallel, der um Vielfache von 90° davon
  abweicht. Ausgegeben wird deshalb der Winkel **zwischen −45° und 45°**: Die Skizze steht so nah
  wie möglich wie im Plan.
- **Abzüge** tragen ihre Teile schon jetzt mit Polygon im Rahmen des Raums (Grundlage für WS2;
  Buchstaben, Art und Teilnummern folgen dort).
- Zeilen, Maße, Reihenfolge, Summen, Excel-Datei und Prüfsumme der Geometrie sind unverändert.

**Prüfung:** `area-rules/area-parts.test.ts` (4 Tests): Rechteck, L, U, schräge Wand, zwei
schräge Wände, Dreieck, Keller mit Erker, gedrehtes Gebäude. Die Polygone liegen im Umriss,
überdecken ihn ohne Lücke und Überlappung (Toleranz 1e-6 m²), jedes so groß wie seine Zeile,
gegen den Uhrzeigersinn. Rechtecke liegen achsparallel, Dreiecke beginnen am rechten Winkel.
Gedreht um 30° und −20° gibt es dieselben Polygone wie ungedreht; 90° und 135° den Winkel 0°
bzw. −45°. Abzug einer Schraffur im gedrehten Raum liegt im Rahmen an der richtigen Stelle.
Insgesamt 1951 Tests. Keine Abnahme im Browser: WS1 ändert nichts an der Oberfläche.

**Grenzen WS1:**

- Bei einem Abschnitt mit zwei schrägen Kanten ist das „Rechteck“ als Polygon ein
  Parallelogramm gleicher Fläche (Grenze aus R1: Die Maße sind dort keine Wandmaße).
- Teile eines Abzugs sind in ihrem eigenen Rahmen geschnitten und dann in den Rahmen des Raums
  gedreht; liegt der Abzug schräg zum Raum, sind seine Rechtecke in der Skizze schräg.

### WS2 – Abzüge mit Buchstaben, Art und Fläche (umgesetzt, mit WS4; PR759)

- `AreaDeduction` hat jetzt `letter` (A, B, C … je Raum in der Reihenfolge der Blöcke, nach Z
  weiter mit AA, AB …; `deductionLetter`), `kind` (`AREA_DEDUCTION_KINDS`) und `area` (ganze
  Fläche des Blocks vor dem Faktor) neben `sum` (was abgeht).
- Die Teile eines Abzugs tragen Polygon im Rahmen des Raums und Nummer 1, 2 … (aus WS1); ein
  Abzug aus getrennten Stücken ist **ein** Buchstabe mit mehreren Teilen (Druck: C₁, C₂).
- Überlappende Schraffuren: Es stehen die bereinigten Teile in der Datei, die Polygone
  überlappen sich nicht.
- Eingetragene Abzüge ohne Maße: `kind: "correction"`, `polygon: null`.
- **WS4 gleich mit erledigt**, weil die Rechnung die Quelle jedes Blocks ohnehin kennt:
  Höhe unter 1 m → `height_below_1`, 1 m bis unter 2 m → `height_1_2`, Stütze → `chimney`,
  Treppe → `stair` (neues Feld `kind` an `AreaBlocker`), Balkon/Terrasse/unbeheizt →
  `room_share`, Eingabe → `correction`. Schraffuren der vereinfachten Liste sind bis WS3
  `other`.
- Zeilen, Summen, Excel-Datei und Prüfsumme unverändert.

**Prüfung:** `area-rules/area-deductions.test.ts` (5 Tests): Buchstaben bis AAA; Raum 4 × 5 m
unter der Dachschräge mit A (unter 1 m, x 0–1) und B (1–2 m, x 1–2), Polygonfläche = `area`,
keine Überlappung; Schraffur über zwei Räumen, jeder Raum sein Stück in seinem Rahmen; zwei
überlappende Schraffuren ohne Überlappung der Polygone; U-Raum mit einem Abzug aus zwei Teilen;
Art je Quelle (Treppe, sonstige Sperrfläche, Eingabe, Terrasse). Insgesamt 1956 Tests. Keine
Abnahme im Browser: keine Änderung an der Oberfläche.

### WS3 – Abzugsart an der Schraffur, Schema 75 (umgesetzt, PR760)

- `areaDeduction` der Schraffur: `{ percent, kind?, label? }`. Arten in
  `HATCH_DEDUCTION_KINDS` (Domäne) mit Name, Kurzname und Vorgabefaktor: Schornstein (100 %),
  Vormauerung (100 %), Nische (100 %), Treppe (100 %), Höhe 1–2 m (50 %), Höhe unter 1 m
  (100 %), Sonstige (100 %, **Bezeichnung nötig**). Ohne Art heißt der Abzug „Schraffurabzug“
  (Dateien vor Schema 75).
- **Projektformat Schema 75.** Schema 74 wird unverändert gelesen (`projectV74Schema`).
  Ein Programm mit Schema 74 kann Dateien dieses Stands nicht öffnen.
- **WS7 im selben Schema:** Die Projektangaben kennen `surveyKind` („onSite“ | „fromPlans“) und
  `surveyDate` (JJJJ-MM-TT). Bedienfelder dafür folgen mit WS7.
- Bedienung (`HatchDeductionFields`, im Werkzeug und in den Eigenschaften): Auswahl „Abzugsart“,
  Feld „Bezeichnung“ (ersetzt in der Liste den Kurznamen der Art), Faktor. Wechsel der Art setzt
  den Faktor auf ihren Vorgabewert, danach frei änderbar. Fehlt bei „Sonstige“ die Bezeichnung,
  ist das Feld markiert und die Eigenschaften melden „Ein sonstiger Abzug braucht eine
  Bezeichnung.“ (vorher kam die Meldung der Prüfung als rohes JSON).
- **Im Plan:** Eine gewählte abziehende Schraffur zeigt über ihrer linken oberen Ecke den Hinweis
  „Abzug · Schornstein · 100 %“.
- Raumliste (vereinfacht): Kopf je Block „Abzug A: Schornstein (gekennzeichnet)“; Art im
  Rechenkern (`kind`). Die Excel-Datei bleibt wie gehabt bei „Schraffurabzug“ je Block.
- Befehlsschicht: Art und Bezeichnung laufen über dieselbe geprüfte Aktion wie der Faktor
  (`previewHatch` „update“), ein Rückgängig-Schritt. Einen MCP-Befehl für Schraffuren gibt es
  nicht; daran ändert WS3 nichts.

**Prüfung:** `area-rules/hatch-kind.test.ts` (4 Tests): Arten und Vorgaben, Namen und Hinweis;
Liste mit A Schornstein, B ohne Art, C mit eigener Bezeichnung, Fläche 16,3; setzen, ändern,
„Sonstige“ ohne Bezeichnung / unbekannte Art / leere Bezeichnung abgewiesen, Pipette, entfernen;
Schema 75 speichern und lesen, Schema 74 lesen, Aufmaßdatum in anderer Form abgewiesen.
Insgesamt 1960 Tests.

**Abnahme im Browser (04.12.2026):** Testprojekt mit zwei Räumen, Schornstein 0,5 × 0,4 m und
einem Streifen 1 × 5 m ohne Art. Streifen gewählt: Felder Abzugsart, Bezeichnung, Faktor
sichtbar. Art „Raumhöhe 1–2 m“ → Faktor 50, Hinweis im Plan „Abzug · Höhe 1–2 m · 50 %“.
„Nische“ → 100. „Sonstige“ ohne Bezeichnung → Feld markiert, Meldung lesbar. Bezeichnung
„Kaminzug Küche“, Faktor 80 → Hinweis „Abzug · Kaminzug Küche · 80 %“. Raumliste (vereinfacht):
„Abzug A: Schornstein“ 0,2000, „Abzug B: Kaminzug Küche“ 5,0000 zu 80 % = 4,0000, Raum
15,8000 m². Keine Fehler in der Konsole. Speichern und Laden nur im Test geprüft, nicht im
Browser.

**Grenzen WS3:** Der Hinweis im Plan steht nur bei gewählter Schraffur; die Schraffur selbst
behält die Farbe des Nutzers. Das Feld „Bezeichnung“ übernimmt erst beim Verlassen oder mit
Enter, wie die anderen Textfelder der Eigenschaften.

### WS5 – Exportdatei bauen (umgesetzt, mit WS8; PR761)

- `roomWoflvExport(project, calculation, { exportedAt, appVersion })` und
  `serializeWoflvExport` in `src/application/area-rules/woflv-export.ts`, Zod-Schema
  `woflvExportSchema` daneben. Aufbau wie § 3; die Funktion prüft ihr Ergebnis gegen das
  Schema.
- Grundlage ist `roomAreaTable`: dieselben Räume, dieselbe Reihenfolge (Geschosse von unten,
  Räume nach Nummer), dieselben Zahlen wie Raumliste und Excel-Datei.
- Zahlen auf 4 Stellen, Ecken als `[x, y]` auf 4 Stellen, nie „-0“. `elevation` des Geschosses
  ist `null`, wenn eine Geschosshöhe fehlt. Leere Projektangaben fehlen in der Datei.
- Räume ohne lesbare Nummer: `included: false` mit `problem`, nicht in `totals`.
- **WS8 gleich mit:** `areaKind` „usable“ für Räume „keine Wohnfläche“ (Keller, Garage), sonst
  „living“. `roomFactor` ist der Anteil, mit dem **diese Berechnung** den Raum zählt: in der
  WoFlV-Liste 0,5 (unbeheizt) bzw. der Balkonanteil (Vorgabe 0,25), in der vereinfachten Liste
  immer 1, weil sie keine Raumart kennt. Abweichung von der Tabelle in WS8: dort stand der Anteil
  für beide Listen.
- **Kein doppelter Ansatz:** In der WoFlV-Liste steht der Anteil zusätzlich als Abzug
  `room_share` (z. B. Terrasse: Abzug 75 %). `result` enthält ihn schon. Das WoFlV-Programm
  zeigt `roomFactor` an, rechnet aber entweder über ihn oder über den Abzug, nicht über beide.

**Prüfung:** `area-rules/woflv-export.test.ts` (4 Tests): Kopf, Projektangaben ohne leere
Felder, Geschosse mit Höhe, Räume mit Art und Faktor, Teilfläche 4,385 × 3,40 mit Polygon,
Schornstein A, Dachschräge 50 %, Summen; je Raum dasselbe Ergebnis wie die Excel-Datei (beide
Berechnungen), Teilflächen = `netArea`, Abzüge = `deductionSum`; Terrasse mit Faktor 0,25 und
Abzug 75 %; Raum mit alter Nummer außerhalb der Summen; gleiche Eingabe = gleiche Bytes, kein
BOM, kein „-0“, Schema weist fremde Felder und Arten ab. Insgesamt 1964 Tests. Keine Abnahme im
Browser: noch kein Knopf (WS6).

### WS6 – Knopf „Für WoFlV exportieren (.json)“ (umgesetzt, PR762)

- In beiden Raumlisten neben „Excel für WoFlV exportieren“, gesperrt wie dieser, wenn kein Raum
  in die Datei kann. Der Hinweis zu unlesbaren Räumen nennt jetzt auch die .json-Datei („zählt
  in der .json-Datei nicht mit“).
- **Dateiname** `areaTableFileName(project, { mode, extension })`: Adresse, sonst Name, sonst
  „NOVIKOV-Raumliste“; die vereinfachte Liste hängt „ (vereinfacht)“ an, **auch bei der
  Excel-Datei** (behebt die Grenze aus R6). Beispiel: „Musterweg 3d, 22179 Hamburg
  (vereinfacht).woflv.json“.
- Speichern wie beim Excel-Export über den Download des Browsers; in der Desktop-App gilt das
  Download-Verhalten von Electron wie beim Excel-Export (in der App nicht geprüft). Der Datei-Port der App (`saveAs`) ist für Projektdateien
  gebaut (Titel, Liste der zuletzt geöffneten Dateien) und wird hier nicht benutzt.
- Kein Undo-Schritt, keine Modelländerung. `exportedAt` ist die Zeit des Klicks.
- **appVersion „0.0.0“:** Das Programm hat noch keine Versionsnummer (package.json hat kein Feld
  `version`); `NOVIKOV_APP_VERSION` in `woflv-export.ts`.
- Die Knopfzeile bricht bei schmalem Fenster um.

**Prüfung:** Test für die Dateinamen in `woflv-export.test.ts`. Insgesamt 1965 Tests.

**Abnahme im Browser (04.12.2026):** Testprojekt aus WS3 (zwei Räume, Schornstein,
Schraffurabzug), Adresse „Musterweg 3d, 22179 Hamburg“. Aus beiden Listen exportiert, der
Download abgefangen und im Browser gegen `woflvExportSchema` geprüft: „Musterweg 3d, 22179
Hamburg.woflv.json“ (WoFlV, 32,00 m²) und „… (vereinfacht).woflv.json“ (R-001 14,80 m² mit A
Schornstein 0,20 und B Schraffurabzug 5,00, Summe 26,80 m²). Excel-Knopf schlägt „… (vereinfacht).xlsx“
vor. Knopfzeile bei 1000 px Breite umgebrochen, nichts abgeschnitten. Nicht geprüft: Speichern
in der Desktop-App.

### W1–W3 – Fast rechte Winkel (umgesetzt, 06.12.2026)

Auftrag aus der WoFlV-App vom 06.12.2026: Wände mit 89,99° statt 90° ergeben schmale Splitter-Teilflächen, Versätze von Millimetern („0,00⁶“) und Teilflächen, die kein exaktes Rechteck a × b sind.

- **W1 – Fang beim Zeichnen:** siehe docs/ZAHLEN_RUNDUNG.md, ZR4 (Vorgabe ± 0,1°, einstellbar, aus = 0).
- **W2 – Prüfung vor dem Export:** `nearRightFindings` in `src/application/area-rules/right-angles.ts`.
  - Erfasst wird jede Wand eines Raums, die im Rechenrahmen über 0 (ab 0,0001°) und bis 0,5° von der Achse abweicht.
  - „Für WoFlV exportieren (.json)“ zeigt dann das Fenster „Fast rechte Winkel“, z. B. „R-002: Wand oben 89,87° (Versatz 10 mm)“. Der Winkel ist der zur geraderen Nachbarwand, an deren gemeinsamer Ecke.
  - **Begradigen** schiebt den Endpunkt der Wand entlang der folgenden Wand, so dass diese ihre Richtung behält. Läuft die folgende Wand in dieselbe Achse, wird stattdessen der Anfangspunkt entlang der vorigen Wand verschoben.
  - **Alle begradigen** wiederholt das für alle Räume. Beides ist ein Rückgängig-Schritt und ändert den Raumumriss, nicht die Wände.
  - **Ohne Begradigen exportieren:** Im Raum steht unter `notes` „fast rechter Winkel: 89,87°“.
  - Ohne Befund speichert der Knopf wie bisher sofort.
- **W3 – Bereinigen beim Export:** `squaredOutline` und `squaredProject`; die Datei rechnet mit dem bereinigten Umriss.
  - Eine Wand wird exakt in die Achse gelegt, wenn sie höchstens 0,1° abweicht oder ihr Splitter (Länge² · tan(Abweichung) / 2) unter 0,05 m² bleibt.
  - Die Punkte an solchen Wänden teilen sich den Mittelwert ihrer Koordinate, auf halbe Zentimeter gerundet. Ein Viereck mit fast rechten Ecken wird so ein exaktes Rechteck, seine Seiten sind die gemittelten Gegenseiten. Splitter gehen in der Nachbarfläche auf.
  - `outline`, `parts`, `netArea`, `roundingCorrection`, Abzüge und `result` kommen aus dem bereinigten Umriss, die App rechnet also ohne Abweichung nach.
  - Hinweise in `notes`: „Fast rechte Winkel sind in dieser Datei begradigt.“ und, wo die Fläche abweicht, „Fläche in der Raumliste der CAD (ohne Begradigen): 5,0114 m²“.

**Prüfung:**

- Tests in `right-angles.test.ts` (6) und `src/application/snapping/right-angle.test.ts` (5).
- Abnahme-Wert: 89,99° ergibt dieselben Teile, denselben Umriss, dieselbe `netArea` und dasselbe `result` wie 90°.
- Insgesamt 2002 Tests.

**Abnahme im Browser (06.12.2026):** zwei Räume, 1 Pixel schräg gezeichnet, R-001 mit Fang, R-002 ohne.

- Das Prüffenster nannte nur R-002 („Wand oben 89,87° (Versatz 10 mm)“).
- Ohne Begradigen hatte die Datei für R-002 ein Rechteck 1,075 × 4,6712 statt Rechteck plus Dreieck, dazu die drei Hinweise.
- Nach „Begradigen“ war R-002 in der Raumliste ein Rechteck 1,0780 × 4,6712 und das Fenster meldete „Alle Winkel sind jetzt exakt.“; die Datei hatte keinen Winkel-Hinweis mehr. Rückgängig stellte das Dreieck wieder her.
- Fotos in `Claude_Ablage_Code/NOVIKOV-Winkel-Abnahme-2026-12-06`.

**Grenzen W1–W3:**

- Begradigen ändert den Raumumriss, nicht die Wände; ein neu erkannter Raum hat den schiefen Winkel wieder.
- W1 gilt beim Zeichnen; Ziehen an Griffpunkten fängt fast rechte Winkel noch nicht.
- W3 bereinigt nur die Datei: Raumliste und Excel zeigen weiter die exakte Geometrie. Die Rundung auf halbe Zentimeter kann die Fläche der Datei um einige cm² von der Raumliste abweichen lassen; das steht dann in `notes`.
- Abzugsflächen (Schraffuren, Stützen) werden nicht eigens begradigt, nur am bereinigten Raum beschnitten.
