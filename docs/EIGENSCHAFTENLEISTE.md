# Reihenfolge in der Leiste „Werkzeugeigenschaften“

Nutzerentscheidung vom 09.11.2026 („Go“ zur Änderungskarte E1–E5): Was die meisten Werkzeuge und Bauteile gemeinsam haben, steht vorn; was nur ein Werkzeug hat, steht hinten. Die Leiste oben zeigt bei einem aktiven Werkzeug dessen Vorgaben und bei einem ausgewählten Element zuerst dessen Ebene (`LayerProperties`), dann seine Eigenschaften (`BimInspector`).

## E1 – Die Reihenfolge

Jedes Werkzeug und jede Bauteilart zeigt seine Felder Block für Block in dieser Reihenfolge. Das gilt im Quelltext selbst, nicht nur optisch, damit auch die Tabulatortaste ihr folgt.

| Platz | Block               | Vorkommen (gezählt am 09.11.2026) | Beispiele                                                                                      |
| ----- | ------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| 0     | Erstellung          | 5 Werkzeuge                       | Erstellungsart, Zeichenmodus, Richtung der Maßkette, Katalog, Abbild, „Bild oder PDF wählen…“  |
| 1     | Ebene               | 16 Werkzeuge, alle Bauteile       | Ebene                                                                                          |
| 2     | Höhenbezug          | etwa 12                           | Fuß über OK Rohfußboden, Z-Versatz, Brüstung, Versatz OK, Bezugshöhe, Höhenmodus, Höhe         |
| 3     | Abmessungen         | etwa 14                           | Form (bei Stütze und Treppe mit ihren Unterfeldern), Stärke, Breite, Tiefe, Länge, Durchmesser |
| 4     | Lage                | etwa 7                            | Drehung, Achslage, Körperversatz, Position, Gespiegelt, Ausrichtung, Bezug, Zeichenachse       |
| 5     | Darstellung         | etwa 6                            | Schrift, Größe, Farbe, Strichstärke, Strichart, Muster, Deckkraft, Symbolgröße                 |
| 6     | Bauteilspezifisch   | je 1–2                            | Steigungen, Laibungen, Anschlag, Wohnfläche, Neigung, Füllung, Bauzustand                      |
| 7     | Bezeichnung         | 3–5                               | Name, Nummer, Kennung, Inhalt eines Texts                                                      |
| 8     | Hinweise und Knöpfe | –                                 | Statuszeilen, „Höhenlinien…“, „Wandanschluss vorschauen“, „Fenster mittig einfügen“            |

**Regeln:**

- **Erstellung zuerst:** Sie ist eine bewusste Ausnahme von der Zählung, weil sie bestimmt, was der nächste Klick tut.
- **Höhenbezug von unten nach oben:** Fuß bzw. Versatz, dann Höhenmodus, Höhe, Versatz Oberkante.
- **Wann die Höhe zum Höhenbezug gehört:** bei Bauteilen, die bis zu einer Höhe reichen, also Wand, Stütze, Treppe und Geländer. Bei Fenster, Tür und Objekt ist sie eine Abmessung neben der Breite.

## E2 – Werkzeuge (Leiste bei aktivem Werkzeug)

