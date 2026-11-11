# Automatische Bemaßung (PR-M1, 11.11.2026)

Nutzervorgabe 11.11.2026: „Bemaße mein ganzes Gebäude einmal neu, weil der Kunde eine Anpassung
am Fenster gemacht hat“ – das soll in Sekundenbruchteilen gehen. Die Regel stammt vom 31.10.2026
(docs/MASSKETTE.md): 1. Kette Vorsprünge, 2. Rohbauöffnungen, 3. Wandstärken und Räume, 4. Gesamtmaß.

Grundsatz: Die Bemaßung **rechnet das Programm**, nicht eine KI. Sie ist ein Befehl des Katalogs
(docs/BEFEHLSSCHICHT.md) und damit per Text, Sprache, später per Knopf und über MCP von einer KI
aufrufbar. Gleiches Modell, gleiche Ketten.

## Stand

| PR    | Inhalt                                                             | Stand     |
| ----- | ------------------------------------------------------------------ | --------- |
| PR-M1 | Rechenkern, Befehl `dimension.auto`, „Neu bemaßen“, Dateiformat 71 | PR734     |
| PR-M2 | Knopf beim Maßkettenwerkzeug, Vorschau im Plan, Bemaßungsvorlage   | PR736     |
| PR-M3 | Abnahme am großen Gebäude, Feinschliff                             | dieser PR |

## Bedienung

- In die Befehlszeile tippen oder sprechen:
  - „Gebäude bemaßen“ oder „Alles neu bemaßen“ – alle Geschosse
  - „EG bemaßen“ oder „Bemaße das Obergeschoss neu“ – ein Geschoss
- Die Vorschau nennt je Geschoss die Zahl der Ketten und wie viele automatische ersetzt werden.
- **Übernehmen** schreibt alles als **einen** Rückgängig-Schritt.

## Knopf, Vorschau im Plan, Bemaßungsvorlage (PR-M2)

- **Knopf:** In der Leiste des Maßkettenwerkzeugs steht vorn „Automatisch bemaßen“ mit
  **Geschoss** (dieses Geschoss), **Gebäude** (alle Geschosse) und **Vorlage …**. Die Knöpfe
  nutzen denselben Befehl wie der Textsatz: Die Befehlsleiste zeigt die Vorschau, „Übernehmen“
  schreibt einen Rückgängig-Schritt.
- **Vorschau im Plan:** Solange die Vorschau offen ist, liegen die neuen Ketten des
  Arbeitsgeschosses blau im Plan. Automatische Ketten, die ersetzt werden, sind währenddessen
  ausgeblendet; Handketten bleiben sichtbar. „Abbrechen“ lässt alles, wie es war. Das gilt für
  Knopf und Textbefehl.
- **Bemaßungsvorlage** (Fenster „Vorlage …“): die Regel des Projekts.
  - **Ketten:** jede an- oder ausschalten, Reihenfolge per Pfeil (vom Gebäude nach außen).
  - **Seiten:** unten, oben, links, rechts.
  - **Abstände:** erste Kette 5 bis 100 mm, Kettenabstand 3 bis 50 mm, auf dem Papier.
  - **Darstellung** der automatischen Ketten: Begrenzung, Maßzahl, Schrift, Hilfslinie. Ohne
    Angabe gelten die Vorgaben der Maßkette.
  - **Im Projekt speichern:** ein Rückgängig-Schritt, reist mit der Datei (Dateiformat 72).
  - **Bürostandard:** „Als Bürostandard speichern“ legt die Regel auf diesem Rechner ab,
    „Bürostandard laden“ holt sie ins Fenster, „Standardregel“ die eingebaute Regel. Ein neues
    Projekt startet mit dem Bürostandard.
- Vorhandene Ketten ändern sich nicht durch das Speichern der Vorlage, sondern erst mit „neu
  bemaßen“. Dabei verschwinden auch die automatischen Ketten einer abgeschalteten Seite.

## Die Ketten

Je Geschoss und je Gebäudeseite (unten, oben, links, rechts), vom Gebäude nach außen:

