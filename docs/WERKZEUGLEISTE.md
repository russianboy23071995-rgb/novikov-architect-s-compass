# Werkzeugleiste

Nutzervorgabe (01.11.2026): Die schmale Leiste ohne Beschriftung ist angenehmer und bleibt die einzige Form. Ganz oben steht unverändert das Auswahlwerkzeug, darunter Rubriken: 3D-Werkzeuge, 2D-Werkzeuge, Dokumentationswerkzeuge. Die Leiste lässt sich öffnen, die Symbole lassen sich frei verschieben, und die Anordnung wird gespeichert. Außerdem sollen mehrere Piktogramme klarer werden.

| Schritt | Inhalt                                                                   | Stand    |
| ------- | ------------------------------------------------------------------------ | -------- |
| WL1     | Kompakte Leiste mit Rubriken, Anordnung selbst sortieren und speichern   | erledigt |
| WL2     | Neue Piktogramme für Wand, Stütze, Treppe, Fenster, Decke, Dach, Schnitt | erledigt |

## WL1 – Rubriken und eigene Anordnung

- Nur noch die schmale Leiste (48 px), Knöpfe 36 px, ohne Beschriftung; Name, Kurztaste und „Doppelklick: Einstellungen“ im Tooltip. Der Umschalter auf die breite Leiste entfällt. Passt die Leiste nicht in die Höhe, lässt sie sich scrollen.
- Oben fest das Auswahlwerkzeug. Darunter drei Rubriken, getrennt durch eine Linie mit Kürzel (3D, 2D, DOK; voller Name als Tooltip). Vorbelegung: 3D-Werkzeuge Wand, Stütze, Treppe, Fenster, Tür, Decke, Dach, Raum; 2D-Werkzeuge Linie, Schraffur, Text; Dokumentationswerkzeuge Maßkette, Schnitt.
- „Werkzeugleiste anpassen“ (Zahnrad unten in der Leiste) öffnet ein Fenster mit den Rubriken als Spalten. Ein Werkzeug wird mit Maus, Stift oder Finger gezogen – innerhalb der Rubrik oder in eine andere; die Einfügestelle wird markiert. Mit der Tastatur: Pfeil hoch/runter innerhalb der Rubrik, links/rechts ans Ende der Nachbarrubrik. Die Leiste zeigt jede Änderung sofort. „Zurücksetzen“ stellt die Vorbelegung her. Eine leere Rubrik bleibt bestehen.
- Gespeichert wird im Browser (`localStorage`, Schlüssel `novikov.toolrail.layout`), wie Navigatorbreite und Stiftsets – eine Einstellung des Nutzers, nicht des Projekts. Beim Laden wird bereinigt: unbekannte und doppelte Einträge fallen weg, Werkzeuge, die später neu hinzukommen, erscheinen in ihrer vorgesehenen Rubrik. Das Löschen der Browserdaten setzt die Anordnung zurück.

Umsetzung: `src/components/cad/tool-layout.ts` (Rubriken, Vorbelegung, Bereinigen, Verschieben, Tastaturschritte), `useToolLayout.ts` (Speichern), `rail-tools.ts` (Werkzeuge mit Symbol und Kurztaste), `ToolRail.tsx` (Leiste), `ToolRailCustomizer.tsx` (Anpassen-Fenster, Ziehen über Pointer-Events), `CadWorkspace.tsx`.

Nachweis: `src/components/cad/tool-layout.test.ts` (3 Tests: Vorbelegung; Verschieben innerhalb und zwischen Rubriken, leere Rubrik, Tastaturschritte; Bereinigen gespeicherter Anordnungen). 1438 Tests grün, Typprüfung beider Projekte, Architektur, Lint und Prettier sauber, 14-Modell-Hash unverändert.

Browser-Abnahme (01.11.2026, Port 8094): Leiste schmal mit Auswahl oben und den Rubriken 3D/2D/DOK. Im Anpassen-Fenster „Schnitt“ mit der Maus vor „Wand“ in die 3D-Rubrik gezogen – Leiste folgt sofort; nach dem Neuladen bleibt die Anordnung. Per Tastatur „Schnitt“ zweimal nach rechts und einmal nach oben – steht wieder vor „Maßkette“ in der Dokumentationsrubrik. „Zurücksetzen“ stellt die Vorbelegung her; Werkzeugwahl per Klick funktioniert. Eine erste Fassung mit HTML-Drag-and-Drop blieb unter automatischer Maussteuerung hängen; deshalb Pointer-Events (funktionieren auch mit Stift und Touch).