| Werkzeug              | Felder, links nach rechts                                                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wand                  | Ebene · Wandhöhe · Wandstärke · Achslage · Körperversatz                                                                                                                                                                              |
| Stütze                | Ebene · Fuß über OK Rohfußboden · Höhe (Modus) · Höhe bzw. Versatz Oberkante · Form · Breite, Tiefe bzw. Durchmesser · Drehung                                                                                                        |
| Bibliothek            | Katalog · Ebene · Über Boden · Breite · Tiefe · Höhe · Drehung · Gespiegelt                                                                                                                                                           |
| Geländer              | Ebene · Fuß über OK Rohfußboden · Höhe · Füllung · Pfostenabstand · Hinweis                                                                                                                                                           |
| Gelände               | Ebene · Höhe neuer Punkte · Körpertiefe · Farbe · Höhenlinien alle · Hinweis                                                                                                                                                          |
| Dachflächenfenster    | Ebene · Breite entlang Traufe · Länge im Gefälle · Rahmen · Obere Laibung · Untere Laibung · Hinweis                                                                                                                                  |
| Treppe                | Ebene · Fuß über OK Rohfußboden · Höhe (Modus) · Höhe bzw. Versatz Oberkante · Form (mit Wendung, 1. Lauf, Podest, Treppenauge) · Laufbreite · Laufplatte · Zeichenachse · Ziel-Steigung · Anzahl · Auftritt · Regelwerk · Berechnung |
| Schnitt, Ansicht      | Größe (Symbol) · Maß · Kennung · Name · Hinweis · „Vier Ansichten erzeugen“ (Ansicht)                                                                                                                                                 |
| Maßkette              | Richtung · Kote · Ebene · Begrenzung · Maßzahl · Schrift · Hinweis                                                                                                                                                                    |
| Text                  | Ebene · Ausrichtung · Bezug · Drehung · Schrift · Größe · Maß · Farbe · F/K/U · Hinterlegung · Umrandung · Freistellung                                                                                                               |
| Fenster               | Ebene · Brüstungshöhe · Fensterbreite · Fensterhöhe · Position per Maß · Hinweis                                                                                                                                                      |
| Tür                   | Ebene · Z-Versatz · Türbreite · Türhöhe · Position per Maß · Anschlag · Hinweis                                                                                                                                                       |
| Raum (2D)             | Erstellung · Ebene · Fußbodenaufbau · Aufbau · Wohnfläche · Name · „Höhenlinien…“ · Nächste Nummer                                                                                                                                    |
| Dach (2D)             | Erstellung · Ebene · Bezugshöhe · Stärke · Neigung · Traufe · Obere Kante · Phase                                                                                                                                                     |
| Decke (2D)            | Erstellung · Versatz OK · Stärke · Hinweis                                                                                                                                                                                            |
| Deckendurchbruch (2D) | Erstellung · Hinweis                                                                                                                                                                                                                  |
| Schraffur (2D)        | Erstellung · Ebene · Muster · Musterwinkel · Mustermaß · Zellbreite · Füllfarbe · Deckkraft · Hintergrund · Kontur · Hinweis · „Zeichnen abbrechen“                                                                                   |
| Linie (2D)            | Zeichenmodus · Ebene · Farbe · Strichstärke · Strichart · Musterlänge · Hover-Referenz · Hinweis · „Zeichnen abbrechen“                                                                                                               |
| Zeichnung             | Abbild · Ebene · Hinweis                                                                                                                                                                                                              |
| Bildunterlage         | „Bild oder PDF wählen…“ · Größe über · Bildbreite bzw. Maßstab, Auflösung · Deckkraft · Graustufen · PDF-Seite · Größenangabe                                                                                                         |
| Messen                | Messart · Hinweis · „Neue Messung“                                                                                                                                                                                                    |

## E3 – Bauteile (Leiste bei ausgewähltem Element)

Vorn steht immer die Ebene aus `LayerProperties`. Danach folgen die Felder des Elements.

| Bauteil                                                       | Felder nach der Ebene                                                                                                                                                       |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wand                                                          | Z-Versatz · Höhenmodus · Höhe bis · Zusatzhöhe · Wandhöhe · Länge · Stärke · Achslage · Körperversatz · Bauzustand · „Fenster mittig einfügen“ · „Wandanschluss vorschauen“ |
| Fenster                                                       | Brüstungshöhe · Breite · Höhe · Position · Nummer · Überschneidungshinweis                                                                                                  |
| Tür                                                           | Z-Versatz · Breite · Höhe · Position · Anschlag · Aufschlag · DIN · Nummer · Überschneidungshinweis                                                                         |
| Decke                                                         | Versatz OK zum Rohfußboden · Stärke                                                                                                                                         |
| Dach                                                          | Bezugshöhe Unterseite · Stärke · Neigung · Abschluss Traufe · Abschluss obere Kante · „Steigseite umkehren“                                                                 |
| Raum                                                          | Fußbodenaufbau · Fußbodenaufbau (m) · Wohnfläche · Anrechnung · Name · Nummer · „Rechenweg und Korrekturen…“ · „Höhenlinien bearbeiten…“                                    |
| Text                                                          | wie das Werkzeug ohne Ebene, dann Inhalt                                                                                                                                    |
| Stütze, Objekt, Geländer, Gelände, Dachflächenfenster, Treppe | wie ihr Werkzeug, ohne Ebene                                                                                                                                                |
| Bildunterlage                                                 | Breite · Ecke links oben x, y · Drehung · Deckkraft · Graustufen · Gesperrt                                                                                                 |
| Maßkette, Linie, Schraffur, Durchbruch, Zeichnung             | unverändert; sie folgten der Reihenfolge schon                                                                                                                              |