| Nr. | Kette                 | Was gemessen wird                                                                      |
| --- | --------------------- | -------------------------------------------------------------------------------------- |
| 1   | Vorsprünge            | alle Versprünge der Außenkontur, von dieser Seite gesehen                              |
| 2   | Öffnungen             | Rohbaumaße der Fenster und Türen in der Fassade, mit den Pfeilern und Gebäudeecken     |
| 3   | Wandstärken und Räume | beide Flächen jeder Wand, die quer auf die Fassade trifft: Wandstärke, lichtes Raummaß |
| 4   | Gesamtmaß             | von Außenkante zu Außenkante                                                           |

- Eine Kette ohne eigene Aussage entfällt: keine Vorsprünge, keine Öffnungen auf dieser Seite,
  oder dieselben Stationen wie eine andere Kette. Die übrigen rücken auf.
- **Lage:** Die erste Kette liegt 15 mm, jede weitere 8 mm weiter außen – auf dem **Papier**. Im
  Modell ergibt das beim Maßstab 1:100 1,50 m und 0,80 m, bei 1:50 die Hälfte. Maßgeblich ist der
  Ausgabemaßstab des Geschossplans.
- Alle Ketten einer Seite liegen außerhalb der äußersten Wandfläche, auch vor zurückspringenden
  Gebäudeteilen.
- Die Maßhilfslinien beginnen an der Außenfläche der Fassade an dieser Stelle.
- Die Ketten liegen auf der Ebene „Bemaßung“ und sind gewöhnliche Maßketten: auswählbar,
  verschiebbar, löschbar, mit der üblichen Darstellung.

## Neu bemaßen

- Automatisch erzeugte Ketten tragen eine Markierung `auto` mit Seite und Kette.
- „Neu bemaßen“ ersetzt genau die markierten Ketten der bemaßten Geschosse. Von Hand gezeichnete
  Ketten bleiben.
- **Von Hand bearbeitet = deine Kette.** Die Markierung fällt weg, sobald du eine automatische
  Kette
  - in Punkten, Lage der Maßlinie oder Richtung änderst (Punkt hinzufügen, entfernen, Maßlinie
    verschieben),
  - verschiebst, drehst oder spiegelst,
  - kopierst (die Kopie ist immer deine).

  Eine reine Darstellungsänderung (Begrenzung, Maßzahl, Schrift, Ebene) behält die Markierung.

- Die Ketten wandern nicht von selbst mit dem Modell mit (Nutzerentscheidung 31.10.2026). Nach
  einer Änderung löst du „Neu bemaßen“ aus.

## Umsetzung

- `src/application/dimensions/auto.ts`
  - `autoStoreyDimensions(storey, maßstab, regel)` – reine Geometrie. Jede Seite wird in ein
    gemeinsames Achsensystem gedreht (entlang der Fassade, in die Tiefe), sodass alle vier Seiten
    dieselbe Rechnung nutzen.
    - Die Wandkörper mit ihren Eckanschlüssen (`connectedWallContours`) werden zu Rechtecken.
    - Die **Silhouette** ist je Abschnitt entlang der Fassade die äußerste Wandfläche. Flächen,
      die weniger als 5 mm auseinanderliegen, gelten als eine Ebene.
    - Aus Silhouette, Öffnungen der Fassadenwände und den quer anstoßenden Wänden entstehen die
      Stationen der vier Ketten.
  - `previewAutoDimensions(project, { storeyId? }, newId)` – ersetzt die markierten Ketten der
    Geschosse, eine geprüfte Momentaufnahme für das ganze Gebäude.
  - `AUTO_DIMENSION_RULE` – die eingebaute Regel; `projectDimensionRule(project)` gibt die
    Regel des Projekts (`dimensionRule`) oder diese.
- `src/domain/elements/dimension/model.ts` – `autoDimensionRuleSchema`: Ketten und Seiten je
  höchstens einmal und mindestens eine, Abstände in Grenzen, Darstellung optional.
- `src/application/dimensions/actions.ts` – `setDimensionRule`, geprüft wie jede
  Modelländerung.
- `src/interop/dimension-rule-storage.ts` – Bürostandard im lokalen Speicher des Browsers bzw.
  Programms; beim Lesen geprüft, Ungültiges wird nie zur Regel.