## WL2 – Piktogramme

Nutzerrückmeldung: Die Wand sieht nicht nach Wand aus, die Stütze wie ein Eimer und zu fett, die Treppe zeigt Füße statt einer Treppe, das Fenster könnte klarer sein, die Decke ist als Fünfeck unklar (gewünscht: kleine Decke in 3D), das Dach eher perspektivisch, der Schnitt braucht Schnittlinie und Pfeile. Tür, Raum, Linie, Schraffur, Maßkette und Text bleiben.

Eigene Symbole im 24-px-Raster und im Linienstil der übrigen Symbole (Strichstärke 1,65, runde Enden, Farbe folgt dem Text), ohne Download:

| Werkzeug | Symbol                                                                 |
| -------- | ---------------------------------------------------------------------- |
| Wand     | Wandstück in Perspektive mit Mauerwerksfugen, Oberseite und Stirnseite |
| Stütze   | schlanker Schaft mit Kopf- und Fußplatte                               |
| Treppe   | Treppenlauf von der Seite: Stufenprofil und Laufunterseite             |
| Fenster  | Rahmen mit Pfosten und Kämpfer, Fensterbank darunter                   |
| Decke    | flache Platte in Perspektive mit sichtbarer Dicke                      |
| Dach     | Satteldach in Perspektive über dünnen Wandlinien                       |
| Schnitt  | Strich-Punkt-Linie, kräftige Enden, Pfeile zur Blickseite              |

Umsetzung: `src/components/cad/tool-icons.tsx` (Symbole), `rail-tools.ts` (Zuordnung), `cad-types.ts` (Symboltyp: Lucide oder eigenes Piktogramm). Die Symbole erscheinen in der Leiste und im Anpassen-Fenster.

Nachweis: 1438 Tests grün, Typprüfung beider Projekte, Architektur, Lint und Prettier sauber, 14-Modell-Hash unverändert. Browser-Abnahme (01.11.2026): alle 14 Symbole der Leiste vergrößert nebeneinander geprüft (Bildschirmfoto an den Nutzer); die Strich-Punkt-Linie des Schnitts danach kräftiger gezogen. Bewertung der Symbole durch den Nutzer steht aus.

## WL3 – Piktogramm-Paket (03.11.2026)

Nutzervorlage: das Paket „Piktogramme – Navigator und Werkzeuge“ mit 28 Piktogrammen (5 Navigator, 23 Werkzeuge) im 24-px-Raster, je inaktiv (Linie mit heller Duoton-Fläche) und aktiv (Fläche gefüllt, Innenlinien ausgespart). Freigabe der Änderungskarte mit den Empfehlungen am 03.11.2026.

- **Dateien:** Die farbneutralen SVGs liegen in `src/assets/piktogramme/{inaktiv,aktiv}/{navigator,werkzeuge}/`. Das Quellpaket mit `erzeugen.py`, `farben.json`, Quellzeichnungen und Anleitung liegt in `assets/piktogramme/`. Wie man neu erzeugt, steht in `IM_PROJEKT.md` dort.
- **Baustein** `components/cad/Pictogram.tsx`: zeigt ein Piktogramm inaktiv oder aktiv an.
  - Inaktiv nimmt es die Textfarbe.
  - Aktiv nimmt es `--pikto-aktiv`. Im hellen Design ist das seit der Milchglas-Oberfläche das Petrol `#0B6E78` (vorher `#0E9AA0`, docs/OBERFLAECHE_MILCHGLAS.md); `#42D9DF` hätte auf Weiß nur etwa 1,7 : 1 Kontrast, so empfiehlt es auch das Paket. Im dunklen Design ist es `#42D9DF`, das Türkis des Programms.
  - Masken der Aktiv-Variante bekommen je Instanz eine eigene Kennung, der Titel des SVG entfällt, weil der Knopf sich selbst benennt.