## E4 – Bereinigt

- **Ebene nur einmal:** Bei Dach, Raum, Text, Stütze, Objekt, Gelände, Dachflächenfenster, Geländer und Treppe stand die Ebene als Element zweimal in der Leiste. Die gemeinsamen Feldsätze haben dafür einen Schalter `showLayer`, den die Bauteil-Eigenschaften auf `false` setzen. Werkzeugleiste und Werkzeug-Einstellungsfenster zeigen die Ebene weiter. Das Bauteilfenster (Doppelklick) hat seinen eigenen Abschnitt „Ebene“.
- **Deutsch statt Englisch** bei Wand und Fenster: Wandeigenschaften, Fenstereigenschaften, Länge, Stärke, Breite, Höhe, Brüstungshöhe, „Wand: …“, „Fenster mittig einfügen“, Hinweis und Fehlermeldung.
- **Gleiche Wörter:** Die Treppe heißt jetzt wie Stütze und Geländer „Fuß über OK Rohfußboden (m)“.
- **Schnitt und Ansicht:** Kennung und Name haben eine Beschriftung für Screenreader.
- **Raum:** Name und Nummer haben ein eigenes Formular. So kann die Bezeichnung hinter der Wohnfläche stehen; gespeichert wird weiter beim Verlassen des Feldes.

## E5 – Abnahme im Browser (09.11.2026)

Ein Prüflauf hat für jedes Werkzeug die Felder der Leiste in ihrer Reihenfolge ausgelesen und mit E2 verglichen: Wand, Stütze, Bibliothek, Geländer, Gelände, Dachflächenfenster, Treppe, Schnitt, Ansicht, Maßkette, Text, Fenster, Tür, Raum, Dach, Decke, Deckendurchbruch, Schraffur, Linie, Bildunterlage. Alle stimmen. Mit dem Rauchstraße-Import des Nutzers wurden Wand, Fenster und Tür ausgewählt. Sie zeigen die Reihenfolge aus E3 mit nur einer Ebene, zum Beispiel die Wand: Ebene · Z-Versatz · Höhenmodus · Wandhöhe · Länge · Stärke · Achslage · Körperversatz · Bauzustand · „Fenster mittig einfügen“ · „Wandanschluss vorschauen“.

Nicht im Browser geprüft: die übrigen Bauteile (Decke, Dach, Raum, Stütze, Treppe …), weil der Import keine davon im Erdgeschoss liefert, sowie die Werkzeuge Zeichnung (ohne Abbild nicht wählbar) und Messen. Ihre Reihenfolge ist im Quelltext geändert und mit der Typprüfung und den Tests abgesichert.

## E6 – Alles in einer Zeile (04.12.2026)

Die Leiste ist 44 px hoch. Bei Decke, Deckendurchbruch, Dach, Raum und Schraffur standen Teile in einer zweiten Reihe und waren abgeschnitten: Beschriftungen über ihrem Feld, Spalten, „Erstellung“ über ihren Knöpfen, unten ausgerichtete Felder. Jetzt gilt in der Leiste (`.props-inline` in `src/styles.css`):

- Die Beschriftung steht neben ihrem Feld, auch wenn das Feld tiefer im Label liegt.
- Eine Spalte wird eine Reihe.
- „Erstellung“ steht neben seinen Knöpfen.
- Felder sind mittig ausgerichtet, nicht unten.

Ist die Leiste schmaler als ihr Inhalt, lässt sie sich wie bisher waagerecht verschieben.

**Abnahme im Browser:** Ein Prüflauf hat für jeden Text und jedes Feld der Leiste nachgesehen, ob es ganz innerhalb der 44 px liegt. Alle 19 Werkzeuge bestehen, ebenso die ausgewählte Wand, das Fenster, eine Linie und eine Schraffur. Beim Raum liegen die Knöpfe der Erstellung bei 2 bis 42 px. Vorher fielen Decke, Deckendurchbruch, Dach, Raum und Schraffur durch.

## Nicht enthalten

- **Neue Felder:** zum Beispiel eine Ebene für die Werkzeuge Schnitt, Ansicht, Decke und Durchbruch, oder ein Höhenmodus für das Wand-Werkzeug.
- **Trennlinien oder Überschriften** zwischen den Blöcken.