- `DimensionRuleDialog.tsx`, `DimensionToolFields.tsx` (Knöpfe), `BimPlan.tsx` und
  `PlanSceneRun.tsx` (Vorschau: `dimensionPreview`, `hiddenDimensionIds`).
- **Dateiformat 72:** `dimensionRule` am Projekt. 71er-Dateien laden unverändert ohne Regel;
  eine 71er-Datei mit Regel wird abgelehnt.
- `src/application/commands/catalog.ts` – Befehl `dimension.auto` (Parameter `storey`, optional).
- `src/application/commands/text.ts` – `commandFromText`: Sätze mit „bemaßen“ oder „vermaßen“.
  Unbekannte Wörter („Fenster bemaßen“) geben eine Meldung mit Beispielen statt einer Vermutung.
- `AiCommandBar.tsx` – Vorschau eines Katalogbefehls mit „Übernehmen“; `CadWorkspace.tsx`
  übernimmt über `applyCommand` nur für den geprüften Modell-Stand.
- **Dateiformat 71:** `auto` an Maßketten der Geschosse. Dateien im Format 70 laden unverändert;
  eine 70er-Datei mit der Markierung wird abgelehnt. Maßketten in Zeichnungen und Layouts tragen
  sie nie.

## Prüfung

- `src/application/dimensions/auto.test.ts` (11 Tests):
  - Rechteckhaus auf allen vier Seiten, Lage der Ketten bei 1:100 und 1:50
  - Öffnungen mit Pfeilern; L-förmiges Haus mit Vorsprungskette; Innenwand mit Raummaßen
  - schräge Wände werden gezählt und ausgelassen
  - ganzes Gebäude als ein Rückgängig-Schritt; Handketten bleiben; neu bemaßen nach
    Fensteränderung
  - von Hand bearbeitete, verschobene und kopierte Ketten
  - ein Geschoss, unbekanntes Geschoss, leeres Gebäude
  - Dateiformat 71 und 70
  - Befehl mit Fehlercodes und veraltetem Stand, Sätze für Text und Sprache
- Insgesamt 1855 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (11.11.2026):** Haus mit vier 36-cm-Wänden gezeichnet.
  - „Gebäude bemaßen“: Vorschau „Erdgeschoss bemaßen: 8 Maßketten“. Nach Übernehmen rundum
    36 · 3,99 · 36 mit 4,71 und 36 · 2,97⁵ · 36 mit 3,69⁵.
  - Fenster in die untere Wand gesetzt, „Gebäude neu bemaßen“: Vorschau „9 Maßketten, ersetzt 8
    automatische“. Unten neu 1,34 · 1,20 · 2,17, die anderen Ketten rücken nach außen.
  - Rückgängig stellt mit einem Schritt die acht Ketten wieder her. Keine Konsolenfehler.

### Prüfung PR-M2

- `auto.test.ts` (jetzt 14 Tests): Vorlage mit geänderter Reihenfolge, abgeschalteten Ketten
  und Seiten, anderen Abständen und Darstellung; ungültige Vorlagen; Rückgängig; Dateiformat 72
  und 71; Bürostandard lesen, schreiben, kaputte Inhalte.
- Insgesamt 1860 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (11.11.2026)** an der 3-m-Wand mit Fenster:
  - Knopf „Geschoss“: Vorschau „Erdgeschoss bemaßen: 6 Maßketten“, die Ketten liegen blau im
    Plan; „Abbrechen“ entfernt sie, das Modell bleibt unverändert.
  - Vorlage: Gesamtmaß an die erste Stelle, Seite „oben“ aus, als Bürostandard und im Projekt
    gespeichert. Danach Vorschau mit 4 Ketten: unten 3,00 innen und 90 · 1,20 · 90 außen, oben
    keine, links und rechts 36. Übernommen.
  - Seite neu geladen: Das neue Startprojekt zeigt im Vorlagenfenster den Bürostandard
    (Gesamtmaß zuerst, „oben“ aus).

## Abnahme am großen Gebäude (PR-M3)