- **Werkzeugleiste und „Werkzeugleiste anpassen“:** Jedes Werkzeug zeigt sein Piktogramm, das gewählte die Aktiv-Variante:

  | Piktogramm                                                              | Werkzeug               |
  | ----------------------------------------------------------------------- | ---------------------- |
  | Auswahl                                                                 | Select                 |
  | Wand, Stütze, Treppe, Fenster, Tür, Decke, Deckendurchbruch, Dach, Raum | gleichnamige Werkzeuge |
  | Linie                                                                   | Line                   |
  | Schraffur, Text                                                         | gleichnamige Werkzeuge |
  | Technische Zeichnung                                                    | Zeichnung              |
  | Bildunterlage (eigenes Piktogramm im Stil des Pakets, L23)              | Bildunterlage          |
  | Bemaßung                                                                | Maßkette               |
  | Schnitt, Ansicht                                                        | gleichnamige Werkzeuge |

  Die eigenen Zeichnungen aus WL2 bleiben für Stellen, die ein einfaches Werkzeugsymbol nehmen.

- **Geplante Werkzeuge:** Dachflächenfenster (L41), Geländer (L42) und Gelände (L43) stehen am Ende der 3D-Gruppe.
  - Sie sind ausgegraut (`aria-disabled`) und lassen sich nicht wählen. Ein Doppelklick öffnet kein Einstellungsfenster.
  - Der Tooltip und das Anpassen-Fenster sagen „kommt später“.
  - Im Anpassen-Fenster lassen sie sich wie die anderen verschieben.
  - Gespeicherte Anordnungen bekommen sie am Ende ihrer Gruppe dazu.
- **Zeichenarten** (`ConstructionPicker`): Polygon, Diagonale (Rechteck) und Kreis zeigen die Paket-Piktogramme, die gewählte die Aktiv-Variante. Auf dem dunklen gedrückten Knopf bleibt sie in der Knopffarbe. Die übrigen Zeichenarten (Wände, Seite und Höhe, Begrenzung) behalten ihre Zeichnungen aus docs/ERSTELLUNG_PIKTOGRAMME.md.
- **Navigator:**
  - Gebäudestruktur zeigt „Gesamtübersicht“, jedes Geschoss „Grundriss“.
  - Schnitte und ihre Einträge zeigen „Schnitt“, Ansichten und ihre Einträge „Ansicht“.
  - Der gewählte Eintrag zeigt die Aktiv-Variante.
  - „Auswertung“ liegt bereit für den vorgesehenen fünften Tab und wird noch nicht angezeigt.

**Nachweis:**

- `benchmarks/pictograms.test.ts`: Jedes verwendete Piktogramm liegt in beiden Zuständen vor, als SVG im 24-px-Raster ohne Skripte, und jede Maskenreferenz hat ihre Kennung.
- `tool-layout.test.ts` ist um die drei geplanten Werkzeuge ergänzt.
- 1555 Tests grün, Typprüfung, Lint, Architekturprüfung ohne Befund, 14-Modell-Hash unverändert.
- **Browser:**
  - Alle 20 Knöpfe der Leiste zeigen ihr Piktogramm.
  - Die drei geplanten sind ausgegraut, ein Klick wählt sie nicht.
  - Wand und Decke zeigen gewählt die Aktiv-Variante. Die Wand hat eine eigene Maskenkennung.
  - Die Aktivfarbe ist hell `rgb(14, 154, 160)` und dunkel `rgb(66, 217, 223)`.
  - Die Zeichenarten der Decke und die fünf Navigator-Einträge des Startprojekts zeigen ihre Piktogramme.
  - Keine Konsolenfehler.

**Grenze:** Die Darstellung im dunklen Design habe ich nur über die berechnete Farbe geprüft, nicht im Bildschirmfoto.

## WL4 – Größe, Zentrierung und Einstellungen der Piktogramme (03.11.2026)

Nutzerhinweis: Die Piktogramme waren zu klein und saßen in den Knöpfen nicht mittig. Außerdem fehlte, wo man ihre Farbe einstellt.

**Befund:** Die Knopf-Komponente setzt jedes SVG darin fest auf 16 px (`[&_svg]:size-4` in `button-variants.ts`). Das Piktogramm-SVG wurde dadurch in seinem 20-px-Rahmen auf 16 px gezwungen und saß oben links. Die Zeichnungen selbst sind in ihrem Raster mittig, nachgerechnet für alle 28. Die Farben standen bisher nur im Code (`styles.css`).

**Umsetzung:**

- **Zentrierung:** `Pictogram.tsx` lässt das SVG seinen Rahmen immer ganz füllen, mit eigener Größe im `style`, die die Knopfregel schlägt. Der Rahmen zentriert es.
- **Grundgrößen:** Werkzeugleiste 24 px (1:1 im Raster), Zeichenarten 22 px, Navigator und Anpassen-Fenster 18 px. Der Knopf der Leiste bleibt 36 px groß.
- **Einstellungen im Fenster „Darstellung“**, neuer Abschnitt „Piktogramme“ mit Vorschau:
  - **Größe:** 75–125 % der Grundgröße, gemeinsam für alle Piktogramme.
  - **Farbe aktiv:** je für die helle und die dunkle Oberfläche, voreingestellt `#0B6E78` und `#42D9DF`.
  - **Linienfarbe:** wie Text oder eine eigene Farbe.
  - **Deckkraft der Duoton-Fläche:** 0–50 %, voreingestellt 20 %.
  - **Zurücksetzen** auf die Werte des Pakets.
- **Speicherung und Wirkung:**
  - Gespeichert wird je Browser (`novikov.pictograms`), nicht im Projekt und ohne Undo.
  - Wirksam wird alles sofort über CSS-Variablen: `--pikto-scale`, `--pikto-aktiv-hell`/`-dunkel`, `--pikto-linie` und `--pikto-duoton` (`pictogram-settings.ts`, `usePictogramSettings.ts`, `styles.css`).

**Nachweis:**

- `benchmarks/pictogram-settings.test.ts`: Grenzen, ungültige gespeicherte Werte und die Voreinstellungen.
- 1556 Tests grün, Typprüfung, Lint, Architekturprüfung ohne Befund, 14-Modell-Hash unverändert.
- **Browser:**
  - Alle 20 Knöpfe der Leiste: Das Piktogramm ist 24 px groß und sitzt mit 0 px Abweichung in der Mitte.
  - Größe 125 % ergibt 30 px, weiter mittig; der Navigator wird 22,5 px.
  - Die Aktivfarbe ändert sich sofort (getestet mit Rot) und bleibt nach dem Neuladen erhalten.
  - „Zurücksetzen“ stellt 24 px und `#0B6E78` wieder her; dunkel ist sie `#42D9DF`.
  - Keine Konsolenfehler.

**Grenze:** Die Zentrierung ist für die Werkzeugleiste nachgemessen; Zeichenarten und Navigator nutzen denselben Rahmen, sind aber nicht einzeln vermessen.

## Korrektur 07.11.2026 – Farbwahl der Piktogramme

Fehler: Beim Ziehen im Farbwähler von „Darstellung“ → Piktogramme (z. B. „Aktivfarbe hell“) brach React mit „Maximum update depth exceeded“ ab. Das Feld war fest an den Zustand gebunden. Bei jeder Änderung schrieb die Seite den Wert zurück, der offene Wähler meldete ihn erneut, und die Darstellungen stapelten sich. Im Browser nachgestellt: 120 schnelle Farbwerte hintereinander lösten den Fehler zweimal aus.

Behoben: Die drei Farbfelder (`ColorField` in `CanvasDisplaySettings.tsx`) schreiben ihren Wert nicht zurück, solange der Wähler ihn führt, und folgen nur Änderungen von außen, etwa „Zurücksetzen“. Von einer schnellen Folge geht nur der letzte Wert weiter, einen Takt später. Ein gleicher Wert löst keine neue Darstellung aus (`usePictogramSettings`). Die Schieberegler bleiben unverändert.

Nachweis im Browser: 120 schnelle Farbwerte ohne Fehler, gespeichert ist der letzte. „Zurücksetzen“ setzt Feld und Speicher auf die Vorgabe #0e9aa0. Fünf Werte nacheinander enden beim fünften.

Grenze: Den echten Farbwähler des Systems kann die Testumgebung nicht bedienen. Geprüft ist die gleiche Folge von Eingabe-Ereignissen, die er auslöst.