**Testmodell** (`benchmarks/auto-dimension-fixture.ts`): eine Schule in E-Form, 60 × 36 m, fünf
gleiche Geschosse. Hauptriegel mit Flur und acht Klassenräumen, drei Flügel mit je drei Räumen.
130 Wände (Außenwände 36,5 cm, Flurwand 17,5 cm, Trennwände 11,5 cm), 375 Fenster, 40 Türen.

| Messung                          | Ergebnis                        |
| -------------------------------- | ------------------------------- |
| ganzes Gebäude bemaßen           | rund 25 ms (5 Läufe: 24 bis 32) |
| neu bemaßen (65 Ketten ersetzen) | rund 27 ms                      |
| Ketten                           | 65, je Geschoss 13              |
| kleinstes Maß                    | 11,5 cm (Trennwand)             |
| ausgelassene Wände               | keine                           |

Nachrechnen: `node --experimental-strip-types benchmarks/auto-dimension-run.ts [bild.svg]`. Mit
Dateiname schreibt das Skript das Erdgeschoss mit seinen Ketten als einfaches Planbild.

**Befund am Planbild:**

- Von oben zeigt die Vorsprungskette die drei Flügel (12,36⁵ · 11,63⁵ · 12,36⁵ · 11,63⁵ ·
  12,36⁵), darüber Öffnungen, Wandstärken und das Gesamtmaß 60,36⁵. Von unten, links und rechts
  ist der Umriss glatt, dort gibt es keine Vorsprungskette.
- Unten: 16 Fenster zu 2,01 m mit ihren Pfeilern; acht Klassenräume zwischen den 11,5-cm-Wänden.
- Jede Kette summiert sich auf das Gesamtmaß ihrer Seite.

**Feinschliff in diesem PR – Maßzahl ohne Platz:** Ist ein Abschnitt zu kurz für seine Maßzahl
(11⁵, 36⁵ bei 1:100), steht die Zahl auf der anderen Seite der Maßlinie: unter einer
waagerechten, rechts einer senkrechten Kette. So stoßen kurze Maße nicht mehr an ihre Nachbarn.
Gilt für alle Maßketten (`dimensionFigureFits`, `DimensionGraphic.tsx`). Im Programm geprüft an
der 3-m-Wand bei 1:200: „1,20“ steht unter der Linie, nichts überdeckt sich.

**Bekannte Lücke, nächster Ausbauschritt:** Fenster in Wänden, die von keiner der vier Seiten
aus die äußerste Fläche bilden, bekommen keine Kette. Bei der Schule sind das die Seitenwände
der beiden Rücksprünge zwischen den Flügeln (24 von 75 Fenstern je Geschoss); dasselbe gilt für
Innenhöfe. Dafür braucht es eigene Ketten im Rücksprung.

**Nicht geprüft:** Die Schule lief durch denselben Rechenkern und wurde als einfaches Planbild
angesehen, nicht im Programm selbst geladen (die Abnahme im Browser kann keine Datei hochladen).
Ein echtes Projekt des Nutzers oder ein IFC-Import ist nicht bemaßt worden.

Regressionstest: `benchmarks/auto-dimension.test.ts` (Ketten, Maße, Summen, alle Geschosse
gleich, Zeit unter einer Sekunde).

## Grenzen

- Nur waagerechte und senkrechte Wände. Schräge Wände werden ausgelassen und in der Vorschau
  gezählt („2 schräge Wände nicht bemaßt“).
- Innenhöfe und die Seitenwände von Rücksprüngen bekommen keine eigenen Ketten (siehe Abnahme
  am großen Gebäude). Mehrere getrennte Baukörper werden je Seite gemeinsam
  bemaßt, mit der Lücke als Maß in der Vorsprungskette.
- Nur Grundrisse der Geschosse; keine Schnitte, Ansichten, Zeichnungen und Layouts.
- Keine Höhenangaben (Brüstung, Sturz) an den Öffnungsmaßen.
- Stützen und freie Bauteile gehen nicht in die Ketten ein.
- Eine Vorlage je Projekt; keine eigenen Regeln je Geschoss, keine benannten Vorlagen.
- Die Vorschau im Plan zeigt das Arbeitsgeschoss; die Ketten anderer Geschosse nennt nur der
  Text.
