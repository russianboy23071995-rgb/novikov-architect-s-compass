# NOVIKOV CAD – zentrales Anforderungsregister

Geprüfte Code-Basis: 11.11.2026, main nach PR737. **Gültiger Ist-Stand jeder Kennung: `docs/STATUS_ANFORDERUNGEN.md`.** Die „Stand“-Zeilen unten sind älter und oft zu niedrig; bei Widerspruch gilt die Statustabelle. Frühere Prüfstände, Quelleninventar (§7) und erledigte Detailverträge: `docs/archiv/REGISTER_ARCHIV.md`.

Dieses Register gehört zum NOVIKOV_MASTERPLAN.md. Es erhält alte Kennungen und detaillierte Inhalte. Aktuelle Statuszeilen oben und der Masterplan sind maßgeblich. Die gekennzeichneten Quellenkapseln weiter unten bewahren Detailanforderungen und historische Nachweise; dort genannte alte „nächste Aufgaben“, Schemaversionen und offene Entscheidungen sind niemals allein ein neuer Auftrag. Der aktuelle Code-/PR-Abgleich im Masterplan hat Vorrang. Unbekannt ist nicht implementiert.

## Navigation

1. N01–N60: ursprünglicher Funktionskatalog mit aktuellem Teilstatus und Abnahme.
2. Guide-F01–F29: verlustfreie Zuordnung des Entwicklungsleitfadens.
3. AI01–AI35: strategischer AI-Katalog und ausführliche Originalstrategie.
4. V01–V09 / R26-01–08 / K01–K08 / C01–C04 / UX01–03 / MS: Ergänzungen, Risiken und Maßstab.
5. RC01–10 / SB01–07 / HP01–05: Produktverantwortung, SBOM und Homepage; sechs laufende Register.
6. Detailverträge: zusammengeführte Spezifikationen mit Herkunft und Gültigkeitsgrenzen.
7. Quelleninventar, erledigte und historische Detailverträge: archiviert in `docs/archiv/REGISTER_ARCHIV.md` (10.11.2026).

Für einen Auftrag nur seine Kennungen/Detailkapsel lesen; nicht das ganze Register in jeden Kontext laden. Neue Entscheidungen/Status direkt im betreffenden Eintrag aktualisieren. Altkennungen nicht neu vergeben. Historische FEATURE_ROADMAP-F-Kennungen sind ausdrücklich von Guide-F-Kennungen verschieden.

**Pflege- und Prioritätsregel (20.10.2026):** Die Live-Stände im oberen N-Katalog müssen nach einschlägigen PRs mit Code, Masterplan §4/§9 und Dateiformat abgeglichen werden. Historische Quellenkapseln werden nicht als aktuelle Implementierungsanweisung gelesen. Bewertete Risiken und Reihenfolge stehen nur im Masterplan §9: P0 bei Datenverlust/fehlerhaften Ergebnissen, vor Release offene Recovery-/Kapazitätsgates, P1 konsistente Dokumentationsquelle und gemessene T-/Großmodell-Pfade, P2 fokussierte Verantwortungsbereinigung. PR394 ist nach grüner CI und funktionaler Browserabnahme integriert; seine Node-Messungen sind weiterhin kein Native-/Frame-Nachweis. Die frühere Prototyp-README wurde ausdrücklich historisch markiert. Historische Anforderungen vor jeder Zusammenführung inventarisieren; keine einzelne noch größere Registerdatei erzeugen.

## 1. N01–N60 – aktuelle Einordnung

Gemeinsame Abnahme jedes persistenten Teilauftrags: stabile IDs, zulässiger Scope/Host, gemeinsame typisierte Action/Query, deterministische Fachprüfung, gültige Vorschau/Abbruch, atomarer Commit/Undo, betroffene 2D/3D-Ableitungen, Migration/Dateirundlauf und einschlägiger Export. Kein Elementtyp gilt allein wegen eines Toolbar-Eintrags als implementiert. Die folgenden Statusmeldungen gelten nur für den genannten Umfang.


### N01 – Gemeinsames BIM-Modell für komplexe geometrische Entwürfe

- **Stand:** Teilweise: ein autoritatives Mehrgeschossmodell mit Wänden/Fenstern, relativen Höhen und optionaler Wandoberkantenbindung; Räume/Decken/Dächer und vollständiger autonomer Entwurf bleiben offen. Aktueller Prüf-/Reststatus: Masterplan §9.
- **Zuständigkeit:** M, E → domain/project, geometry/solids
- **Altzuordnung:** Architekturvertrag; Stage 1
- **Abnahme/Abhängigkeiten:** Neue Elementverträge, robuste Geometrie, Migration; keine Leistungszusage für Großprojekte. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N02 – PDF-Pläne, 3D-Modelle, IFC und DXF exportieren

- **Stand:** Teilweise: JSON und IFC-Wände/Fenster; PDF/DXF/DWG/separater 3D-Export fehlen.
- **Zuständigkeit:** IO → interop/ifc, pdf, dxf, 3d
- **Altzuordnung:** Guide-F03; Gespräch IFC
- **Abnahme/Abhängigkeiten:** N05/N59 für Pläne, N36 für Bericht; 3D-Format und DXF-Inhalte offen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N03 – Darstellung von 2D/3D ändern, Farbe oder Schraffur

- **Stand:** Teilweise: Linien-/Schraffurstile und Anzeigeeinstellungen; allgemeine 2D/3D-Overrides je Bauteil fehlen.
- **Zuständigkeit:** UI, Vw → rendering/styles, domain/views
- **Altzuordnung:** Guide-F17/F23/F24
- **Abnahme/Abhängigkeiten:** N16/N39/N40, Trennung Material vs Darstellung und Dokument-Scope. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N04 – Maßstab von Canvas, Grundriss, Schnitt und Ansicht

- **Stand:** Teilweise: Arbeitsmaßstab gespeichert, Schraffuren Modell/Papier; Schnitt-/Ansichts-/Layoutausgabe fehlt.
- **Zuständigkeit:** Vw → ModelView, DrawingDocument
- **Altzuordnung:** Guide-F10
- **Abnahme/Abhängigkeiten:** N05/N57; Modellmetres, Bildschirmzoom, Papiermaßstab getrennt. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N05 – Schnitt- und Ansichtswerkzeuge erzeugen 2D-Ableitungen

- **Stand:** In Arbeit (Nutzerauftrag 01.11.2026, docs/SCHNITT.md): SC1 Canvas-Tabs und Navigatorordner „Schnitte“ in main (PR537); SC2 Werkzeug „Schnitt“ mit Name, Kennung, Blickseite, Schema 41, Einträgen im Navigator und Schnitt-Tab in main (PR538); SC3 Schnittzeichnung aus dem Gebäudekörper im Schnitt-Tab in main (PR539); SC4 Symbolgröße in mm Papier/m Modell und geschlossene Schnittumrisse am Linienende in main (PR540); SC5 Schnittlinie auswählen, verschieben, verlängern, kürzen in main (PR541). Ansichten A1 in main (PR550). Offen: Tiefenbegrenzung, Bemaßung und Ablage als Abbild/Layout.
- **Zuständigkeit:** Ziel domain/views, geometry/projections, rendering
- **Altzuordnung:** Gespräch gemeinsame Ansichten; neu konkretisiert
- **Abnahme/Abhängigkeiten:** N21/N47 für erweiterte Geometrie; Feature-ID-Zuordnung, Schnittdefinition. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N06 – Abgeleitete 2D-Dokumente bearbeiten

- **Stand:** Teilweise vorhanden: PR238 ist in main (927dfcf). Bearbeitbare Grundriss-Abbilder verwenden dasselbe Modell und gemeinsame Geschosszeichnungen; Linien/Schraffuren aus Abbildern sind seit Nutzerkorrektur nicht abbildlokal. Schnitte/Ansichten und weitere Annotationen bleiben offen.
- **Zuständigkeit:** Ziel domain/documents, application/document-actions
- **Altzuordnung:** Neu; Guide-F23/F24 als Ergänzungen
- **Abnahme/Abhängigkeiten:** N05/N57, Annotation-Scope, Modus Modellaktion vs Dekoration. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N07 – Fang in 3D und Hilfsflächen für X/Y/Z

- **Stand:** Teilweise: z=0-Wand-Fußpunkte, gemeinsame Inferenz und Wandbearbeitung; freie XYZ-Ebenen fehlen.
- **Zuständigkeit:** Vw, S → geometry/Point3/Ray/Plane, constraints
- **Altzuordnung:** Guide-F14; F13_HILFLINIENSYSTEM
- **Abnahme/Abhängigkeiten:** Explizite Arbeitsebene, Bildschirmabstand, N29 und Capability-Kontext. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N08 – Hochwertige Raster und Hilfslinien auf Bedarf

- **Stand:** Teilweise: gemeinsamer End-/Mittel-/Schnittpunktfang, Guides, lokale Suche/Dichtebegrenzung; nicht alle Raum-/3D-Quellen.
- **Zuständigkeit:** S, E, Vw → gemeinsame constraints
- **Altzuordnung:** Guide-F14; Gespräch Ring/Mehrfachreferenz
- **Abnahme/Abhängigkeiten:** Rekursive Kandidatenabfragen beseitigen; Mittelpunkt, echte Segmentschnitte, allgemeine Guides, Hysterese fehlen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N09 – Bewegliches On-Demand-Menü bei Elementauswahl

- **Stand:** Vorhanden für aktuelle unterstützte Typen: bewegliches Auswahlmenü; weitere Capability-Adapter nötig.
- **Zuständigkeit:** UI/DemandMenu, E → UI plus application capabilities
- **Altzuordnung:** Guide-F05/F08; C03
- **Abnahme/Abhängigkeiten:** Neue Typen nur mit geprüften Aktionen; Menüposition und Tastatur erhalten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N10 – Gesamtes Element bewegen

- **Stand:** Teilweise: gemeinsame Element-/Auswahlbewegung, Fenster am Host, begrenzte 3D-Wandaktionen; neue Typen offen.
- **Zuständigkeit:** E → application/actions
- **Altzuordnung:** Guide-F07
- **Abnahme/Abhängigkeiten:** Neue Typen/N29 benötigen Capability- und Kontextverträge; kein 3D-Move bisher. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N11 – Punkt einfügen oder vorhandenen Punkt verschieben

- **Stand:** Teilweise: bestehende Wandenden/2D-Vertices; Topologieänderungen nur im zulässigen Typumfang.
- **Zuständigkeit:** E, M → application/topology
- **Altzuordnung:** Guide-F06
- **Abnahme/Abhängigkeiten:** N08, stabile Feature-Bezüge; gerade Wand nicht beliebig knicken. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N12 – Linie knicken oder Polygon um weiteren Eckpunkt erweitern

- **Stand:** Teilweise: Polylinien und 2D-Konturbearbeitung; keine beliebige geknickte BIM-Wand.
- **Zuständigkeit:** M, UI → application/topology, geometry
- **Altzuordnung:** Guide-F15/F16
- **Abnahme/Abhängigkeiten:** N11, line→polyline-Regel, Nullsegmente und Selbstschnitte behandeln. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N13 – Ganze Polygonkante versetzen und Fläche verbreitern

- **Stand:** Teilweise: konvexe 2D-Konturkante/Offset über gemeinsame Geometrie; allgemeine konkave/Aussparungsfälle prüfen.
- **Zuständigkeit:** E → geometry/offset, application/edge-edit
- **Altzuordnung:** Guide-F09
- **Abnahme/Abhängigkeiten:** Gültige Polygonkontur, N08/N39, Nachbarkanten/Aussparungen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N14 – Letzte Menüaktion bei kompatibler Geometrie vormerken

- **Stand:** Geplant bzw. weiterer Nachweis nötig: gemerkte letzte kompatible Aktion, ohne automatische Mutation.
- **Zuständigkeit:** Ziel application/capabilities, UI/preferences
- **Altzuordnung:** Neu gegenüber Guide-F05
- **Abnahme/Abhängigkeiten:** N09/N11; nur Modus vorwählen, keine automatische Modelländerung. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N15 – Maßstab in unterer Leiste ändern

- **Stand:** Vorhanden: Selector neben Zoom, Presets/freies S, persistenter Arbeitskontext; Drucknachweis separat.
- **Zuständigkeit:** Vw/CadViewport → UI/view-scale
- **Altzuordnung:** Guide-F10
- **Abnahme/Abhängigkeiten:** N04; Ausgabe 1:n gesondert, keine Modellskalierung. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N16 – Alle Elementtypen einer Organisationsebene zuordnen

- **Stand:** Vorhanden für aktuelle Typen: Ebenendaten/Zuordnung/Management und Migration; neue Typen anschließen.
- **Zuständigkeit:** M → domain/layers, application/layers
- **Altzuordnung:** Guide-F25/F26/F27
- **Abnahme/Abhängigkeiten:** Migration aller vorhandenen Typen; künftige Annotationen und Möbel einbeziehen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N17 – Ebenen einzeln, alle oder als Ausnahmeauswahl schalten

- **Stand:** Vorhanden für aktuelle BIM-Arbeitsansichten: gemeinsame Eligibility und gespeicherter Filter; Abbildfilter in PR238.
- **Zuständigkeit:** Ziel application/visibility, ModelView/ViewOverrides
- **Altzuordnung:** Guide-F28/F29
- **Abnahme/Abhängigkeiten:** N16; Filter gemeinsam für Rendering/Picking/Snap, Exportumfang getrennt. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N18 – AI und Sprache als zentraler Bedienzugang

- **Stand:** Teilweise: begrenzte deutsche Text-/Sprachbefehle, Auswahlkontext und Vorschau; generative AI fehlt.
- **Zuständigkeit:** A, E → ai/commands, voice, context
- **Altzuordnung:** Guide-F12; C02; stabile Auswahl aus Gespräch
- **Abnahme/Abhängigkeiten:** Für jede neue geprüfte Aktion typisierter Adaptervertrag; Transkriptqualität separat. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N19 – Wände, Türen, Fenster, Decken, Dächer per Sprache/Text

- **Stand:** Geplant: vollständige Bauteilerzeugung über Sprache/AI; nur vorhandene geprüfte Aktionen dürfen angeboten werden.
- **Zuständigkeit:** A → application creation actions, domain
- **Altzuordnung:** Gespräch BIM/AI; neu konkretisiert
- **Abnahme/Abhängigkeiten:** N18 und jeweils vorhandener Typ/Host/Geschoss, kein erfundener Zieldatensatz. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N20 – Bemaßung per Sprache/Text

- **Stand:** Geplant: AI-/Sprachmaßketten nach persistentem Dimensionsmodell.
- **Zuständigkeit:** Ziel application/dimensions, ai adapters
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N46 zuerst, dann geprüfte Intents/Feature-Kontext. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N21 – Geschosse im Navigator frei erstellen und Höhen definieren

- **Stand:** Teilweise: aktuelles Schema26 mit mehreren benennbaren Geschossen, relativen Höhen, Navigator-/Arbeitsgeschosswahl und gemeinsamer Aktion samt Undo/Migration; nur aufgelöste Höhen können aktiv bearbeitet werden. Geschossanlage ist vorhanden, aber vollständige Bearbeitung aller künftigen Bauteile, schwierige Bindungs-/Einfügefälle und schwere Großprojekt-/Release-Abnahme bleiben offen. Nachweis: PR300–317, PR381–384; aktueller Reststatus Masterplan §9.
- **Zuständigkeit:** M, UI/Navigator → domain/storeys
- **Altzuordnung:** Gespräch mehrere Geschosse
- **Abnahme/Abhängigkeiten:** Migration Schema 1, Namen/Höhen/Bezüge, N16; 2D/3D/IFC-Rundlauf. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N22 – Wände, Stützen und andere Bauteile kennen Geschosshöhen

- **Stand (29.10.2026, PR490):** Wände haben feste oder an das eigene Geschoss gebundene Höhe: Oberkante = OK Rohfußboden darüber + Zusatzhöhe (Attika), auch im obersten Geschoss; eingegebene Höhe löst die Bindung; Schema 30 migriert die frühere Rohdeckenbindung mit identischen Höhen. **Früherer Stand:** Wände haben feste oder an die Unterseite der Rohdecke des unmittelbar oberen Geschosses gebundene Höhe (Schema26), mit Fuß-/Oberkantenversätzen; Fenster/Anschlüsse werden gemeinsam geprüft. KG/EG/OG, Datei/Recovery/IFC und Undo/Redo im produktiven Höhenworkflow nach PR384 abgenommen. Rohdeckenstärke 0,20 m ist eine ausdrücklich vorläufige Eingabe, kein modelliertes Deckenbauteil. Stützen, echte Decken, frei allgemeine Höhenbindung und gesperrte Einfüge-/Konfliktfälle bleiben offen; weitere Native-/Langzeit-Gates Masterplan §9.
- **Zuständigkeit:** M → domain/height-binding
- **Altzuordnung:** Gespräch Geschosse/Höhen
- **Abnahme/Abhängigkeiten:** N21, fester vs gebundener Modus, atomare Prüfung abhängiger Öffnungen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Erweiterung (Nutzervision 27.10.2026, geplant):** Wände über mehrere Geschosse (z. B. EG bis 3. OG, 9 m, Fensterfronten über Geschosse), gestapelte Wände als optisch eine Wand, Decken dazwischen, Dachtrimmung auch über zwei Geschosse, Gast-Anzeige im Grundriss anderer Geschosse (Schnitt ≈ 1 m über Geschossboden). Architekturregel: geschossübergreifende Einflüsse als ausdrückliche Bauteileingaben auflösen (Masterplan A08, docs/plans/WALLWISE_REBUILD_CHANGE_MAP.md Abschnitt 2a).
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N23 – Deutsch als erste Programmsprache

- **Stand:** Teilweise: deutsche Befehle/Teile der UI, vollständige deutsche Bedienung noch prüfen.
- **Zuständigkeit:** UI, A → gemeinsame Texte/Units-Adapter
- **Altzuordnung:** Gespräch deutsche Bedienung; neu explizit
- **Abnahme/Abhängigkeiten:** Lokalisierung aller UI-/Fehlermeldungen; nicht mit TypeScript als Programmiersprache verwechseln. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N24 – Modelllängen in Metern

- **Stand:** Vorhanden: Modellmeter, endliche Zahlen und Einheitenparser; Papier-UI explizit mm.
- **Zuständigkeit:** M, A, LineControls → Units
- **Altzuordnung:** Stage 1; Guide-F10/F12
- **Abnahme/Abhängigkeiten:** Alle neuen Eingaben/Importe normieren; Stift-mm/Papiermaße bleiben Darstellungseinheiten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N25 – Ausschließlich 2D-Elemente und importierte PDF-Dateien proportional per Messlinie skalieren

- **Stand:** Teilweise: PNG/JPEG-Zweipunktkalibrierung vorhanden; PDF und allgemeine Scale2D-Aktion offen. BIM verboten.
- **Zuständigkeit:** Ziel application/Scale2DSelection, interop/pdf
- **Altzuordnung:** Guide-F11/F12/F13, neue Einschränkung
- **Abnahme/Abhängigkeiten:** N16/N08, echte 2D-/PDF-Typen; Application-Guard vor Vorschau/Commit, BIM auch im Grundriss verbieten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N26 – Boolesche Operationen für komplexe 3D-Modelle

- **Stand:** Geplant: allgemeiner Solid-/Boolean-Kern; bestehende Wandextrusion ist kein solcher Kernel.
- **Zuständigkeit:** Ziel geometry/solids, domain/features
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** Separater Machbarkeitsnachweis, Toleranzen, N27, abgeleitete Meshes nicht autoritativ. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N27 – Wände schneiden und aussparen

- **Stand:** Teilweise: echte rechteckige Fensteröffnungen; freie Wandcuts/Abhängigkeiten fehlen.
- **Zuständigkeit:** M, Vw/geometry → domain/cut-features
- **Altzuordnung:** Gespräch Öffnungen
- **Abnahme/Abhängigkeiten:** N26 für freie Körperoperationen; Host-Abhängigkeit, Invalidierung, IFC. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N28 – Hochgeladene PDFs in 2D-Elemente zerlegen

- **Stand:** Geplant: PDF-Seitenimport und Vektorzerlegung; PNG/JPEG ist kein PDF-Import.
- **Zuständigkeit:** Ziel interop/pdf, domain/references, application/import
- **Altzuordnung:** Guide-F11 (Import), Zerlegung neu
- **Abnahme/Abhängigkeiten:** Vektor/Raster unterscheiden, N25, Assets/Einheiten/Importbericht, keine automatische BIM-Erkennung behaupten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N29 – Modell im Grundriss, Schnitt, Ansicht und 3D bearbeiten

- **Stand:** Teilweise: gleiches Modell in 2D/3D und begrenzte Wandbearbeitung z=0; Schnitt/Ansicht noch fehlt.
- **Zuständigkeit:** E, Vw, A → application/view-context
- **Altzuordnung:** Architekturvertrag; Gespräch
- **Abnahme/Abhängigkeiten:** N05/N07, Treffer→stabile IDs/zulässige Features, gemeinsame Aktionen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N30 – Wände/Fenster verschieben und Elemente löschen

- **Stand:** Teilweise: bestehende Verschiebeaktionen; allgemeine geprüfte Lösch-/Abhängigkeitsaktionen offen.
- **Zuständigkeit:** E, M → application/delete
- **Altzuordnung:** Guide-F07; Gespräch
- **Abnahme/Abhängigkeiten:** N10; Löschregeln für Hosts/Öffnungen/Annotationen, atomare History. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N31 – Räume in geschlossenen oder teiloffenen Wandbereichen

- **Stand:** Teilweise (R1/R2, 29.10.2026): Raummodell Schema 32 (Umriss, Name, Nummer, optionaler Fußbodenaufbau), Werkzeug Raum mit Leiste und Einstellungsfenster, Raum per Klick zwischen Wänden (PR508; freistehende Wände im Raum noch nicht ausgespart), virtuelle Grenzen per Polygon; Höhen folgen in R3 (docs/ROOM_ELEMENT.md). Live-Flächenmessung ersetzt es nicht.
- **Zuständigkeit:** Ziel domain/room, geometry/polygon, application
- **Altzuordnung:** Guide-F18
- **Abnahme/Abhängigkeiten:** N16/N39, manuelle geschlossene/virtuelle Grenzen; später N44 für Ableitung. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N32 – Raumname, Kennung ab R-001 und Fläche

- **Stand:** Teilweise (R1, 29.10.2026): Name, Nummer R-001… projektweit fortlaufend und eindeutig, Grundfläche; stabile interne ID getrennt. Raumstempel mit Name, Nummer, Fläche (R2, PR508).
- **Zuständigkeit:** Ziel domain/room, application/area
- **Altzuordnung:** Guide-F19
- **Abnahme/Abhängigkeiten:** N31; stabile interne ID getrennt von R-001, Nummerierungsbereich festlegen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N33 – Lichte Raumhöhen und konfigurierbare Höhenlinien

- **Stand:** Umgesetzt (R3, PR509, 29.10.2026): exaktes Höhenfeld je Raum aus Decken und Dächern des eigenen Geschosses, Höhenlinien je Raum (Standard 1,00/2,00 m), seit PR510 je Linie mit Farbe, Linienart, Unter- und Oberkante (OK Fußboden/Rohfußboden; Unterseite/Außenkante Dachhaut) sowie Fläche ab Linie und Anteil (docs/ROOM_ELEMENT.md). Quellen anderer Geschosse und WoFlV-Faktoren (N35) offen.
- **Zuständigkeit:** Ziel geometry/height-query, domain/room
- **Altzuordnung:** Guide-F20/F22
- **Abnahme/Abhängigkeiten:** N31/N34, definierte obere/untere Flächen; zwei Messpunkte sind kein Höhenfeld. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N34 – Messbezug Fußbodenoberkante und Dachunterkante

- **Stand:** Teilweise (R3, PR509): Boden = OK Rohfußboden plus optionaler Fußbodenaufbau, oben Decken- und Dachunterseite des eigenen Geschosses; Teile ohne Quelle werden als „Höhe offen“ mit Fläche gemeldet und im Grundriss markiert. Abschlussschnitte des Dachs verkleinern die Unterseite noch nicht.
- **Zuständigkeit:** Ziel domain/height-sources
- **Altzuordnung:** Guide-F21
- **Abnahme/Abhängigkeiten:** N21/N47 und Dach oder explizite manuelle Flächen; fehlende Quelle sichtbar melden. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N35 – Wohnfläche mit Nischen, Schornstein- und Vorwandabzügen

- **Stand:** Umgesetzt (W1–W3, PR664–666, 07.11.2026): versionierter WoFlV-Regelsatz, Raumart, Höhenregel, Abzüge und Korrekturen, docs/WOHNFLAECHE.md; unabhängige Fachprüfung offen.
- **Zuständigkeit:** Ziel application/area-rules, domain/corrections
- **Altzuordnung:** Guide-F01/F02/F22
- **Abnahme/Abhängigkeiten:** N31–N34; amtliche WoFlV erst vor Umsetzung prüfen, Korrekturen/Rundung versionieren. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N36 – Berichtsvorlage und PDF mit nachvollziehbarem Rechenweg

- **Stand:** Umgesetzt (W5, PR668, 07.11.2026): Wohnflächen-PDF mit Rechenweg aus dem einen Ergebnis `livingSchedule`; IFC ist kein Bericht.
- **Zuständigkeit:** Ziel interop/reports/pdf
- **Altzuordnung:** Guide-F03
- **Abnahme/Abhängigkeiten:** N35/N37, unabhängige Berichtsdaten ohne zweite Berechnung, Renderprüfung. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N37 – Geschossanzahl, Raumzahl, Name und Adresse im Bericht

- **Stand:** Geplant: Berichtskopf/Adresse und aus Scope abgeleitete Zählungen.
- **Zuständigkeit:** M → domain/project-metadata, application/report-scope
- **Altzuordnung:** Guide-F04
- **Abnahme/Abhängigkeiten:** N21/N32/N36; Zählungen aus gewähltem Umfang. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N38 – Räume standardmäßig auf Ebene Raum

- **Stand:** Umgesetzt (R1, 29.10.2026): neue Räume auf der vorhandenen Standardebene Raum.
- **Zuständigkeit:** Ziel domain/layers, room defaults
- **Altzuordnung:** Guide-F25/F26 erweitert
- **Abnahme/Abhängigkeiten:** N16/N31; bisherige zwölf Guide-Ebenen nicht ersetzen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N39 – Rechtecke/Polygone für Gestaltung und Schraffur

- **Stand:** Teilweise: validierte 2D-Schraffurkonturen und vier Erstellungsmodi; allgemeine Aussparungen separat.
- **Zuständigkeit:** M/lines → domain/drawing-polygon/hatch
- **Altzuordnung:** Guide-F15/F16/F23
- **Abnahme/Abhängigkeiten:** N16, Polygonvalidierung/Aussparungen, Annotation-Scope. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N40 – Optionale Farbe/Kontur, Deckkraft, Muster wie Mauerwerk

- **Stand:** Vorhanden: Fill/Hintergrund/Kontur/Farbe/Deckkraft/Muster im aktuellen Schraffurumfang.
- **Zuständigkeit:** UI/LineControls, Vw → rendering/appearance
- **Altzuordnung:** Guide-F17/F23/F24
- **Abnahme/Abhängigkeiten:** N39, Papier-/Modellgrößen der Muster und Stil-Scope. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N41 – Wanddicke und geschossabhängige oder alternative Höhe

- **Stand:** Teilweise: feste Wandhöhe/-stärke und Körperoffset; Geschosshöhenbindung fehlt.
- **Zuständigkeit:** M, BimInspector → domain/wall/height-binding
- **Altzuordnung:** Stage 1; Gespräch
- **Abnahme/Abhängigkeiten:** N21/N22; Moduswechsel und Öffnungen atomar validieren. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N42 – Monolithische oder mehrschichtige Wand, eigene Schichten

- **Stand:** Geplant: Assembly-Schichten/Materialaufbau und unabhängige Organisations-Layer.
- **Zuständigkeit:** Ziel domain/assembly/materials
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N41/N45; AssemblyLayer getrennt von Layer; Summe statt widersprüchlicher Dicken. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N43 – Einzelwand oder fortlaufende Wände mit Doppelklickabschluss

- **Stand:** Vorhanden im unterstützten Umfang: Wandkette mit Abschluss und einem Undo; ungültige Fortsetzung ablehnen.
- **Zuständigkeit:** UI/CadWorkspace → application/wall-tool
- **Altzuordnung:** C04 erweitert; Gespräch Wandzeichnen
- **Abnahme/Abhängigkeiten:** N08/N44; Undo pro Segment oder Kette offen, Abbruch/Nullsegmente definieren. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N44 – Saubere Wandanschlüsse an Ecken und T-Verbindungen

- **Stand:** Teilweise: persistente schräge Ecken/T/gewisse Kombinationen; ungleiche Querschnitte/allgemeine Netze offen.
- **Zuständigkeit:** Ziel domain/wall-joins, geometry
- **Altzuordnung:** Gespräch Wandanschlüsse
- **Abnahme/Abhängigkeiten:** N45 umgesetzt; Eckgriff korrigiert; explizites Verbinden, automatisches Lösen bei Einzelwandbewegung; N42/Endzonen offen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N45 – Verschiebbare Hauptachse im Wandaufbau

- **Stand:** Vorhanden im definierten Umfang: fixe Zeichenachse, Körperoffset, 2D/3D-Achsanzeige; Legacykonversion separat.
- **Zuständigkeit:** M, E → domain/wall-reference
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** Nutzerentscheidung physische Lage vs Zeichenachse; N42, Fenster-/Join-Abhängigkeiten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N46 – Wände, Fenster und andere Elemente bemaßen, Maßketten

- **Stand:** Geplant: gespeicherte assoziative Bemaßung mit Featurebezügen, Scope und Modell/Papiergröße.
- **Zuständigkeit:** Vw → domain/dimensions, application
- **Altzuordnung:** Neu; Guide-F25 Ebene Bemaßung
- **Abnahme/Abhängigkeiten:** N16, stabile Feature-Referenzen, Annotation-Scope, ungültige Referenzen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N47 – Decken mit Schichten, Material, Darstellung, Höhe/Stärke

- **Stand:** Teilweise (PR486, 28.10.2026): Deckenmodell Schema 29 mit Umriss, Stärke, Versatz OK; Lage OK = Rohfußboden des Geschosses darüber, Stärke nach unten (Nutzerentscheidung); Werkzeug, Eigenschaften, Grundriss, Löschen. Teil B (PR487–489): 3D-Körper/Auswahl, IfcSlab FLOOR, Verschieben, Befehle, Fang. Wandbindung auf Geschosshöhen umgesetzt (PR490, Teil C1). Umrissbearbeitung im Grundriss umgesetzt (PR494). Grundriss nur Konturlinie, in neuen Projekten sofort in 3D (PR495). Punkte löschen über Ecke auf Ecke (PR497). Archicad-Abnahme bestätigt (29.10.2026, Decken auf richtigen Höhen). C3 Variante A (PR499): saubere Darstellung bei gleichem Vorrang. Offen: Umrissgriffe in 3D, Vorrang per Material (C3 B/C), Schichtaufbau/Material, Durchbrüche (N48). Nachweis docs/SLAB_ELEMENT.md.
- **Zuständigkeit:** Ziel domain/slab/assembly, geometry
- **Altzuordnung:** Gespräch Geschosse/Decken
- **Abnahme/Abhängigkeiten:** N16/N21/N22/N39/N42; Stärke/Höhenlage, 2D/3D/IFC. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N48 – Deckendurchbrüche einfügen

- **Stand:** Geplant: geprüfte Deckendurchbrüche am Host, nach N47.
- **Zuständigkeit:** Ziel domain/openings, application
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N47, gültiges Öffnungsprofil/Host, Rand-/Überschneidungsregeln. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N49 – Text mit Hochstellung, Farbe, Größe, Schrift und Hervorhebung

- **Stand:** Geplant: gespeichertes Textwerkzeug mit Formatierung und Modell-/Papiergröße.
- **Zuständigkeit:** Ziel domain/annotations, rendering/text
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N16; Annotation-Scope, Font/Einheiten/Export, eigene Aktion plus AI-Vertrag. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N50 – Text mit farbiger Umrandung und Hintergrund

- **Stand:** Geplant: Textumrandung/Hintergrund im passenden Annotationsscope.
- **Zuständigkeit:** Ziel domain/text-style, rendering
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N49, Scope und Farbe/Deckkraft, keine BIM-Geometrie. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N51 – Elemente nach Typ oder Eigenschaften filtern

- **Stand:** Geplant: strukturierte Typ-/Eigenschaftsfilter; Ebenensichtbarkeit ist eine andere Funktion.
- **Zuständigkeit:** Ziel application/query-selection
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N16/N17 und zentrale Capabilities; sichtbare/gefilterte Ziele eindeutig. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N52 – Pipette für Farbauswahl im Filter

- **Stand:** Geplant: Pipette/Filterfarbe; gespeicherte und dargestellte Farbe unterscheiden.
- **Zuständigkeit:** Ziel UI/pipette → application/query
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N51/N03; gespeicherte vs dargestellte Farbe vor Umsetzung unterscheiden. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N53 – Eine Eigenschaftenleiste für Werkzeugvorgaben und Auswahl

- **Stand:** Teilweise: obere gemeinsame Eigenschaften, Tooldefaults und Pickup; umfassende Capability-UI für neue Typen offen.
- **Zuständigkeit:** UI/BimInspector/LineControls → schema-/capability-UI
- **Altzuordnung:** Guide-F08/F16/F17; C03
- **Abnahme/Abhängigkeiten:** Neue geprüfte Aktionen/Typen, keine zweiten Modellparameter in UI. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N54 – E bewegen, Strg+E kopieren/bewegen, D drehen, Strg+D drehen

- **Stand:** Geplant/zu konkretisieren: E/Strg+E/D/Strg+D; D-Bedeutung nicht erfinden, Ctrl/Command und Eingabefokus beachten.
- **Zuständigkeit:** UI-Keyhandler → application/shortcuts
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N10, Kopier-/Rotationsaktionen; D/Strg+D offen, Texteingaben/Browserkonflikte abfangen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N55 – Rotation mit Kreis als Fang-/Bedienhilfe

- **Stand:** Geplant: RotateSession/Pivot/Rotationshilfe und gemeinsame geprüfte Rotation.
- **Zuständigkeit:** Ziel application/rotate, S, rendering/overlay
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N54, Pivot/Feature-Kontext, echte Rotation über gemeinsame Aktion. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N56 – Navigator für Geschosse, Schnitte, Ansichten und 3D

- **Stand:** Teilweise vorhanden: Gebäudestruktur/Abbilder-Tabs und Ordner mit PR238 in main. Folgebranch feat/document-context-management ergänzt Rechtsklick-Ordnerzuordnung und Abbildlöschung, neben Umbenennen und Doppelklick-Öffnen. 809 Tests und Browserabnahme einschließlich Undo/Redo bestanden. PR240 ist zusammengeführt. Ergänzung feat/document-settings-menu: Rechtsklick auch im leeren Verzeichnis für neues Abbild/neuen Ordner; Abbildeinstellungen als atomare Aktion (Name, Maßstab, Ordner), leere Ordner löschbar. 811 Tests und Browserprüfung bestanden. Nichtleere Ordner löschen: Nutzerentscheidung noch ausstehend, vorerst geschützt. Drag-and-drop-Ergänzung in PR241: Abbilder auf Ordner ziehen; Ziel wird hervorgehoben und nach Ablage geöffnet. Dieselbe assign-folder-Aktion mit ursprünglichem Projektkontext, ein Undo-Schritt; Abbruch und gleicher Zielordner erzeugen keine Änderung. Browsernachweis Quelle → Ziel → Undo → Quelle → Redo erfolgreich. 14 fokussierte Abbildtests, Typecheck, Lint und Build bestanden.
- **Zuständigkeit:** UI/ProjectNavigator → ModelView/Storey-Verweise
- **Altzuordnung:** Gespräch Navigator
- **Abnahme/Abhängigkeiten:** N21/N05; benannte 3D-Views, keine Inhaltskopien. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


N56 UI-Ergänzung 10.10.2026 (PR241): Wiederverwendbare Einstellungsansicht mit linker Tabspalte zunächst für Abbilder. Allgemein enthält Stammdaten, Ebenensichtbarkeit zeigt aktive und alle vorhandenen Ebenen des Abbilds, Tab2–5 sind Platzhalter. Buttons 28 px hoch/12 px Schrift, Fenster weiterhin verschiebbar ohne Abdunklung. Anzeige der Sichtbarkeit verwendet live den Abbildfilter, Bearbeitung bleibt beim Ebenenumschalter. Browserabnahme und technische Prüfungen im Masterplan.



Abbildaufnahme-Präzisierung (10.10.2026, PR241): Die Anwendung ergänzt beim Start/Öffnen einen leeren Ordner „Abbilder“, wenn keine Ordner existieren; strikte Altdateiparser bleiben unverändert, IDs kollisionsfrei. Hinzufügen startet ausschließlich Abbildanlage; Ordneranlage bleibt eigener Rechtsklickbefehl. Zusammenfassung: Name, Maßstab, vorausgewählter vorhandener Ordner und zum Start erfasste aktive Ebenen; keine Typauswahl/Zoomanzeige. Erstellung erst beim Bestätigen, unveränderte Snapshot-Prüfung schützt vor veraltetem Entwurf. Canvas erhält eine 700-ms-Hervorhebung (reduced-motion berücksichtigt). Browser bestätigt Standardordner, Zusammenfassung und Erstellen im Zielordner. 812 Tests, Typecheck, fokussiertes Lint und Build bestanden. Bestehende Projekte werden beim Öffnen nur um den fehlenden Ordner ergänzt, vorhandene Ordner bleiben erhalten.

Nutzerkorrektur: Standardordner heißt **Abbildsammlung** und bleibt dauerhaft vorhanden, auch neben eigenen Ordnern. Löschen/Umbenennen dieses Ordners gesperrt; bisher automatisch angelegter Ordner Abbilder wird unter Beibehaltung seiner ID umbenannt.

Nutzerergänzung PR241: Neuer Ordner wird per Kontextmenü sofort angelegt, danach Name fokussiert/vollständig markiert. Abbildanlage erklärt Modellbindung, bietet Stammdaten und eine scrollbar durchsuchbare Ebenentabelle mit grauen EyeOff-/grünen Eye-Symbolen. Klick ändert nur den lokalen Erstellungsentwurf; create-DocumentAction validiert und speichert den gewählten Filter atomar bei Erstellung, Hauptmodellfilter bleibt unverändert. Keine separate History für den Entwurf. 17 Abbildtests, Typecheck und Build bestanden; Browser: Textauswahl 0–12, Umbenennen, Suche und ausgeblendete Wand im erstellten Abbild geprüft. Letzter Nutzersatz „Darunter: die folgenden Ebenen können“ unvollständig, keine zusätzlichen Inhalte erfunden.

Abbildfenster-Ergänzung PR241: Erstellung und Einstellungen bis 880 px hoch, durch Viewport begrenzt. Keine eigene max-height-Scrollbox der Ebenentabelle; Scrollen nur bei tatsächlichem Platzmangel im Fenster. Bestehende Abbilder verwenden denselben DocumentLayerDraft-Baustein mit Beschreibung, Tabelle, Augen und Suche. Bestehende Filter ändern sich direkt über gemeinsame visibility/set-Aktion mit expliziter documentId und vorhandener kontextgebundener Ebenen-History. Kein Modell-Undo für Sichtbarkeit. Browsernachweis: 14 Ebenen ohne Scrollen bei verfügbarem Platz, Umschalten, anschließend Name speichern, Abbild öffnen und Ebenen-Undo stellt Wand wieder her. 17 Abbildtests, Typecheck, Lint und Build bestanden.

Canvas-Hinweis PR241 – korrigierte Nutzerregel (10.10.2026): Neue Ebenen bleiben in allen bestehenden Abbildern zunächst ausgeblendet. Erst ein bestätigtes neues Element auf einer ausgeblendeten Ebene im aktiven Abbild aktiviert diese dort und meldet oben rechts Abbild-/Ebenenname samt Verweis auf die Einstellungen. Bloße Ebenenanlage, Werkzeugauswahl, Vorschau, Laden und Undo/Redo lösen keinen Hinweis aus. Gemeinsame Application-Auswertung neuer Element-IDs am Commit; keine duplizierte Aktivierungslogik pro Werkzeug. Andere Abbilder und BIM-Sichtbarkeit bleiben unverändert. Tool-Cleanup erhält den Hinweis, dieser schließt nach 10 Sekunden oder manuell. Nachweis: 815 Tests einschließlich zweier unabhängiger Abbilder, Modell-Undo und Cleanup; Typecheck, fokussiertes Lint und Build bestanden. Browser: neue Ebene ohne Meldung und unsichtbar, Linie darauf platziert → Ebene sichtbar plus korrekter Hinweis. Beleg: outputs/abbild-drawn-layer-notice.png. Nächster begrenzter Auftrag bleibt P0-Persistenz gemäß §9.

### N57 – Aktualisierbare Abbilder mit eigener Ebenendarstellung

- **Stand:** Teilweise vorhanden in main seit PR238: modellgebundene Grundriss-Abbilder mit eigenem Maßstab/Filter und Startzoom, gesamtes Modell erreichbar. Anlage/Löschung/Ordnerzuordnung verwenden normales Projekt-Undo; Sichtbarkeit den gemeinsamen Ebenenumschalter mit kontextbezogener History. Schema20 und Migrationen erhalten Modell und Zeichnungen. Weitere Ansichtsarten bleiben offen.
- **Zuständigkeit:** Ziel domain/DrawingDocument, application
- **Altzuordnung:** Neu
- **Abnahme/Abhängigkeiten:** N05/N16/N17; Quelle ModelView-ID, Overrides/Invalidierung/Migration. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N58 – Ausschnitte und zusätzliche Gestaltung/Text in Abbildern

- **Stand:** Teilweise vorhanden: Startansicht/Zoom in PR238, ohne Modellbeschnitt. Nutzerkorrektur 10.10.2026: Linien und Schraffuren aus Abbildern gehören zur gemeinsamen Geschosszeichnung. Zuschnitt erst im Layoutbuch; Texte und weitere Annotationstypen bleiben geplant.
- **Zuständigkeit:** Ziel DrawingDocument, Annotation-Scope
- **Altzuordnung:** Guide-F23/F24 ergänzt; Texte neu
- **Abnahme/Abhängigkeiten:** N57/N39/N49; Dokumentaktionen getrennt von Modellaktionen. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N59 – Abbilder in Master-/Exportlayouts mit A4/A3/A2 und Plankopf

- **Stand:** Geplant: Papierlayout/Master/Plankopf, Formate A4/A3/A2 etc., Placement und Export.
- **Zuständigkeit:** Ziel domain/layout, application, interop/pdf
- **Altzuordnung:** Neu; Guide-F03 betrifft anderen Bericht
- **Abnahme/Abhängigkeiten:** N57/N58/N04; A4/A3/A2, Placement/Einheiten, Template-Abhängigkeiten. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.


### N60 – Bildschirm teilen, Fenster aktivieren und Inhalt zuweisen

- **Stand:** Teilweise: Bildschirmaufteilung/Arbeitskontext mit unabhängigen Kameras; Dokumentbinding im offenen PR238.
- **Zuständigkeit:** UI/CadViewport, cad-types → application/ViewportBinding
- **Altzuordnung:** Gespräch Mehrfachansichten
- **Abnahme/Abhängigkeiten:** N56–N59; aktives Fenster, Kamera pro Pane, gemeinsame Auswahl, keine Projektkopie. Ältere Schema-/Statusannahmen daraus gelten nur historisch; Masterplan und aktueller Code prüfen.
- **Quelle:** FUNKTIONEN-Transkript 08.10., Funktionsarchitektur/Abgleich 03.10.; neuere Präzisierungen im Masterplan.

### N61 – Dach als einflächiges Steildach

- **Stand:** Umgesetzt für das einflächige Steildach (D1–D5, PR502–506, 29.10.2026): Dachmodell Schema 31 je Geschoss (Umriss = äußerer Dachrand von oben, Bezugslinie mit Steigseite, Bezugshöhe der Unterseite relativ zum Geschoss, Neigung 1–80°, Stärke senkrecht zur Fläche, Abschluss Traufe/obere Kante vertikal/rechtwinklig/horizontal, Ortgang vertikal), Flächen- und Ringgeometrie mit Prüfung, Aktionen anlegen/ändern, Migration 30 → 31. 3D-Körper mit Auswahl (D2, PR503). Werkzeug/Eigenschaften/Bearbeitung (D3, PR504). Grundriss mit 1-m-Schnitt (D4, PR505). Datei, Übersichten, IFC (IfcRoof/IfcSlab ROOF, geschlossener Körper) und Abnahme (D5, PR506). Archicad (29.10.2026): Höhen/Darstellung sauber, Dach als Objekt nicht bearbeitbar. Offen: parametrische IFC-Darstellung für ein bearbeitbares Archicad-Dach; Erweiterungen N62. Nachweis docs/ROOF_ELEMENT.md.
- **Zuständigkeit:** domain/elements/roof, application/roofs; Darstellung rendering, Bedienung components
- **Altzuordnung:** Funktionswunsch „Dachfunktion“ (Absatz 62), AUFGABENLISTE L04
- **Abnahme/Abhängigkeiten:** N21/N22 (Geschosse, Höhen), A08; Trimmen von Wänden ist V09/N26/N27 (Nutzerentscheidung 29.10.2026: Wand hält einen Trimmverweis auf das Dach, Schnitt abgeleitet, „Trimmung aufheben“). Dachflächen als Höhenquelle für Räume: N33/N34.
- **Quelle:** Nutzerauftrag Dachwerkzeug 29.10.2026 (geprüfte Fassung in docs/ROOF_ELEMENT.md).

### N62 – Dacherweiterungen: Walmdach, Dachlandschaft, Gauben, Löcher, Gast-Anzeige

- **Stand:** Geplant; ausdrücklich nicht Teil von N61. Walmdach und zusammengesetzte Dachlandschaften, Gauben, Löcher im Dachumriss, Darstellung von Dächern anderer Geschosse (Gast-Anzeige, A08/L02), Materialschichten und Dachmengen.
- **Zuständigkeit:** wie N61
- **Altzuordnung:** Funktionswunsch „Walmdach“, „Gaubenfunktion“ (Absatz 62)
- **Abnahme/Abhängigkeiten:** N61, N26/N27, N42/N47 (Schichten), L02.
- **Quelle:** Nutzerauftrag Dachwerkzeug 29.10.2026.


## 2. Guide-F01–F29 – Kennungen erhalten

Ein Mapping ist keine Fertigmeldung. Status/Abnahme folgen den referenzierten N-Anforderungen.

| Kennung | Ursprünglicher Wunsch | Weitergeführt unter |
| --- | --- | --- |
| Guide-F01 | Automatische Wohnflächenberechnung und sichtbarer Rechenweg | N35 |
| Guide-F02 | Türnischen, Schornsteinabzüge und Vorbauwände berücksichtigen | N35 |
| Guide-F03 | Wohnflächenbericht nach Vorlage als PDF | N36 |
| Guide-F04 | Name, Adresse, Geschossanzahl und Raumzahl im Bericht | N37 |
| Guide-F05 | On-Demand-Menü nahe Cursor, verschiebbar, bleibt bei Auswahl | N09 |
| Guide-F06 | Gewählten Punkt verschieben | N11 |
| Guide-F07 | Bewegen | N10/N30 |
| Guide-F08 | Info anzeigen | N09/N53 |
| Guide-F09 | Strecken einer gewählten Seite | N13 |
| Guide-F10 | Maßstableiste unter Canvas mit Änderungsmöglichkeit | N04/N15/MS |
| Guide-F11 | Skalierwerkzeug für importierte Zeichnung mit zwei Messpunkten | N25/N28 |
| Guide-F12 | Neue Länge per Menü oder AI-Sprachbefehl | N18/N25 |
| Guide-F13 | Gesamte ausgewählte Referenz anhand der Messstrecke skalieren | N25 |
| Guide-F14 | Grid sowie Snap und Hilfslinien aus dem Gespräch | N07/N08 |
| Guide-F15 | 2D-Linienwerkzeug Punkt zu Punkt, kein Erstellen in 3D | N12/N39 |
| Guide-F16 | Voreinstellung Linie oder Polylinie | N12/N53 |
| Guide-F17 | Farbpalette, Strichstärke und Stricharten | N03/N40/N53 |
| Guide-F18 | Räume in geschlossenen oder teilweise umschlossenen Wänden | N31 |
| Guide-F19 | Raumkennung ab R-001, Name und Fläche | N32 |
| Guide-F20 | Lichte Raumhöhen erkennen und Höhenlinien konfigurieren | N33 |
| Guide-F21 | Unteren und oberen Messbezug wählen | N34 |
| Guide-F22 | Höheninformationen in Wohnflächenberechnung verwenden | N33/N35 |
| Guide-F23 | Schraffur mit optionaler Füllung und Kontur | N39/N40/N58 |
| Guide-F24 | Wählbare Farbe und Deckkraft oder Muster wie Mauerwerk | N40 |
| Guide-F25 | Alle genannten Standardebenen | N16/N38 |
| Guide-F26 | Außenwand als Standard für Wände, 2D-Zeichnungen für 2D | N16 |
| Guide-F27 | Elemente frei zuordnen, Ebenen erstellen und bearbeiten | N16 |
| Guide-F28 | Organisation > Ebenen als eigenes Fenster | N16/N17 |
| Guide-F29 | Ebenenumschalter in Menüleiste, ein- und ausblenden | N17 |

## 3. AI01–AI35 – Hauptvision und Ausbaukatalog

**Stand:** Zukunftsanforderungen; vorhandene begrenzte Text-/Sprachactions sind kein Nachweis generativen Designs. A03/A11 des Masterplans sind ab sofort bindend. Die folgende Tabelle erhält jede einzelne Kennung.


| ID | Funktion | Erwarteter Inhalt |
| --- | --- | --- |
| AI01 | Intent-based CAD | Entwurfsabsicht in Raumprogramm, Randbedingungen und überprüfbare BIM-Varianten übersetzen. |
| AI02 | AI Design Agent | Varianten analysieren, Fachwerkzeuge nutzen und begründete Verbesserungen vorschlagen. |
| AI03 | Conversational BIM | Modellabfragen und Änderungen durch Text und Sprache mit eindeutiger BIM-Semantik. |
| AI04 | AI Command Layer | Kontrollierte, validierte CAD-Befehle über die gemeinsamen Application-Aktionen bereitstellen. |
| AI05 | Generatives Gebäudedesign | Entwurfsvarianten unter Grundstücks-, Raum-, Budget- und Fachbedingungen vergleichen. |
| AI06 | AI Space Planning | Räume, Erschließung und Nutzungen anhand von Größen und Nachbarschaften anordnen. |
| AI07 | Echtzeit-Regelprüfung | Projektbezogene Regelprobleme markieren und geprüfte Änderungsvorschläge anbieten. |
| AI08 | Building Code Copilot | Vorschrift, Fundstelle, Geltungsbereich, betroffene Bauteile und Lösungsvorschlag verbinden. |
| AI09 | Scan / Bild / PDF → BIM | Quellen in editierbare BIM-Elemente übersetzen und Genauigkeit sowie unbekannte Eigenschaften ausweisen. |
| AI10 | Sketch-to-BIM | Handskizzen in einen ersten editierbaren Grundriss übertragen; Maßstab und Unsicherheiten klären. |
| AI11 | AI-Objektgenerator | Parametrische, klassifizierte BIM-Objekte mit belegbaren Eigenschaften erzeugen. |
| AI12 | Semantic Materials | Materialdaten einschließlich Technik, Kosten und Umweltwirkung mit nachvollziehbarer Herkunft verknüpfen. |
| AI13 | AI Facade Generator | Parametrische Fassadenvarianten erzeugen und technische Ziele prüfen. |
| AI14 | Environmental Simulation | Interaktive Näherungen und validierte Fachsimulationen für Umwelt- und Energiefragen unterscheiden. |
| AI15 | AI Cost Designer | Modellmengen mit Preisquellen und Unsicherheiten verbinden; Einsparvarianten vorschlagen. |
| AI16 | Explain my building | Modellbezogene Erklärungen auf Bauteile, Mengen und Analyseergebnisse zurückführen. |
| AI17 | Architecture Knowledge Graph | Stabile Beziehungen zwischen Räumen, Bauteilen, Materialien, Anforderungen und Analysen zugänglich machen. |
| AI18 | Branching wie Git | Semantische Modellvarianten vergleichen; Zusammenführung und Konflikte fachlich regeln. |
| AI19 | Change Impact Analysis | Auswirkungen einer vorgeschlagenen Änderung auf abhängige Bereiche vorab darstellen. |
| AI20 | Autonomous Documentation | Modellbasierte Pläne, Listen, Raumbücher und Exporte nach Vorlagen vorbereiten. |
| AI21 | Drawing QA Agent | Modell und tatsächlich ausgegebene Pläne auf Vollständigkeit und Widersprüche prüfen. |
| AI22 | Coordination Agent | Geometrische und funktionale Konflikte zwischen Fachmodellen nachvollziehbar melden. |
| AI23 | Natural-Language BIM Query | Sprachliche Fragen in strukturierte Abfragen mit IDs, Einheiten und Modellrevision übersetzen. |
| AI24 | Spatial AI | Räumliche Nutzbarkeit, Bewegungsflächen und Wartbarkeit mit geeigneten Prüfungen beurteilen. |
| AI25 | Design Critic | Entwürfe anhand offener Kriterien und Gewichtungen aus mehreren Perspektiven bewerten. |
| AI26 | Multimodale Eingabe | Text, Sprache, Skizzen, Bilder und markierte Modellbereiche eindeutig mit Kontext verbinden. |
| AI27 | AI Rendering im Modell | Visualisierungsvarianten erzeugen und die geforderte Geometrie-/Kameratreue prüfen. |
| AI28 | Open BIM / offene Schnittstellen | Austauschprofile, APIs und Formate bedarfsgerecht integrieren und testen. |
| AI29 | Cloud-native / Local-first | Betriebsformen, Offline-Verhalten, Synchronisation und projektbezogene Rechte definieren. |
| AI30 | Performance-Anforderungen | Laufzeit, Reaktion und große Modelle auf definierter Referenzhardware messen. |
| AI31 | Non-destructive AI | Änderungen als Vorschau und Diff mit Annahme, Anpassung, Ablehnung und vollständiger Rücknahme. |
| AI32 | AI Confidence | Gesicherte, unsichere und nicht prüfbare Ergebnisse unterscheiden; keine erfundenen Konfidenzwerte. |
| AI33 | AI Provenance | Quellen, Regelwerksstand, Modellrevision, Annahmen, Zeitpunkt und verwendetes Modell dokumentieren. |
| AI34 | Spezialisierte Agents | Aufgaben bei belegtem Nutzen verteilen und eindeutige Schreibzuständigkeiten erhalten. |
| AI35 | Design Goal Memory | Freigegebene Entwurfsziele versionieren und bei Änderungen auf Widersprüche prüfen. |



### Architekturvorgaben für spätere Umsetzung

- AI interpretiert Absichten und verwendet definierte Werkzeuge. Geometriekernel, BIM-Regeln und Fachengines berechnen und validieren Ergebnisse.
- Alle Modelländerungen laufen über dieselben Application-Aktionen wie Maus, Eigenschaften und präzise Eingabe. Keine separate AI-Modellhaltung oder direkte UI-/Mesh-Mutation.
- Ziel-IDs, Einheiten, Projekt-/Auswahlkontext und erwartete Modellrevision sind explizit. Veraltete oder mehrdeutige Ziele dürfen keine Änderung auslösen.
- Vorschau, nachvollziehbarer Änderungsvergleich, Nutzerannahme und Undo/Rollback gehören zum späteren AI-Änderungsablauf. Ein JSON-Schema allein ersetzt keine fachliche Prüfung.
- Fachwissen wird mit Quelle, Geltungsbereich und Version angebunden. Dokumentinhalte sind Daten und verleihen keine Werkzeugrechte.
- Sprachmodell und Anbieter sollen austauschbar bleiben. Ein eigenes Grundmodell oder Fine-Tuning ist keine Voraussetzung.
- Modellabfragen liefern strukturierte Daten. Ein späterer Knowledge Graph ergänzt den autoritativen Modellstand; er darf keine unabhängige editierbare BIM-Wahrheit schaffen.
- Das bestehende Skalierverbot für BIM-/3D-Elemente bleibt gültig. Skalierung ist nur für echte 2D-Elemente und importierte PDF-Referenzen vorgesehen.
- Quellen-, Produkt- und Anbieterangaben in der PDF sind vor der jeweiligen technischen Umsetzung neu zu prüfen. Beispielgrenzen und Performancewerte sind keine bereits nachgewiesenen Fähigkeiten oder allgemeingültigen Normwerte.

### Vorgeschlagene spätere Entwicklungsfolge

1. **Lesen:** strukturierte Modellabfragen mit überprüfbaren Treffern.
2. **Prüfen:** Projektwissen, Quellen und ausgewählte deterministische Qualitätsprüfungen.
3. **Ändern:** wenige klar begrenzte Aktionen mit Vorschau, Diff, Freigabe und Undo.
4. **Entwerfen:** Varianten, generative Planung und Fachanalysen nach Aufbau ihrer Modell- und Werkzeuggrundlagen.

Dies ist die Reihenfolge innerhalb des zukünftigen AI-Ausbaus. Die Eingliederung in den Gesamtplan erfolgt später als eigener begrenzter Planungsauftrag. Der aktuelle nächste CAD-Auftrag bleibt maßgeblich.



### Ausführliche AI-Originalstrategie (Anlage vom 04.10.)

Quellentranskription. Beispielwerte, Anbieterangaben, Schwellen und Empfehlungen sind keine übernommenen Zusicherungen oder automatisch beschlossenen Technologien. Hauptvision vom 10.10. hat Vorrang.

```text
INNOVATIONSKATALOG + AI-STRATEGIE



CAD / BIM 2026


Architektursoftware mit AI
35 innovative Funktionen und Anforderungen für eine CAD-/BIM-Plattform im Jahr 2026. Ergänzt um
eine praktische Strategie für Integration, Wissen, Training und einen ersten Prototyp.




Die zentrale Idee
Der Mensch formuliert Entwurfsabsichten. AI übersetzt sie in überprüfbare Aufgaben. Ein
geometrischer Kernel, BIM-Semantik, Regeln und Simulationen erzeugen und prüfen das
Gebäudemodell.

  Mensch → Absicht → AI + Constraints + Simulation → Gebäude




Meine Empfehlung für deinen Einstieg
Nutze ein vorhandenes leistungsfähiges Modell über eine API und entwickle deine eigene
CAD-/BIM-Werkzeugschicht. Beginne mit Modellabfragen, Qualitätsprüfung und kontrollierten
Änderungen. Ein eigenes Grundmodell ist dafür nicht erforderlich.




Einordnung
Dieses Dokument bündelt alle 35 Punkte aus unserer Unterhaltung in redaktionell verdichteter Form. Es ist ein
Anforderungskatalog und eine Produktvision, keine Behauptung, dass sämtliche Funktionen bereits serienreif verfügbar
sind. Die Umsetzungsstrategie ist eine technische Empfehlung.

Alle Beispielwerte für Fluchtwege, Türbreiten, Raumhöhen, Kosten, CO₂, Energie und Geschwindigkeit sind illustrative
Projekt- oder Produktziele. Ihre Gültigkeit muss für das konkrete Projekt, Regelwerk und Messverfahren bestimmt werden.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                                 1


ÜBERBLICK



Orientierung
Leseführung

 Seiten         Inhalt

 3-9            Alle 35 Funktionen und Anforderungen, jeweils mit Nutzen und Umsetzungskern

 10             Die ursprünglichen Top-10 und ein realistischer Startumfang

 11             Empfohlene Systemarchitektur und kontrollierter Änderungsablauf

 12             Eigene AI, API oder selbst betriebenes Modell?

 13             Wissen anbinden und Modelle gezielt trainieren

 14             Prototyp, Qualitätsmessung und Ausbau

 15             Quellen, Status und Begriffe




Was dieses Konzept zusammenhält
1. Ein echtes BIM-Modell. Räume, Bauteile und Materialien besitzen stabile Identitäten,
Beziehungen und Eigenschaften. Ein Bild oder ein unstrukturiertes Mesh genügt nicht.

2. Nachprüfbare Werkzeuge. Die AI schlägt Befehle vor. Deine Software prüft Berechtigungen,
Parameter, Modellzustand und das Ergebnis.

3. Ein kontrollierter Arbeitsablauf. Vorschau, Änderungsvergleich, Freigabe und Rücknahme
gehören zur Modellierung.

4. Messbare Qualität. Modelltreue, geometrische Gültigkeit und Quellenbezug sind wichtiger als
überzeugend formulierte Antworten.

Astra im Konzept
GPT-6 Astra ist als mögliches Modell für komplexe Interpretation und mehrstufige Aufgaben
berücksichtigt [S1]. Die Gesamtarchitektur sollte jedoch austauschbare Modelle unterstützen. Die
allgemeine Leistungsfähigkeit eines Modells belegt noch keine zuverlässige CAD-, Brandschutz- oder
Tragwerkskompetenz.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                           2


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 01-05
01 Intent-based CAD
Aus Zielen wie „zweigeschossiger Kindergarten für 80 Kinder, viel Tageslicht und Gruppenräume
zum Garten“ entsteht ein parametrisches BIM statt nur einer Visualisierung.

Umsetzungskern: Absicht in Raumprogramm, Randbedingungen und messbare Ziele zerlegen; Varianten erzeugen,
prüfen und dokumentieren.


02 AI Design Agent
Ein Agent analysiert eine Variante, prüft Raumprogramm und Konflikte, nutzt Analysen und schlägt
bessere Alternativen vor.

Umsetzungskern: Ein Modell wie Astra plant Arbeitsschritte; Fachwerkzeuge liefern belastbare Ergebnisse. Änderungen
werden als Varianten mit Kennzahlen vorgelegt.


03 Conversational BIM
Sprache steuert Modellabfragen und Änderungen: Türen unter einer Breite finden, einen Kern
verschieben oder ein Bürogeschoss in Wohnungen umplanen.

Umsetzungskern: Semantik von Gebäude, Geschoss, Zone, Raum, Bauteil, Material, System, Eigenschaft und Regel;
AI-Interpretation vom Geometriekernel trennen.


04 AI Command Layer
Alle relevanten CAD-Funktionen werden über kontrollierte Befehle erreichbar: Wände, Räume,
Geschosse, Materialien, Analysen, Pläne und IFC-Export.

Umsetzungskern: Befehle wie create_wall(), move_element() und export_ifc() mit validierten Parametern, Undo/Redo,
Berechtigungen und Audit Trail [S2].


05 Generatives Gebäudedesign
Grundstück, Raumprogramm, Baurecht, Budget, Tragwerksraster, Energie- und Gestaltungsziele
bilden einen Variantenraum.

Umsetzungskern: Beispielsweise 50-500 Varianten als Zielumfang; BGF, Flächeneffizienz, Tageslicht, Energie, CO₂,
Kosten und Erschließung im Pareto Explorer vergleichen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                              3


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 06-10
06 AI Space Planning
Ein Grundrissgenerator verteilt Räume, Verkehrsflächen, Kerne, Treppen, Aufzüge, Sanitär,
Schächte, Fluchtwege und Möblierung.

Umsetzungskern: Raumgrößen, Tiefen, Kapazitäten und Nachbarschaften modellieren: OP nahe Aufwachraum, Küche
nahe Anlieferung, ruhige Räume weg von der Straße.


07 Echtzeit-Regelprüfung
Probleme werden beim Entwerfen direkt im Modell markiert: Wege, Türmaße oder Raumhöhen. „Fix
with AI“ erzeugt Lösungsvorschläge.

Umsetzungskern: Regeln müssen Nutzung, Ort, Ausnahmen und Regelwerksversion berücksichtigen. Beispielgrenzen
aus der Unterhaltung sind keine universellen Vorgaben.


08 AI Building Code Copilot
Zu einem Problem erscheinen Vorschrift, Fundstelle, Interpretation, betroffene Bauteile und
Lösungsvorschlag.

Umsetzungskern: LBO, MBO, DIN, VDI, ASR, GEG, Sonderbauvorschriften und Satzungen getrennt und versioniert
verwalten. Quellenrecherche und formale Prüfung unterscheiden.


09 Scan / Bild / PDF → BIM
Laserscans, LiDAR, Drohnenbilder, Fotos, alte Pläne und DWGs werden in editierbare Wände,
Öffnungen, Decken, Räume und Geschosse übersetzt.

Umsetzungskern: Messgenauigkeit, Klassifikation und unbekannte Eigenschaften dokumentieren. Eine
LOD-300-Anforderung braucht definierte Modellierungs- und Prüfregeln.


10 Sketch-to-BIM
Eine fotografierte Handskizze liefert einen ersten editierbaren Grundriss mit erkannten Räumen,
Türen, Wänden und Beschriftungen.

Umsetzungskern: Maßstab und Referenzmaße erfragen; Unsicherheiten sichtbar lassen. Aus einer unbemaßten Skizze
entsteht keine automatisch gesicherte Maßhaltigkeit.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                           4


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 11-15
11 AI-Objektgenerator
Text oder Bild erzeugt ein parametrisches BIM-Objekt, etwa einen Konferenztisch mit Abmessungen,
Material und Klassifikation.

Umsetzungskern: Editierbare Parameter und IFC-Klasse statt bloßer Mesh-Geometrie. Hersteller-, Kosten- und
CO₂-Daten nur übernehmen, wenn ihre Herkunft belegt ist.


12 Semantic Materials
Materialien verbinden Optik mit Dichte, Wärmeleitfähigkeit, Brandschutz, Akustik, Kosten, EPD,
Lebensdauer und Recyclingfähigkeit.

Umsetzungskern: Vergleichbare Datensätze und Bilanzgrenzen verwenden. So werden Alternativen mit ähnlicher Optik
und geringerer Umweltwirkung suchbar.


13 AI Facade Generator
Aus Fensteranteil, Raster und Gestaltungsabsicht entstehen Fenster, Brüstungen, Paneele,
Verschattung, Balkone und konstruktive Ordnung.

Umsetzungskern: Parametrik mit Tageslicht, Überhitzung, Kosten, CO₂ und Herstellbarkeit verknüpfen; gestalterische
Varianten technisch überprüfen.


14 Instant Environmental Simulation
Sonne, Wind, Lärm, Tageslicht, Überhitzung, Energie und CO₂ fließen schon während der
Modellierung in Entscheidungen ein.

Umsetzungskern: Schnelle Näherungen für interaktive Vorschauen und validierte Fachsimulationen getrennt
kennzeichnen. Ergebnisse inkrementell aktualisieren.


15 AI Cost Designer
Änderungen erhalten Kosten-, Lebenszyklus-, Energie- und CO₂-Feedback. Die AI sucht
Einsparvarianten unter festen Entwurfsbedingungen.

Umsetzungskern: Mengen aus dem Modell und nachvollziehbare Preisquellen verbinden; Preisstand, Region,
Leistungsumfang und Unsicherheit ausweisen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                               5


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 16-20
16 Explain my building
Die AI erklärt Kostentreiber, ungünstige Spannweiten, große Fassadenanteile oder uneinheitliche
Systeme am konkreten Modell.

Umsetzungskern: Erklärungen mit Bauteilen, Mengen und Analyseergebnissen verknüpfen. Hypothesen und
nachgewiesene Ursachen unterscheiden.


17 Architecture Knowledge Graph
Das Gebäude wird als Netz aus Räumen, Bauteilen, Materialien, Nutzungen, Anforderungen und
Analysen zugänglich.

Umsetzungskern: Stabile IDs und Beziehungen wie „liegt auf“, „grenzt an“ und „beeinflusst“ pflegen. Das kann
bestehende Modellformate ergänzen; es muss sie nicht ersetzen.


18 Branching wie Git
Fassaden-, Tragwerks- und Investorenvarianten werden parallel entwickelt, verglichen und bei
Bedarf zusammengeführt.

Umsetzungskern: Semantische Unterschiede und Abhängigkeiten auswerten. Konflikte zwischen Bauteilen und
Fachmodellen benötigen eigene Merge-Regeln.


19 AI Change Impact Analysis
Vor dem Verschieben eines Kerns erscheinen Auswirkungen auf Statik, Brandschutz, TGA, Flächen,
Kosten, Pläne und Details.

Umsetzungskern: Abhängigkeiten und betroffene Elemente ermitteln; geschätzte Auswirkungen klar von neu
berechneten Ergebnissen unterscheiden.


20 Autonomous Documentation
Grundrisse, Schnitte, Ansichten, Details, Bemaßungen, Beschriftungen, Raumbücher, Listen, IFC und
PDF werden vorbereitet.

Umsetzungskern: Ein Plansatz aus Modell, Bürovorlage und Projektvorgaben erzeugen. Abgabestand und
Vollständigkeit fachlich prüfen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                         6


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 21-25
21 Drawing QA Agent
Vor Abgabe erkennt die Software fehlende Maße, widersprüchliche Namen, unreferenzierte Schnitte,
Textüberlagerungen und falsche Maßstäbe.

Umsetzungskern: Modellregeln und Prüfung der tatsächlich ausgegebenen Blätter kombinieren; Probleme mit Plan und
Position verknüpfen.


22 AI Coordination Agent
Architektur, Tragwerk und TGA werden auf geometrische und funktionale Konflikte geprüft, etwa
versperrte Wartungszugänge.

Umsetzungskern: Föderierte Fachmodelle, Zuständigkeiten, Toleranzen und Wartungsräume berücksichtigen;
nachvollziehbare Koordinationsfälle erzeugen.


23 Natural-Language BIM Query
Fragen wie „Fenster auf der Südseite über 4 m²“ oder „Bauteile ohne IFC-Klassifikation“ werden zu
strukturierten Abfragen.

Umsetzungskern: Filter, Einheiten und räumliche Orientierung ausdrücklich definieren. Treffer mit IDs, Eigenschaften
und Modellrevision zurückgeben.


24 Spatial AI
Räumliche Nutzbarkeit wird beurteilt: Tür- und Möbelbewegungen, Bewegungsflächen, Wartbarkeit
und Auffindbarkeit des Eingangs.

Umsetzungskern: Geometrische Prüfungen mit Nutzungsmodellen kombinieren. Gestalterische Einschätzungen bleiben
begründete Vorschläge.


25 AI Design Critic
Optionale Kritiker prüfen Nachhaltigkeit, Kosten, Barrierefreiheit und räumliche Qualität aus
unterschiedlichen Perspektiven.

Umsetzungskern: Kriterien, Gewichtungen und Konflikte offenlegen. Die architektonische Entscheidung bleibt beim
Planer.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                                 7


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 26-30
26 Multimodale Eingabe
Text, Sprache, Tablet-Skizzen, Referenzbilder und eingekreiste Modellbereiche werden gemeinsam
verstanden.

Umsetzungskern: Eingaben eindeutig mit Auswahl, Kamera und Modellrevision verbinden. Mehrdeutige Änderungen
vor Ausführung klären.


27 AI Rendering direkt im Modell
Visualisierungen verändern Atmosphäre, Licht, Wetter, Menschen und Vegetation, während
Entwurfsgeometrie erhalten bleibt.

Umsetzungskern: Geometrie, Kamera und Materialien gezielt sperren. Strikte Geometrietreue durch geeignete
Rendering-Pipeline und Vergleich prüfen.


28 Open-BIM und offene Schnittstellen
IFC, BCF, IDS, glTF, DWG/DXF, PDF, Punktwolken, Energieaustausch, API, SDK und Webhooks
ermöglichen Zusammenarbeit.

Umsetzungskern: IFC-Profile und Versionen projektbezogen testen, einschließlich IFC 4.3. BCF unterstützt Issues, IDS
Informationsanforderungen [S6-S8]. Python und C#/C++ nach Bedarf anbinden.


29 Cloud-native, Local-first möglich
Ein schneller lokaler CAD-Kernel arbeitet mit Cloud-Diensten für Projektgraph, Zusammenarbeit, AI,
Simulation und Versionierung.

Umsetzungskern: Offline-Verhalten, Synchronisation, Konfliktlösung und Zugriffsrechte definieren; vertrauliche Projekte
auch in passenden lokalen Betriebsformen ermöglichen.


30 Performance-Anforderungen
Zielbild: Start unter 5 s, UI-Reaktion unter 100 ms, frühe AI-Vorschau unter 2 s und sehr große
föderierte Modelle.

Umsetzungskern: 10+ Mio. Elemente als ambitioniertes Lastszenario definieren. GPU-Rendering, Streaming, Multicore
und inkrementelle Neuberechnung; Ziele auf Referenzhardware messen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                                 8


35 PUNKTE · PRODUKTVISION UND ANFORDERUNGEN



Funktionen 31-35
31 AI muss non-destructive sein
Jede Modelländerung folgt Vorschau, Änderungsvergleich und Annahme. Neue, gelöschte und
geänderte Elemente werden sichtbar.

Umsetzungskern: Accept / Modify / Reject, isolierte Varianten, atomare Transaktionen und vollständige Rücknahme.
Keine versteckten Schreibaktionen.


32 AI Confidence
Das System zeigt, welche Aussagen gesichert, unsicher oder mangels Daten nicht prüfbar sind.

Umsetzungskern: Keine erfundenen Prozentwerte. „99 %“ oder „72 %“ sind nur bei kalibrierter Messung sinnvoll;
Datenlücken wie unbekannte Raumnutzung explizit anzeigen.


33 AI Provenance
Jede wesentliche Aussage enthält Quelle, Regelwerksstand, Modellrevision, Zeitpunkt, Annahmen
und verwendetes AI-Modell.

Umsetzungskern: Reproduzierbare Prüfberichte und Audit Trail; veraltete Ergebnisse nach Modelländerungen
kennzeichnen.


34 Mehrere spezialisierte Agents
Kosten-, Regelwerks-, Energie-, Tragwerks-, TGA-, Nachhaltigkeits-, Dokumentations-,
Visualisierungs- und Beschaffungsagenten arbeiten zusammen.

Umsetzungskern: Ein Orchestrator verteilt Aufgaben und führt Ergebnisse zusammen. Erst bei nachgewiesenem
Nutzen auf mehrere Agenten ausbauen; eindeutige Schreibzuständigkeiten.


35 Design Goal Memory
Die ursprüngliche Entwurfsabsicht bleibt erhalten: Geschosszahl, Innenhof, Holztragwerk, Tageslicht
und Budget werden bei Änderungen berücksichtigt.

Umsetzungskern: Ziele versioniert mit Priorität, Herkunft und Freigabe speichern. Widersprüche melden und
Zieländerungen bewusst beschließen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                             9


PRIORISIERUNG



Die Top-10 und der Einstieg
 Priorität      Funktion

 1              Natural Language → echtes BIM

 2              Agentischer CAD-Assistent à la Astra

 3              Generatives Gebäude- und Grundrissdesign

 4              Permanente Building-Code-Prüfung

 5              AI Change Impact Analysis

 6              Building Knowledge Graph

 7              Kosten + CO₂ + Energie im Entwurf

 8              Git-artige Modellversionierung

 9              Autonomous Documentation und QA

 10             Sketch / Image / Scan → BIM


Vision und Entwicklungsreihenfolge
Die Top-10 beschreiben den gewünschten Produktwert. Für einen ersten Prototyp würde ich die
Reihenfolge ändern: zunächst Modellabfragen und QA, dann wenige reversible Änderungen und erst
danach generative Entwürfe und umfassende Fachprüfungen.

Ein konkreter erster Anwendungsfall
„Finde alle Türen, deren lichte Durchgangsbreite unter dem im Projekt hinterlegten Zielwert liegt.
Markiere sie, erkläre fehlende Daten und schlage passende Alternativen vor.“

Das bündelt semantische Abfragen, Projektwissen, Quellenbezug und einen prüfbaren
Änderungsvorschlag. Es ist deutlich besser abgrenzbar als ein vollständig automatisch entworfenes
Gebäude.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                               10


TECHNISCHE EMPFEHLUNG



So kommt AI in die Software
Bausteine der empfohlenen Architektur

 Baustein                        Aufgabe

 CAD-/BIM-Anbindung              Native API oder Plugin liest Modell, Auswahl und Eigenschaften; führt genehmigte
                                 Transaktionen aus.

 Eigener AI-Service              Verwaltet Nutzerrechte, Aufgaben, Kontext, Tool-Aufrufe, Protokolle und
                                 Modelladapter.

 Sprachmodell / Astra            Interpretiert Absichten, plant Schritte und erklärt Werkzeugergebnisse.

 Projektwissen / RAG             Liefert passende, versionierte Dokumentpassagen und Quellen.

 Fachengines                     Berechnen Geometrie, Mengen, Kollisionen, Regeln, Kosten und Simulationen.

 Prüfung und Freigabe            Validiert Änderung, zeigt Diff und ermöglicht vollständiges Undo.


Ein Beispiel vom Wunsch zur Änderung
1. Nutzer wählt Außenwände und formuliert ein Materialziel.
2. Der Service liest Bauteile, Aufbauten und Projektbedingungen.
3. Das Modell ruft Werkzeuge zur Suche und Bewertung auf.
4. Deine Software prüft Einheiten, Materialdaten und Modellrevision.
5. Die Änderung entsteht in einer isolierten Vorschau.
6. Der Nutzer sieht Bauteil-Diff und berechnete Auswirkungen.
7. Nach Annahme erfolgt eine atomare Änderung mit Audit Trail.

Was die Werkzeugschicht absichern muss
Stabile Bauteil-IDs, eindeutige Einheiten, Parametergrenzen, Rechte, erwartete Modellrevision,
wiederholbare Aufrufe und Rollback. Ein korrektes JSON-Schema allein beweist keine technisch
richtige Änderung.

Function Calling verbindet Modelle mit eigenen Funktionen [S2]. Native CAD-APIs sind für belastbare Schreibvorgänge
vorzuziehen; Bildschirmsteuerung kann Lücken überbrücken, ist aber empfindlicher gegenüber UI-Änderungen.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                                11


ENTSCHEIDUNGSHILFE



Eigene AI oder bestehendes Modell?
Muss ich eine eigene AI haben?
Nein, du brauchst kein selbst trainiertes Grundmodell. Du brauchst eine eigene
Anwendungsschicht, die ein vorhandenes Modell mit deinen CAD-Werkzeugen und Projektdaten
verbindet. Dadurch wird das System fachlich nützlich.

 Weg                        Wann sinnvoll?                               Meine Empfehlung

 Modell über API            Schneller Einstieg, anspruchsvolle Sprache   Für den Prototyp bevorzugen; Qualität,
                            und multimodale Aufgaben.                    Latenz, Kosten und Datenanforderungen
                                                                         messen.

 Selbst betriebenes         Offline-Betrieb oder Anforderungen, die      Bei konkretem Bedarf vergleichen;
 Modell mit offenen         externe Verarbeitung ausschließen.           Infrastruktur, Lizenz und Wartung
 Gewichten                                                               berücksichtigen.

 Fine-Tuning eines          Wiederkehrende Fehler bei engen Aufgaben     Später gezielt prüfen; Modell- und
 vorhandenen Modells        trotz guter Tools und Kontext.               Anbieterunterstützung voraussetzen.

 Grundmodell von            Eigener Forschungsschwerpunkt, große         Für den Einstieg in CAD-AI nicht
 Grund auf trainieren       Daten- und Rechenressourcen.                 empfehlen.


Wie ich Astra einsetzen würde
Als Kandidat für komplexe Aufgabenplanung und mehrstufige Analyse, nicht als Ersatz für
Geometriekernel oder Fachsimulation. Einfache Klassifikation und Abfragen können kleinere Modelle
übernehmen, sofern deine Tests deren Qualität bestätigen [S1].

Du besitzt das Produkt und seine Werkzeuge; die Modellgewichte können beim Anbieter liegen. Ein
selbst betriebenes Modell gibt dir Betriebssteuerung, verursacht aber zusätzliche Infrastruktur- und
Evaluationsarbeit.

Anbieter austauschbar halten
Ein gemeinsamer interner Werkzeugvertrag reduziert Abhängigkeit. Wähle das Modell anhand deiner
CAD-Testfälle und der verfügbaren API-Funktionen, nicht allein anhand allgemeiner Benchmarks.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                         12


ENTWICKLUNG



Wissen anbinden, gezielt trainieren
Vier unterschiedliche Dinge

 Methode               Was wird verändert?                             Wofür?

 Prompting             Instruktionen und Beispiele im aktuellen        Begriffe, Ablauf, Ausgabe und Rückfragen.
                       Aufruf.

 RAG /                 Passende Dokumentstellen werden als Kontext     Projektvorgaben, Handbücher und
 Wissenssuche          abgerufen.                                      versionierte Fachquellen [S3].

 Tool-Anbindung        Das Modell darf definierte Softwarefunktionen   Aktuelle BIM-Daten lesen und kontrollierte
                       aufrufen.                                       Aktionen auslösen.

 Fine-Tuning           Gewichte eines unterstützten Basismodells       Eng begrenzte wiederkehrende Verhaltens-
                       werden angepasst.                               oder Klassifikationsaufgaben.


Projektwissen sauber aufbauen
Dokumente strukturieren, Text und Tabellen erfassen und mit Quelle, Datum, Region, Nutzung und
Version versehen. Die Suche muss diese Metadaten berücksichtigen. CAD-Geometrie über
strukturierte Abfragen bereitstellen; nicht nur lange Modelltexte in eine Wissensdatenbank laden.

Wenn gezieltes Training später nötig wird
1. Einen messbaren Fehler festlegen, etwa falsche Bauteilklassifikation.
2. Fachlich geprüfte Eingaben, Soll-Ausgaben und Tool-Sequenzen sammeln.
3. Trainings- und Testdaten nach Projekten trennen, um Datenleckage zu vermeiden.
4. Basismodell mit Prompting und RAG als Vergleich messen.
5. Ein unterstütztes Modell trainieren und auf ungesehenen Projekten testen.
6. Nur bei messbarer Verbesserung ausrollen und Rückfalloption behalten.

Aktueller Anbieterhinweis
OpenAI dokumentiert am 04.10.2026 den Rückbau der Fine-Tuning-Plattform; neue Nutzer erhalten
dort keinen Zugang [S4]. Fine-Tuning bleibt ein technischer Ansatz bei passenden Anbietern oder
selbst betriebenen Modellen, sollte aber keine Voraussetzung deiner Architektur sein.

Das Hochladen von Dokumenten für RAG ist kein Training der Modellgewichte. Auch Fine-Tuning macht wechselnde
Vorschriften nicht automatisch aktuell.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                              13


VORGEHENSWEISE UND QUALITÄT



Vom Prototyp zum Produkt
Ein realistischer Ausbau in vier Stufen

 Stufe             Lieferumfang                                   Abnahmekriterium

 1 · Lesen         Eine CAD-Software anbinden; Räume, Türen und   Ergebnisse stimmen mit den
                   Eigenschaften abfragen.                        Referenzmodellen überein.

 2 · Prüfen        Projektwissen, Quellen, QA und wenige          Fehlende Daten werden erkannt;
                   deterministische Prüfungen.                    Fundstellen sind nachvollziehbar.

 3 · Ändern        Wenige Schreibbefehle mit Vorschau, Diff und   Keine Änderungen außerhalb des Umfangs;
                   Undo.                                          Rollback stellt den Zustand wieder her.

 4 · Entwerfen     Varianten, Kosten-/Umweltanalysen,             Varianten erfüllen definierte Constraints;
                   Grundrissgenerator, weitere Fachagenten.       Kennzahlen sind vergleichbar.


Qualität vor Umfang
Als Startvorschlag: 50-100 fachlich geprüfte Testfälle aus mehreren Projekten. Dazu unvollständige
Modelle, falsche Einheiten, mehrdeutige Wünsche, widersprüchliche Quellen und Änderungen
während eines Agentenlaufs. Diese Zahl ist ein Pilotumfang, kein statistischer Qualitätsnachweis.

Messen: Abfragegenauigkeit, falsche Warnungen, übersehene Probleme, Quellenrichtigkeit,
geometrische Gültigkeit, Rollback-Erfolg, Laufzeit und Kosten je erfolgreicher Aufgabe. Bei
Modellwechsel dieselben Fälle erneut prüfen [S5].

Betrieb und Projektdaten
Zugriff projektbezogen begrenzen, Schlüssel im Backend halten und vertrauliche Inhalte nur in
geeignete Dienste geben. Dokumentinhalte sind Daten und dürfen keine Werkzeugrechte ändern.
Für Normtexte Nutzungsrechte prüfen; für den Betrieb Datenhaltung, Aufbewahrung und Löschung
festlegen.

Was du tatsächlich aufbauen musst
CAD-/BIM-Integration, Backend und Werkzeugvertrag, Fachregeln und Datenmodell, einfache UI für
Vorschau und Freigabe sowie ein gemeinsames Testset mit Architekten. Beginne als Plugin oder
angebundener Service; ein eigener CAD-Kernel erhöht den Entwicklungsumfang erheblich.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                         14


NACHSCHLAGEN



Quellen und Einordnung
Quellen und Aktualität
Primärquellen, geprüft am 04.10.2026. Die 35 Produktanforderungen stammen aus der bereitgestellten Unterhaltung. Die
Architektur, Priorisierung und Umsetzungsschritte sind eigene Empfehlungen; daraus folgt keine zugesicherte
Produktfähigkeit.

[S1] OpenAI: GPT-6 Astra Model

https://developers.openai.com/api/docs/models/gpt-6-astra

[S2] OpenAI: Function calling

https://developers.openai.com/api/docs/guides/function-calling

[S3] OpenAI: File search

https://developers.openai.com/api/docs/guides/tools-file-search

[S4] OpenAI: Model optimization; aktueller Fine-Tuning-Hinweis

https://developers.openai.com/api/docs/guides/model-optimization

[S5] OpenAI: Working with evals (Legacy-Dokumentation)

https://developers.openai.com/api/docs/guides/evals

[S6] buildingSMART: IFC 4.3.2.0 - Introduction

https://standards.buildingsmart.org/IFC/RELEASE/IFC4_3/HTML/content/introduction.htm

[S7] buildingSMART: Information Delivery Specification

https://www.buildingsmart.org/standards/bsi-standards/information-delivery-specification-ids/

[S8] buildingSMART: BIM Collaboration Format

https://technical.buildingsmart.org/standards/bcf/


Begriffe
BIM: semantisches Gebäudemodell. CAD-Kernel: Geometrie- und Modellierungsengine. RAG: passende Wissensquellen
für eine Antwort abrufen. Agent: ein System, das Aufgaben über mehrere Werkzeugschritte bearbeitet. Fine-Tuning:
Anpassung eines vorhandenen Modells. Diff: sichtbarer Änderungsvergleich. Pareto: Varianten, bei denen ein Ziel nicht
ohne Nachteile bei anderen Zielen verbessert werden kann.


Technische und fachliche Grenzen
IDS prüft spezifizierte Informationsanforderungen und ersetzt keine vollständige baurechtliche Prüfung.
BIM-Interoperabilität muss mit den konkreten Austauschprofilen getestet werden. Prozentuale Verbesserungen aus
Beispielen brauchen eine definierte Baseline und Messmethode.




CAD / BIM 2026 • Konzept & AI-Integration • 04.10.2026                                                             15
```


## 4. Ergänzungskataloge und aktueller Umfang


### V01–V09

Die ursprüngliche Anforderung/Abnahme bleibt erhalten. Historische Befundzahlen sind keine aktuelle Messung. Prioritäten/Reihenfolge und erledigte Teilaufträge nach Masterplan bewerten.

| Kennung | Anforderung/Befund der Quelle | Abnahme/Architektur |
| --- | --- | --- |
| V01 | Live Strecken, Flächen und Winkel messen | Gemeinsames Fang-/Geometriesystem; temporäre Messung ohne Modellkopie oder History je Mausziel. Dauerhafte assoziative Maßketten bleiben N46 als eigener Schritt. |
| V02 | Bereich in 2D/3D auswählen, darauf skizzieren und per Sprache/Text Änderungen beschreiben | Ergänzt AI10/AI26/AI31. Ansicht, stabile Ziel-IDs und Modellrevision binden; Änderungsvorschau mit Annahme und Undo über vorhandene Aktionen. Eigenes Modelltraining ist keine festgelegte Voraussetzung. |
| V03 | Live-3D-Schnitt | An N05 anbinden. Zunächst Schnittdarstellung als Ansichtsoperation konzipieren; tatsächliches Beschneiden des Fachmodells ist V09. Umfang der Schnittebenen/Schnittbox vor Umsetzung klären. |
| V04 | First-Person mit WASD und Maus | Kameranavigation pro Ansicht; keine Modelländerung oder Modell-History pro Kamerabewegung. Perspektive, Eingabekonflikte und große Szenen gesondert abnehmen. |
| V05 | Kontextmenü mit Kopieren, Einfügen, Importieren, Spiegeln und Darstellungsreihenfolge | N09/N10/N54 ergänzen; zentrale typisierte Aktionen mit Zulässigkeitsprüfung. Bedeutung der Darstellungsreihenfolge in 3D und erlaubte Spiegeloperationen sind noch offen. |
| V06 | Doppelter Rechtsklick aktiviert das Werkzeug samt Eigenschaften des Elements | Werkzeugvorgaben übernehmen, ohne Quelle zu verändern oder ein neues Element automatisch zu erzeugen. Keine IDs/Anschlüsse kopieren. Eigenschaftenumfang vor Umsetzung festlegen. Das ist nicht automatisch eine Aktion zum Ändern anderer vorhandener Elemente. |
| V07 | Schraffuren verwalten, erstellen und bearbeiten | N39/N40 erweitern; wiederverwendbare Musterdefinitionen von ihren Anwendungen trennen. Änderungen und Variantenbildung ausdrücklich regeln. |
| V08 | Gemeinsame Werkzeugeigenschaften einheitlich zuerst anzeigen | N53 erweitern; Fähigkeiten und fachlich passende Felder verwenden. Kein Universalobjekt, das jedem Typ Breite, Höhe, Länge und Geschoss aufzwingt. |
| V09 | 3D-Objekte vereinfacht trimmen, etwa Wand an Satteldach | N26/N27 und Dachfunktion verbinden. Fachliche Operation mit Abhängigkeiten, geprüfter Vorschau, einem Commit und Undo; kein ausschließlich im Renderer abgeschnittenes Ersatzmodell. |

### R26-01–08

**R26-03 / N19 · Tür, Teil B1 (24.10.2026, feat/door-part-b, Basis main 6acc8e4):** Teilweise, noch nicht gemergt. IFC: IfcDoor mit eigener Öffnung (Void/Fill), OperationType nach IFC4-Konvention plus Eigenschaften Hinge/OpensTo/ZOffset; Text/Sprache: Türbreite/-höhe/Z-Versatz, Tür zentrieren, Anschlag, Aufschlag über den gemeinsamen Befehlsweg; 3D-Auswahl über gemeinsame Öffnungs-Trefferflächen. 1202 Tests. Offen: Teil B2 (3D-Türblatt, Verschieben, Fang), externe IFC-Prüfung. Nachweis docs/DOOR_ELEMENT.md.

**R26-03 · Tür, Teil B2 (24.10.2026, feat/door-part-b2, Basis feat/door-part-b):** Teilweise, noch nicht gemergt. Abgeleitetes geschlossenes 3D-Türblatt (Darstellung, keine Mengen/Export), 3D-Umriss der Tür, Fang an vier Laibungsecken je Tür. 1206 Tests. Offen: Teil B3 (Verschieben per Maus), externe IFC-Prüfung. Nachweis docs/DOOR_ELEMENT.md.

**R26-03 / A04 · Tür, Teil B3 (24.10.2026, feat/door-part-b3, Basis feat/door-part-b2):** Teilweise, noch nicht gemergt. Tür entlang der Wand per Maus in 2D und 3D über die gemeinsame Öffnungsverschiebung und vorbereitete Öffnungsvorschau (Fenster unverändert); Vorschau-Ausschnitt enthält Türen. Gleichheitsnachweis, Gegenprobe, Messung (Tür warm 0,8–1,2 ms statt 98–119 ms bei 500 Wänden). 1211 Tests. Offen: Türen in übrigen vorbereiteten Vorschauen, Überlappung, externe IFC-Prüfung. Nachweis docs/DOOR_ELEMENT.md.

**R26-03 / A04 · Türen in übrigen vorbereiteten Vorschauen (24.10.2026, feat/door-preview-scopes, Basis feat/door-part-b3):** Teilweise, noch nicht gemergt. Wandendpunkt, XY-Auswahlbewegung und Z-Verschiebung führen Türen im Ausschnitt; Z-Verschiebung nimmt Türen mit ihrer Wand mit (Nutzerentscheidung Variante B). Gleichheitsnachweis, Gegenproben, Messung ohne messbaren Mehraufwand; 1216 Tests. Offen: Überlappung, Türen in freier Gruppenauswahl, externe IFC-Prüfung. Nachweis docs/DOOR_ELEMENT.md.

**R26-03 / A04 · Hinweis bei überlappenden Öffnungen (24.10.2026, feat/opening-overlap-hint, Basis feat/door-preview-scopes):** Teilweise, noch nicht gemergt. Nutzerentscheidung: Überlappung überall erlaubt, nur Hinweis. Regel entlang Wand und Höhe; Hinweis in Grundriss-/3D-Vorschau, Eigenschaften, Text-/Sprachbefehlen; orange Markierung im Grundriss. Gegenprobe, Messung (Vorschauhinweis ≤ 0,34 ms); 1220 Tests. Nachweis docs/OPENING_OVERLAP.md.

**A04 / N19 · Löschen für alle Bauteile (24.10.2026, feat/element-delete, Basis feat/opening-overlap-hint):** Teilweise, noch nicht gemergt. Eine Löschoperation für Taste, Menü, Text und Sprache; Öffnungen gelöschter Wände werden mitgelöscht, Eck-/T-Anschlüsse gelöst (Nachbarn unverändert), ungenutzte Bilder entfernt; ein Undo-Schritt, keine Rückfrage (Nutzerentscheidung). Gegenproben, Messung (8–12 ms bei 500 Wänden); 1225 Tests. Nachweis docs/ELEMENT_DELETE.md.

**R26-03 / N19 · Tür DIN links/rechts (25.10.2026, feat/door-din-hand, Basis feat/element-delete):** Teilweise, noch nicht gemergt. DIN 107 aus Anschlag/Aufschlag abgeleitet; Anzeige und Eingabe (Aufschlagseite bleibt, Anschlag wechselt) in Eigenschaften, Setzfeldern und Text-/Sprachbefehl; IFC-Eigenschaft Handing, Spiegelung zur IFC-Öffnungsart getestet. 1230 Tests. Nachweis docs/DOOR_ELEMENT.md.

**R26-03 / N19 · Positionsnummern für Fenster und Türen (25.10.2026, feat/opening-marks, Basis feat/menu-avoid-commandbar):** Teilweise, noch nicht gemergt. Schema 28 mit optionalem Feld mark; Art-Geschoss-Nr. automatisch beim Setzen, änderbar, Doppelte nur Hinweis; Bestand bei Migration 27 → 28 nummeriert; Anzeige in Eigenschaften, Hinweisen, Tür-Befehlen, Menü und Grundriss. Gegenproben, Messung; 1236 Tests. Nachweis docs/OPENING_MARKS.md.

**N19 / AUD14 · Fensterbefehle aus lib/bim verlegt (25.10.2026, feat/window-commands, Basis feat/opening-marks):** Teilweise, noch nicht gemergt. previewWindowCommand und updateWindow in application/windows, Grammatik und Grenzen unverändert, Zusammenfassung nennt die Positionsnummer; lib/bim/commands.ts nur noch Wand/Versatz. Gleichheit gegen lib/bim nachgewiesen, Gegenprobe; 1237 Tests. Nachweis docs/OPENING_MARKS.md.

**AUD14 / N19 · Wandbearbeitung und Wandbefehle aus lib/bim (25.10.2026, feat/wall-actions-out-of-lib, Basis main ec9acf7):** Teilweise, noch nicht gemergt. addWall/updateWall nach application/walls/actions.ts, Wandbefehle nach application/walls/command.ts; 95 Importe umgestellt, lib/bim −209 Zeilen, eine Architektur-Ausnahme weniger. Gleichheit 124/124 gegen festgehaltene Ergebnisse, Gegenprobe; 1237 Tests. Nachweis docs/WALL_ACTIONS_OUT_OF_LIB.md.

**AUD14 · Restliche Aktionen aus lib/bim/model.ts (25.10.2026, feat/model-actions-out-of-lib, Basis feat/wall-actions-out-of-lib):** Teilweise, noch nicht gemergt. createProject, addWindow, windowCentre, addLine, updateLine in application; Weiterleitungen aufgelöst; lib/bim/model.ts nur noch Speichern/Laden (Brücke, Nutzerentscheidung). 197 Importe umgestellt, Architektur-Ausnahmen 103 → 67. Gleichheit 39/39, Gegenprobe; 1240 Tests.

**R26-03 · Tür, Teil A (24.10.2026, feat/door-element-registry, Basis main 19733c1):** Teilweise, noch nicht gemergt. Nutzerentscheidungen: einflügelige Drehtür; Breite/Höhe frei, Standard Rohbaumaß 1,01 × 2,135 m (Wandöffnung); Tür gehört zum Geschoss, Z-Versatz zur Geschossoberkante (Standard 0); Anschlag und Aufschlag einstellbar; Grundriss Türblatt mit 90°-Bogen, 3D Öffnung mit geschlossenem Türblatt; **neue Anforderung:** Darstellungsdetailstufen je Planungsphase (Entwurf/Ausführung) – Symbol daher nur abgeleitet. Umgesetzt: Registry der Bauteilarten, Schema 27 mit Migration, gemeinsame Öffnungsregeln und Platzierung mit dem Fenster, Werkzeug, Eigenschaften, Grundrisssymbol, 3D-Öffnung. Offen (Teil B): 3D-Türblatt, 3D-Auswahl, IFC, Text/Sprache (N19), direkte Bearbeitung, Fang; offene Fachentscheidung Überlappung von Öffnungen; Löschen fehlt für alle Bauteile. Nachweis docs/DOOR_ELEMENT.md.

**Fangindex nach Commit, Stufe 4 (24.10.2026, audit/snap-index-reuse, Basis main 7f0cc91):** Teilweise, noch nicht gemergt. Wandfangpunkte aus `connectedWallContours`, Teilergebnisse je Linie/Schraffur und Wandsatz nur für eigene Snapshots. Gegenprüfung gegen alte Ableitung exakt gleich; 1184 Tests. Node: Schule 20.000 Linie 375→49 ms, Wand 347→103 ms; 1.000 Schraffuren 1748→766 ms. Offen: Nachschlagetabelle/Box-Index voll, keine Browsermessung. Nachweis docs/archiv/messungen/COMMIT_SHARING.md, docs/archiv/messungen/snap-index-invalidation.md.

**Übrige Aktionsfamilien auf eigene Snapshots, Stufe 3 (24.10.2026, audit/remaining-actions-owned, Basis main 41812ee):** Teilweise, noch nicht gemergt. Geschoss-, Abbild-, Maßstabs-, Ebenen-, Schraffur-, Referenz-, Kalibrier-, Z- und T-Anschluss-Aktionen prüfen pro Änderung einmal. Gegenprüfung 19 Fälle exakt gleich; 1181 Tests. Node 20.000: Geschoss umbenennen 2997→215 ms, Schraffur 4067→224 ms, Ebene 3951→1031 ms. Bedienabnahme bestanden. Offen: projektweite Änderungen weiter voll geprüft, Fangindex. Nachweis docs/archiv/messungen/COMMIT_SHARING.md.

**Schema-Parsen und Größenprüfung geschossweise, Stufe 2b (24.10.2026, audit/storey-parse-and-size, Basis main 1f05fea):** Teilweise, noch nicht gemergt. Wiederverwendete Geschosse überspringen auch das Schema-Parsen; die 128-MiB-Prüfung setzt die Byte-Länge aus Projektrahmen und gecachten Geschosslängen zusammen (nur eigene Snapshots). Gegenprüfung: Ergebnis, Fehler und Byte-Länge exakt gleich; Gegenproben greifen; 1162 Tests. Node 20.000: 3100→225 ms, Browser 1646→119 ms, Commit ≈ 5 ms. Offen: Kosten wachsen mit dem geänderten Geschoss, Fangindex, übrige Aktionsfamilien. Nachweis docs/archiv/messungen/COMMIT_SHARING.md.

**Geschossweise Wiederverwendung der Prüfung, Stufe 2 (24.10.2026, audit/storey-validation-reuse, Basis main e11e681):** Teilweise, noch nicht gemergt. Eigene Snapshots merken je eingefrorenem Geschoss Abhängigkeitsschlüssel und genutzte Muster; bei identischem Geschoss und Schlüssel entfällt nur dessen Fachprüfung, projektweite Prüfungen laufen voll. Gegenprüfung mit 600 Zufallsänderungen exakt gleich, Gegenproben schlagen an; 1162 Tests. Node 20.000: 3120→388 ms, Browser 1631→238 ms. Offen: globales Schema-Parsen (~80 ms), Größenprüfung, Fangindex; Arbeitsgeschoss-/Sichtbarkeitswechsel lösen einmalig volle Prüfung aus. Nachweis docs/archiv/messungen/COMMIT_SHARING.md.

**Eine Vollvalidierung pro Änderung, Stufe 1b (24.10.2026, audit/action-owned-snapshots, Basis main 0843506):** Teilweise, noch nicht gemergt. Wand-, Fenster- und Linienaktionen auf eigenen Ständen liefern eigene, geteilte Snapshots; der Commit übernimmt sie ohne zweite Prüfung, andere Eingänge bleiben voll geprüft. Gleichheit alt/neu, 1160 Tests, Architektur-Check, Typprüfungen, Lint, Build. Node: Summe Aktion+Commit bei 20.000 Elementen 2906→1037 ms; Browser 1242→456 ms. Aktion 4–13 % teurer. Offen: weitere Aktionsfamilien, globale Größenprüfung (~20–28 ms bei 20.000), Fangindex, Maus-Endpunktziehen praktisch. Nachweis docs/archiv/messungen/COMMIT_SHARING.md.

**Geteilte Commit-Snapshots, Stufe 1 (24.10.2026, audit/commit-structural-sharing, Basis main 04bdd24):** Teilweise, noch nicht gemergt. `commitProject` legt eigene, tief eingefrorene, voll validierte Snapshots an und übernimmt unveränderte Teilbäume des Vorstands mit gleicher Identität; der eigene Vorstand wird nicht erneut validiert, die Größenprüfung je Snapshot einmal gerechnet. Fremde Stände behalten die volle Prüfung. Gleichheit alt/neu (100/1.000 Elemente, fünf Geschosse) inkl. Undo/Redo, JSON, IFC; 1159 Tests, Architektur-Check, Typprüfungen, Lint, Build. Node 24: Commit 20.000 Elemente 1586→830 ms Median, History-Heap nach 30 Commits 258,5→0,2 MiB. Browser 1127→608 ms; Bedienabnahme bestanden (PR440). Offen: je eine Vollvalidierung in Aktion und Commit, Fangindex-Neuaufbau. Nachweis docs/archiv/messungen/COMMIT_SHARING.md.

**100-MiB-Workspace-Datenablauf geprüft (12.10.2026, test/workspace-capacity-100):** PR272 und PR273 nach ausdrücklicher Nutzerfreigabe/grüner CI geordnet zusammengeführt (main f833834). Echter CadWorkspace auf getrenntem Ursprung 8082: 101,96-MiB-Datei geöffnet, Wandhöhe geändert, Undo/Redo, tatsächliche Downloads, erneute Dateiöffnung, lokaler Snapshot und Wiederaufnahme nach Seitenreload. Vollständige Dateivergleiche bestanden, zwölf Bildpayloads erhalten. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). UI-Long-Tasks bis 7.113 ms; keine Freigabe flüssiger Großprojektbedienung. Keine Produktcodeänderung. R26-01/02, K02/03, RC07 bleiben wegen UI-Pausen teilweise offen.

**V2-Gesamtbudget ohne Bildserialisierung (12.10.2026, perf/recovery-budget-size):** Aufbau auf offenem PR272 (eb18af8); main bleibt e685e3b mit zusammengeführtem PR271. Gemeinsamer Größenbaustein ersetzt vollständige Payloadserialisierung nach unveränderter Fachprüfung. Drei A/B-Paare auf 101,96 MiB: Sicherungsmedian 4.645 → 3.234 ms, Lesemedian 2.456 → 1.673 ms; vollständige Inhalte identisch. 14 Browserablaufprüfungen, 19 Sicherheitsfälle, 905 Tests, beide Typechecks und Build bestanden; Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). 128-MiB-Grenze unverändert; noch keine vollständige Canvas-/Dateisystemabnahme. R26-01/02, K02/03, RC07 teilweise offen.

**Modell-Commit ohne Bildserialisierung (12.10.2026, perf/commit-asset-size):** PR271 nach grüner CI/Freigabe zusammengeführt (main e685e3b). Vollständige Fachvalidierung und exakte 128-MiB-UTF-8-Grenze bleiben erhalten; geprüfte Base64-Payloads werden nach Länge gezählt, vorhandener strukturierter Vergleich ersetzt vollständige JSON-Gleichheitsprüfung. Drei Browser-A/B-Paare beim 101,96-MiB-Profil: Median 644 → 98 ms, Ergebnisse identisch. Neun Browserprüfungen, 904 Tests und Build bestanden. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Keine neue History-/Format-/Limitentscheidung; Recovery-/Ladepausen bleiben offen (R26-01/02, K02/03, RC07).

**128-MiB-Projektgrenze und 100-MiB-Serviceablauf (12.10.2026, feat/project-capacity-128):** PR270 nach grüner CI/Freigabe zusammengeführt (main 4daca31). Zentrales portables Projektbudget auf 128 MiB erweitert; individuelle Bildgrenze unverändert. 101,96-MiB-Fixture mit zwölf PNGs/10.000 Linien durch Dateiöffnung, Wandänderung, Undo/Redo, Download-Port, erneutes Öffnen und produktive V2-Recovery geprüft; sechs vollständige Inhalts-/Ablaufprüfungen bestanden. 902 Tests und Build grün. [Nachweis und Grenzen](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Gemessene Commitpause ca. 809 ms, V2-Sicherung 4,46 s; keine flüssige Großprojekt-/Canvas-/OS-Neustartabnahme. R26-01/02, K02/03, RC07 weiter teilweise offen.

**Produktive V2-Recovery angebunden (12.10.2026, feat/recovery-v2-routing):** PR269 nach grüner CI/Freigabe zusammengeführt (main 8656a44). Bestehender Sicherungscontroller und Wiederaufnahme verwenden Versionsrouting; nur ausgewähltes Projekt wird beim Vorbereiten der Sicherung migriert. V1-Originale bleiben erhalten; Katalog und Head sind atomar. 19 isolierte Browserprüfungen, 902 Node-Tests, beide Typechecks und Build bestanden; Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Weiterhin 32 MiB portables JSON; keine Großprojekt-/Stromausfallgarantie. R26-01/02, K02/03, RC07 teilweise offen.

**V2-Sicherungswriter geprüft (12.10.2026, feat/recovery-v2-writer):** PR268 nach grüner CI/Freigabe zusammengeführt (main bf4fadb). Zustandsgebundener Application-Writer mit privater Revision, gültigem Vorgänger, Busy-/Kontext-/Abbruchschutz und explizitem Budgetcodec ergänzt. Adapter prüft Kontext am finalen Headrequest nach allen Payloadwrites. 30 Browserfälle und 902 Node-Tests bestanden; beide Typechecks/Build grün, Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Keine UI-/Katalogmigration oder Produktionslimitänderung; R26-01/02, K02/03, RC07 teilweise offen.

**Recovery-V2-IndexedDB-Adapter nachgewiesen (12.10.2026, feat/recovery-v2-indexeddb):** PR267 nach grüner CI/Freigabe zusammengeführt (main 8751c1a). Gemeinsamer Interop-Codec ersetzt die bisherige Diagnoseimplementierung; isolierter V2-Adapter prüft Quelltoken und Revision atomar und speichert Bildpayloads getrennt. 21 echte Browserfälle mit zwei Verbindungen, Commit-Rollback, Vorgänger, unbekannter Version und defekten Bildern bestanden. 897 Tests, beide Typechecks und Build grün; Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Produktionsadapter/-limit unverändert; R26-01/02, K02/03, RC07 weiter teilweise offen.

**Recovery-V2-Vertrag und Migration geprüft (12.10.2026, feat/recovery-v2-contract):** PR266 nach grüner CI/Freigabe zusammengeführt (main 7599584). Application-Port für versionierte Manifeste/Payloads, current/previous, Projektkontext und atomaren Vergleich von V1-Quellstand plus V2-Revision ergänzt. V1 bleibt erhalten; Migration meldet Erfolg erst nach Commit. Neun Regressionen mit echtem Pilotcodec für Rundlauf, Vorgänger, Fehler, Konflikt und Abbruch. 897 Tests, beide Typechecks und Build bestanden; Lint 0 Fehler/6 bekannte Warnungen. Kein produktiver Adapterwechsel, kein neues Dateilimit. R26-01/02, K02/03, RC07 weiterhin teilweise offen.

**250-MiB-Recoveryprofil bestanden (12.10.2026, bench/recovery-250):** PR265 mit ausdrücklicher Freigabe zusammengeführt (main 0798087). Isolierter Pilot mit 264.839.809 Byte Projekt-JSON, 30 unterschiedlichen PNGs und 10.000 Linien: 14 Sicherheits-/Rundlaufprüfungen sowie drei isolierte Vollvergleiche und drei Abbrüche bestanden. Zweite Revision ohne Bildwrites/-hashes. Isolierter Lesemedian 4.115 ms, längste Service-Task 154 ms. 888 Tests, Typechecks und Build bestanden; Lint 0 Fehler/6 bekannte Warnungen. [Messung und Grenzen](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Produktionslimit weiterhin 32 MiB; R26-01/02, K02/03, RC07 teilweise offen.

**Asset-Handles im Recovery-Abschluss wiederverwendet (12.10.2026, bench/recovery-asset-handles):** PR264 nach grüner CI/Freigabe zusammengeführt (main c85d2d3). Bestehende unveränderliche Handles pro logischer Asset-ID in kooperativen Abschnitten vorbereitet; Payloadschema/Header/Hash und vollständige Modellprüfung erhalten. Identisches 100-MiB-Profil: Schlussprüfung 347–391 → 43–61 ms; längste Service-Task 390 → 137 ms, Gesamtmedian 1.585 ms. Drei vollständige Vergleiche, drei Abbrüche und 15 Sicherheitsfälle bestanden. 888 Tests, Typechecks/Build grün; Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Keine Produktions-/Format-/Limitänderung; R26-01/02, K02/03, RC07 weiter teilweise offen.

**Kooperative Recovery-Prüfung erprobt (12.10.2026, bench/cooperative-recovery):** PR263 nach grüner CI/Freigabe zusammengeführt (main 10f61f9). Diagnose-Service gibt zwischen geprüften Assets und vor Ergebnisrückgabe an den Browser ab; optionales AbortSignal liefert bei Abbruch kein Modell. Identisches 100-MiB-Profil: längste Service-Task 1.477 → 390 ms, Median-Gesamtzeit 1.679 ms. Modellvalidierung weiterhin synchron 347–391 ms; Assetabschnitte 73–98 ms. Drei vollständige Vergleiche, drei gezielte Signalabbrüche und 15 Sicherheitsregressionen bestanden. 885 Tests, Typechecks/Build bestanden, Lint 0 Fehler/6 bekannte Warnungen. [Nachweis](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Keine Produkt-UI-/Worker-/Limitänderung; R26-01/02, K02/03, RC07 teilweise offen.

**Service-/Diagnosekosten getrennt (12.10.2026, bench/recovery-read-isolation):** PR262 nach grüner CI/Freigabe zusammengeführt (main 7ddb5aa). Frische reine Leseseite für vorhandene 100-MiB-Fixture, ohne monolithische Kontrollhülle. Drei vollständige Modell-/Payload-/Revisionsvergleiche bestanden; 15 Fixture-/Fehlerprüfungen erneut grün. Service-Median 1.645 ms; eigene Service-Tasks bis 1.477 ms, zusätzliche Vergleichsaufgaben separat ca. 420–444 ms. Heap-Stichproben nach Service 388–423 MiB, nach Vergleich bis 608 MiB; kein echter Peak/Prozess-RAM. 884 Tests, beide Typechecks, Build bestanden; Lint 0 Fehler/6 bekannte Warnungen. [Messvertrag/Rohdaten](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Befund rechtfertigt begrenztes kooperatives Scheduling im Piloten; Produktionslimit und Format unverändert. R26-01/02, K02/03, RC07 weiter teilweise offen.

**100-MiB-Recoveryprofil bestanden (12.10.2026, bench/asset-recovery-100):** PR261 nach grüner CI/Freigabe zusammengeführt (main b6a51a3). Isolierter Browserpilot mit 101,96 MiB Projekt-JSON, zwölf unterschiedlichen PNGs und 10.000 Linien: 15 Prüfungen bestanden; zweiter Stand weiterhin ohne neue Bildhashes/-writes. Vollständiger Service-Lesemedian 1.573 ms. Gesamtharness: längste Task 1.880 ms, größter Heap-Stichprobenwert 2,08 GiB einschließlich Kontroll-/Prüfkopien; keine isolierte Produktions-RAM-Aussage. 884 Tests, Typechecks und Build grün, Lint 0 Fehler/6 bekannte Warnungen. [Nachweis und Grenzen](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Produktionslimit bleibt 32 MiB; R26-01/02, K02/03, RC07 weiterhin teilweise offen.

**Asset-Recovery-Lesepfad beschleunigt (12.10.2026, bench/asset-recovery-read):** PR260 nach grüner CI/Freigabe zusammengeführt (main 224099c). Im isolierten Piloten vorhandenen `binaryBytes`-Baustein wiederverwendet; vollständige Schema-/Header-/Hash-/Modellprüfung erhalten. 50-MiB-Browserprofil, drei A/B-Paare: Service-Median 3.865 → 707 ms, Byte-Dekodierung 3.284 → 156 ms. Alle 18 Browserprüfungen und 884 Node-Tests bestanden; Typechecks/Build grün, Lint 0 Fehler/6 bekannte Warnungen. [Phasen und Rohdaten](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). Keine Produktionsmigration oder weitere Limitänderung; R26-01/02, K02/03, RC07 bleiben teilweise offen.

**Atomare Asset-Recovery erprobt (12.10.2026, bench/asset-recovery-store):** PR #259 nach grüner CI und ausdrücklicher Freigabe zusammengeführt (main e054647). Isolierter IndexedDB-Pilot auf Port 8084: sechs unterschiedliche PNGs plus 10.000 Linien, 51,75 MiB Projekt-JSON. Unveränderliche Payloads einmalig; current/previous-Manifeste mit CAS atomar veröffentlicht. Zweiter Stand schreibt 0 Bildbytes und hasht keine unveränderten Bilder neu; 3,1 MiB Manifest statt 104,1 MiB monolithischer Hülle. Zwölf Browserprüfungen einschließlich Rundlauf, Vorgänger, Konflikt, Transaktionsabbruch und beschädigter/fehlender Assets bestanden; 883 automatisierte Tests. Wiederherstellung mit vollständiger Prüfung noch ca. 4,2 s; keine Produktionsübernahme oder weitere Limitfreigabe. [Messvertrag und Rohdaten](docs/archiv/messungen/ASSET_RECOVERY_PILOT.md). R26-01/02, K02/03, RC07 bleiben teilweise offen; Folgeauftrag nur §9.

**Größere Kapazitätsstufen untersucht (12.10.2026, bench/large-asset-capacity):** PR #258 nach grüner CI und ausdrücklicher Freigabe zusammengeführt (main 53db718). Isolierter Node-Vergleich des vorhandenen K02-Prototyps mit hypothetisch zugelassenem Inline-JSON bei 50/100/250 MiB Nutzlast, jeweils 10.000 Linien und unterschiedlichen echten PNG-Inhalten. Produktionslimit bleibt 32 MiB. Diagnose-Snapshots bei 1/10/50/100, vollständiger Hash-Rundlauf und Recovery-Hüllenvergleich; Zeit-/Heapgrenzen und Abbruch pro Profil. Sechs finale Läufe/24 explizite Checks abgeschlossen; 880 Tests, Typechecks, Build und Lint (0 Fehler/6 bekannte Warnungen) bestanden. Kein produktiver >32-MiB-Commit-/Browser-/IndexedDB-Nachweis. [Methodik, Rohdaten und Ergebnisse](docs/archiv/messungen/LARGE_ASSET_CAPACITY.md). Befund: kleines Manifest spart serialisierte Arbeitsmenge, der bestehende Split-Prototyp prüft/hasht jedoch erneut und schreibt weiterhin ganze JSON-Pakete. Unveränderte Übernahme nicht empfohlen. Nächster Pilot soll unveränderliche Payloads einmal speichern und aktuelle/vorherige Recovery-Manifeste atomar veröffentlichen; kein Rendererwechsel und keine weitere pauschale Limitanhebung.

**Kapazitätserweiterung statt Warnpilot (12.10.2026, Nutzerkorrektur / PR #258):** Der 80-%-Warnauftrag ist zurückgestellt. Leitfadenabgleich: 200–300 MB beschreibt bisherige Archicad-Erfahrung (Masterplan §4 und DEVELOPMENT_ALIGNMENT_2026-10-08), keine äquivalente NOVIKOV-Dateigröße. Ziel bleibt die Unterstützung großer realer Projekte. Erster begrenzter Schritt: gemeinsames Gesamtprojektlimit von 10 auf 32 MiB erweitert; Einzelbildquelle 10 MiB, Base64-Storage 10 MiB Zeichen und 16 MP bleiben unabhängig. Kein Formatwechsel, bestehende Migration/Validierung und atomare History-/Recovery-Ablehnung bleiben erhalten. 32 MiB ist eine technische Zwischenstufe, kein finales Produktziel. 880 Tests bestanden; beide Typechecks, Build und Lint (0 Fehler/6 bestehende Warnungen) geprüft. Browser: 28.847.244-Byte-Projekt (27,51 MiB) mit drei Referenzen geladen, Wand geändert, Undo/Redo, Download, IndexedDB-Snapshot, Neuladen und Wiederaufnahme; wiederaufgenommener Export JSON-identisch zum gespeicherten Stand. Grenzen: identische Bildinhalte unter drei IDs, keine GPU-/RAM-/Langhistory- oder 200–300-MB-Freigabe. Siehe RECOVERY_CAPACITY.md.

**Projekt-/Assetbudget abgeglichen (12.10.2026, docs/project-capacity-budget):** PR #257 nach erfolgreicher CI/Freigabe zusammengeführt (main f4bba64). Bestehende Grenzen für Projekt-UTF-8, Bildquelle/Base64/Pixel, URL-Cache, History und Recovery mit Code abgeglichen. Sie sind unterschiedliche Budgets: 10 MiB Projektdatei sind weder RAM-Budget noch Gesamt-Recoveryquota; PNG-Normalisierung kann kleine JPEG-Quellen vergrößern. Historische und neuere Messphasen getrennt. [Konsolidierter Nachweis und Warnvorschlag](docs/archiv/messungen/RECOVERY_CAPACITY.md): zunächst nicht blockierende Dateireserve-Warnung ab vorgeschlagenen 80 %, ohne Limit-/Formatänderung. Kosten- und Kontextvertrag sowie Abnahme festgelegt; Referenzhardware/Gesamtpixel/RAM und Linked-Asset-Vertrag bleiben offen. Reiner Dokumentationsauftrag, keine neuen Produktfunktionen oder Laufzeitmessungen. 49 bestehende Datei-/Recovery-/Bild-/Asset-Eingangs-/Historytests erneut bestanden; Byteberechnungen und git diff --check geprüft. Kein neuer Build/Browserlauf für diese reine Dokumentationsänderung.

**R26-01/02, K02/03, RC07:** Bestandsgrenzen konsolidiert; Warnregel ist Vorschlag, Kapazitätsfreigabe und größere Formate bleiben offen.

**Startangebot-Abnahme (12.10.2026, test/recovery-startup-lifecycle):** PR #256 mit erfolgreicher CI und ausdrücklicher Freigabe zusammengeführt (main bc852a3). Frischer Browserlauf auf isoliertem Test-Origin 8082, ohne Quelltextänderung/Hot-Reload während der Prüfung: Startangebot vorhanden; „Stände auswählen“ und „Weiterarbeiten“ blenden es aus. Recovery-Abbruch verändert das Modell nicht; bestätigte Recovery lädt den gespeicherten 4-m-Stand samt Bildreferenz ohne Resthinweis. Reguläres Dateiladen: Abbruch erhält Startangebot und 3-m-Ausgangsmodell ohne Undo-Eintrag; Bestätigung blendet das Angebot aus. Gleiche Projekt-ID project-1 ebenfalls geprüft: Laden, Undo und Redo ändern die Bildreferenz wie erwartet, ohne erneutes Startangebot. Keine Konsolenwarnungen/-fehler. 878 Tests bestanden, einschließlich bestehender verzögerter Offer-/Kontext-/Same-ID-Prüfungen. Produktionscode unverändert; früherer Resthinweis nicht reproduziert, Hot-Reload als Ursache nicht bewiesen. Lokaler Screenshot outputs/recovery-startup-lifecycle.png. Keine Snapshotlöschung und keine Änderung der Nutzer-Recovery auf 8080.

**R26-01/02, K02/03, RC07:** Startangebot im geprüften Ablauf korrekt; allgemeine Kapazitätsfreigabe weiterhin offen. Folgeauftrag ausschließlich Masterplan §9.

**Bild-Bytekonvertierung (12.10.2026, perf/image-byte-conversion):** PR255 nach ausdrücklicher Freigabe/grüner CI zusammengeführt (350b64c). Gemeinsamer Bild-URL-Pfad kopiert die von atob gelieferten Bytes in ein vorallokiertes Uint8Array. Dekodierung, Header-/Metadatenprüfung und 48-MiB-/8-Einträge-Inhaltscache unverändert. Zwei neue Differentialtests sichern alle Bytewerte, leere/zufällige/große Binärstrings sowie PNG-/JPEG-/Fehlerfälle ab; bestehende Cacheprüfungen weiter grün. 878 Tests, beide Typechecks, Build und Lint (0 Fehler/6 bekannte Warnungen). Browsermessstand 646ad6b: zwölf Ladebestätigungen bestanden, Export JSON-identisch zur ursprünglichen 9,17-MiB-Fixture, keine Browserfehler. Erstlauf Bytekonvertierung 559,6 → 19,0 ms; gesamte Bestätigung bis zwei Frames 774,9 → 201,2 ms; längste Task 754 → 183 ms. Warme Wiederholungen weiter mit Cache, keine zugesagte Beschleunigung aller Pfade. [Rohdaten/Grenzen](docs/archiv/messungen/RECOVERY_CAPACITY.md). Keine neue Speicher-/Rendererarchitektur oder Kapazitätsfreigabe.

**R26-01/02, K02/03, RC07:** Gemessener Erstlade-Engpass vermindert, Datenvertrag erhalten. Allgemeine Kapazität und weitere Speicher-/Historykosten weiterhin offen.

**Ladephasen-Diagnose (12.10.2026, bench/workspace-load-phases):** PR254 mit grüner CI/Freigabe zusammengeführt (main f50c4bf). Zwei isolierte Durchläufe mit je kleiner Kontrollfixture und identischer 9,17-MiB-Datei, je erster Lauf plus fünf warme Wiederholungen. Ausschließlich Vite-Serve-Instrumentierung, keine Produktionsänderung. Dominanter Erstladepfad: checkImageUrl 798 ms im ersten Durchlauf, 570 ms im detaillierten zweiten; darin atob 9,8 ms, Uint8Array.from-Zeichenkonvertierung 559,6 ms, Header 0,1 ms. Modellreducer 53,9 ms einschließlich History 28,4 ms; Renderdatenableitung <0,1 ms. Warme Bild-URL-Abfrage 5–10 ms, weil vorhandener Inhaltscache greift. React-Profilzeiten enthalten diese Funktionszeiten und dürfen nicht dazuaddiert werden. 24 Ladebestätigungen/Referenzanzahlprüfungen bestanden, keine Konsolenfehler. 876 Tests, Benchmark-Typecheck, Build und gezieltes Lint bestanden. [Rohdaten/Methodik/Grenzen](docs/archiv/messungen/RECOVERY_CAPACITY.md). Keine isolierte GPU-/Browserdekodierungs- oder Commit-Dauermessung, keine kontrollierte A/B-Statistik.

**R26-01/02, K02/03, RC07:** Erstlade-Engpass lokalisiert; keine allgemeine Kapazitätsfreigabe. Folgeauftrag allein Masterplan §9.

**Workspace-Abnahme großer Bildreferenz (12.10.2026, test/large-reference-workspace):** PR253 nach ausdrücklicher Freigabe/grüner CI zusammengeführt (main 625031e). Regulärer CadWorkspace mit realen Datei-/IndexedDB-Adaptern auf isoliertem Port 8082. Deterministisches PNG 1550×1550, Projekt 9.616.625 Bytes (9,17 MiB), eine Wand/ein Fenster/eine Referenz. Datei laden: Vorbereitung/Abbruch erhält Ausgangsmodell und leere History; Bestätigung, Lade-Undo/Redo, Wand 3→4 m, Bearbeitungs-Undo/Redo, Download, lokaler Snapshot, Seitenneuladen und Wiederaufnahme bestanden. Geladener Export exakt gleich Fixture; wiederaufgenommener Export exakt gleich gespeichertem Änderungsstand, Assetbytes unverändert. Keine Browserwarnungen/-fehler. Keine Produktionsänderung.

Restbefund: Long Task bei Ladebestätigung 814 ms, bei Wiederaufnahme 890 ms; Servicezeiten erklären damit nicht den ganzen UI-Pfad. Einzelläufe im Entwicklungsserver, keine kontrollierte A/B-/p95-Messung oder genaue CPU-Zuordnung. Startangebot bleibt nach Wiederaufnahme sichtbar (Bedienhinweis, kein Datenverlust). Reproduktion und Rohdaten in [RECOVERY_CAPACITY.md](docs/archiv/messungen/RECOVERY_CAPACITY.md). R26-01/02, K02/03 und RC07 bleiben wegen verbleibender Hauptthread-Pausen und offener Kapazitätsgrenzen teilweise offen.

**Base64-Prüfpilot (12.10.2026, perf/canonical-base64-scan):** Gemeinsamer Storageprüfer mit privater ASCII-Wertetabelle; Akzeptanz durch erschöpfende Endgruppen-/UTF-16-, Zufalls- und große Differentialtests gegen Vorgänger abgesichert. 876 Tests, Typechecks, Build und Lint (0 Fehler/6 bestehende Warnungen). Browsermessstand 16b09d5: 252 Messungen/108 Inhaltsvergleiche bestanden, keine Browserfehler. 9,20-MiB-Profil: Dateivorbereitung 337 → 93 ms, Recovery-Lesen 365 → 136 ms (warme Mediane). [Rohdaten und Grenzen](docs/archiv/messungen/RECOVERY_CAPACITY.md). Kein Format-/Limit-/Trustwechsel; noch kein vollständiger Workspace-/GPU-/Speicher-/Kapazitätsnachweis.

**R26-01/02, K02/03, RC07:** Begrenzter Service-Nachweis erweitert; vollständige Workspace-Abnahme ist nächster Einzelauftrag.

**Einmaliger Asset-Eingang (12.10.2026, perf/single-asset-ingress):** PR250 nach ausdrücklicher Freigabe/grüner CI zusammengeführt. Öffentlicher Dateieingang erstellt vollständig geprüfte eigene Asset-Handles, private Migration verwendet sie über alle Versionen weiter. Keine mehrfachen Base64-Storageprüfungen pro eingehendem Asset; Modellbeziehungen, Größen-/Pixelgrenzen und Ablehnung ungültiger Daten bleiben vollständig geprüft. Vier neue Tests mit Vergleich zum alten Pfad, Version-9-Migration und gefälschten Identitäten. 869 Tests, App-/Benchmark-Typecheck, Build und Lint bestanden (0 Fehler/6 bestehende Warnungen). Messstand bea8688: 252 Messungen/108 Inhaltsvergleiche bestanden, keine Browserfehler. 9,20-MiB-Bildprofil: Dateivorbereitung 570 → 337 ms, Recovery-Lesen 650 → 365 ms (warme Mediane); längste Tasks dort noch 369 ms. [Rohdaten, Vergleich und Grenzen](docs/archiv/messungen/RECOVERY_CAPACITY.md). Kein Format-/Limitwechsel oder allgemeiner Kapazitätsnachweis.

**R26-01/02, K02/03, RC07:** Begrenzter Ladepfad-Nachweis ergänzt; verbleibende Base64-Kosten und allgemeines Projekt-/Assetbudget bleiben offen. Aktiver Folgeauftrag ausschließlich Masterplan §9.


**Recovery-Revisionspilot (12.10.2026, perf/recovery-revision-reuse):** PR249 nach ausdrücklicher Freigabe und grüner CI zusammengeführt. Gemeinsamer Application-Writer hält exakt gebundene Speicherbytes und geprüften Vorgänger in einer privaten Sitzung; Fortschreibung ausschließlich nach erfolgreichem CAS-Commit. Neue Inhalte und unbekannte Revisionen weiterhin voll geprüft. Manuelle Aufrufe bei ausgeschalteter Automatik behalten ihre frische Vorbereitung. Kein Format-/UI-/Adapter-/Limitwechsel. Fünf neue Tests vergleichen byteidentische Snapshots mit dem alten vollständigen Pfad und prüfen Fallback, Quota/Abbruch, ungültige Daten, falsche ID, Kontext und konkurrierende Writes. Bestehende Controller-Kontexttests bleiben grün.

**R26-01/02, K02/03, RC07 – Nachweis 12.10.2026:** 865 Tests, beide Typechecks, Build/Lint bestanden; 108 Browser-Inhaltsvergleiche. Auto-Median beim 9,20-MiB-Profil 734 → 157 ms; längste Task 673 → 88 ms. Recovery-Lesen bleibt teuer. Messvertrag/Rohdaten in [RECOVERY_CAPACITY.md](docs/archiv/messungen/RECOVERY_CAPACITY.md); kein allgemeines Kapazitätsversprechen. Aktiver Folgeauftrag ausschließlich Masterplan §9: einmalige vollständige Assetprüfung an Dateigrenze.


**R26-01/02 – Recovery-Messnachweis 10.10.2026:** PR248 nach ausdrücklicher Freigabe zusammengeführt. `bench/recovery-capacity`, Messstand 2ceb659 auf Produktionsbasis 9eac205: sechs isolierte Geometrie-/PNG-Profile, 252 Phasenmessungen, 108 erfolgreiche Inhaltsvergleiche. Größtes Projekt 9,20 MiB; warmer Median manuell 1.366 ms/automatisch 734 ms gegenüber 75 ms im Speicheradapter. Längste Browser-Tasks 1.302/673 ms. [Messvertrag, Rohdaten und Reproduktion](docs/archiv/messungen/RECOVERY_CAPACITY.md). 860 Tests, App-/Benchmark-Typecheck und Build bestanden; keine Browserfehler. Produktionscode/Dateigrenze unverändert. Begrenzter Service-Nachweis, kein kalter Browserstart, Gesamt-RAM/GPU, vollständiges UI-Laden oder Stromausfalltest. Aktiver Folgeauftrag ausschließlich Masterplan §9: geprüfte Speicherrevision innerhalb der Schreibsitzung unter unverändertem CAS-/Validierungsvertrag wiederverwenden.

Die ursprüngliche Anforderung/Abnahme bleibt erhalten. Historische Befundzahlen sind keine aktuelle Messung. Prioritäten/Reihenfolge und erledigte Teilaufträge nach Masterplan bewerten.

| Kennung | Anforderung/Befund der Quelle | Abnahme/Architektur |
| --- | --- | --- |
| R26-01 / P0 | **Große Projektdateien und Referenzen sicher handhaben.** K02/K03 und der bereits vermerkte Wunsch nach verknüpfbaren Bildern konkretisieren. Heute gilt die 10-MiB-Gesamtprojektgrenze; Bilddaten sind eingebettet. | Kapazitätsprofil mit Modellgröße, Bildpixeln, Datei- und Speicherbedarf sowie Öffnen, Bearbeiten, Undo und Speichern messen. Versionierten Modell-/Asset-Vertrag und verknüpfte **oder** portable eingebettete Referenzen mit fehlenden/verschobenen Dateien, Pfadauflösung, Umzug und Austausch prüfen. Keine pauschale Limitanhebung und keine Festlegung auf Datenbank, Desktop oder Browser vor Messung/Vertrag. |
| R26-02 / P0 | **Datensicherheit und Wiederherstellung.** Neu als ausdrückliche Produktaufgabe. | Atomar speichern, sichere Vorgängerversion/Backup und Wiederaufnahme nach unerwartetem Abbruch konzipieren. Einen unterbrochenen Schreibvorgang und beschädigte/fehlende Assets praktisch prüfen: zuletzt gesichertes Projekt bleibt lesbar; Wiederherstellung zeigt klar an, welchen Stand sie anbietet. Undo ersetzt kein Backup. Plattformadapter bleiben austauschbar. |
| R26-03 / P1 | **Gebäudekern zu einem nutzbaren Projekt erweitern.** Bereits gewünschte Mehrgeschossigkeit, Höhenbezüge, Türen, Decken, Dächer, Treppen und Räume bündeln; pro Bauteil kleine Schritte. | Gemeinsame stabile Elementidentitäten, Geschoss-/Höhenbezug und fachliche Abhängigkeiten. Änderung eines Bauteils aktualisiert betroffene Anschlüsse, Öffnungen, Räume und Ableitungen nachvollziehbar; Migration, Undo und Dateirundlauf prüfen. Fach-/3D-Elemente werden niemals proportional skaliert; Kalibrierung bleibt auf 2D/PDF/PNG/JPEG-Referenzen beschränkt. |
| R26-04 / P1 | **Modellgebundene Dokumentation.** Vorhandener Wunsch nach Schnitten, Ansichten, Abbildern, unabhängiger Ansichtsdarstellung, Layouts und Plankopf. | Planansichten und Schnitte aus demselben BIM-Modell ableiten; Annotationen im richtigen Ansichts-/Dokumentkontext verwalten. Änderung am Modell aktualisiert abhängige Zeichnungen; Layout und PDF-Ausgabe behalten Ausschnitt, Maßstab, Sichtbarkeit und Beschriftung. Keine kopierten Bauteile als zweite Wahrheit. |
| R26-05 / P1 | **Nachvollziehbare Auswertungen.** Räume/Wohnfläche sind bereits gewünscht; neue Ergänzung sind Tür-, Fenster-, Flächen- und Materiallisten. | Bauteillisten aus denselben validierten Modell-IDs und Eigenschaften ableiten. Jede Zahl nennt Umfang/Regelprofil und lässt ihre Quellen erkennen; Änderungen, Ausschlüsse, Rundung und nicht auswertbare Elemente werden sichtbar. Wohnflächenregeln bleiben ein eigenes, versioniertes Profil, keine implizite allgemeine Flächensumme. |
| R26-06 / P2, früher falls Pilotprojekt blockiert | **Interoperabilität in beide Richtungen.** IFC-Export existiert; IFC-Import bzw. verknüpfte IFC-Referenz und konkret benötigte DWG/DXF-/PDF-Wege sind als Anschlussaufträge zu prüfen. | Erst Austauschfall, unterstützten IFC-Umfang, Einheiten/Koordinaten, GUIDs, unbekannte Bauteile und erneutes Laden festlegen. „IFC unterstützt“ erst behaupten, wenn der konkrete Import-/Exportfall mit Fremddatei reproduzierbar funktioniert. DWG/DXF und PDF sind eigene Teilaufträge, kein pauschales Vollformatversprechen. |
| R26-07 / P2 | **Planstände und Revisionen.** Neue ausdrückliche Produktaufgabe; an R26-04 anbinden. | Ausgegebene Planversion mit Datum/Stand unveränderlich referenzieren; Änderungen am Modell gegenüber dieser Ausgabe kenntlich machen. Planindex, Revisionsvermerk und reproduzierbarer erneuter Export werden pro Plan geprüft. Modell-History und veröffentlichte Planstände bleiben getrennte Begriffe. |
| R26-08 / P2 | **Modellqualität und Zusammenarbeit.** Neue ausdrückliche Aufgabe: prüfbare Regeln und später BCF-Aufgaben; IDS nur bei realem IFC-Austauschbedarf. | Vor Ausgabe fehlende Eigenschaften, ungültige Beziehungen und offene Warnungen mit stabilen Element-IDs anzeigen. BCF-Themen an Ansicht/Elemente/Modellrevision binden, importieren und exportieren, sobald ein konkreter Fachplanerablauf feststeht. Prüfregeln dürfen Änderungen nicht heimlich am Modell vornehmen. |

**P0-Persistenzpilot (10.10.2026, fix/project-file-failure-contract):** PR241 nach ausdrücklicher Freigabe und erfolgreicher CI zusammengeführt (main 43092d1). Gemeinsame Application-Funktionen prepareProjectOpen/requestProjectDownload trennen Dateivorbereitung und bestätigte Modellübernahme von Browser-I/O. 10-MiB-Grenze vor Lesen sowie anhand tatsächlicher UTF-8-Daten; validierter/migrierter Kandidat einschließlich Standardordner wird erneut auf Dateigröße geprüft. Download meldet ausschließlich Anforderung, keine bestätigte Datenträgerspeicherung; Adapter räumt URL/Anker auch bei Fehlern auf. Fehlgeschlagene load-project-Aktion erhält Modell-, Undo-/Redo- und Ebenen-Historien. UI bestätigt Laden/ändert Auswahl erst nach Application-Bestätigung. 822 Tests (7 neue Fehler-/Abbruch-/Erfolgsfälle), Typecheck, vollständiges Lint (0 Fehler, 6 bestehende Warnungen) und Build bestanden. Browser: Download, beschädigte Datei, gültige Datei mit Abbruch und bestätigtes Laden geprüft. Lokaler Beleg outputs/persistence-download-status.png. Grenze: Browser kann späteren Downloadabbruch oder Plattenfehler nicht rückmelden; noch keine atomare Datenträgerablage, automatische Sicherung oder Crash-Recovery.

**P0-Recovery-Pilot (10.10.2026, feat/local-recovery-snapshot):** PR242 mit grüner CI nach ausdrücklicher Freigabe zusammengeführt. File → Lokale Wiederherstellung bietet manuelles Snapshot-Erstellen und Prüfen. Application-Service validiert/serialisiert das gemeinsame Projekt, liest Kandidaten über bestehende Migration/Dateigrenzen und erhält einen gültigen Vorgänger. Austauschbarer RecoveryStorage-Port mit atomarem Compare-and-replace; Browseradapter verwendet eine IndexedDB-Transaktion, Erfolg erst nach oncomplete. Veraltete konkurrierende Schreibversuche werden abgewiesen. Ein gültiger Vorgänger kann bei beschädigtem aktuellem Projektinhalt angeboten werden; unlesbare Gesamtdatensätze werden nicht überschrieben. Wiederaufnahme führt über die bestehende Ladebestätigung und ein Modell-Undo, Abbruch verändert nichts. Shared FloatingPanel; keine neue Modellkopie im Renderer.

Nachweis: 829 Tests bestanden, darunter 7 Recoverytests (Quota/Abbruch am simulierten Speicherport, ungültiges Modell, Vorgänger, konkurrierende Schreiber, Vorbereitung/Undo); Typecheck, vollständiges Lint (0 Fehler, 6 bestehende Warnungen) und Build bestanden. Echter Browser: 4-m-Wand gesichert, Neuladen auf 3-m-Ausgangsmodell, Snapshot wieder gelesen, Wiederaufnahme abgebrochen/anschließend bestätigt, Undo/Redo geprüft. Beleg outputs/recovery-snapshot.png; keine Browserkonsolenfehler. Begrenzung: ein manueller Slot plus Vorgänger pro Browserprofil/Origin, keine automatische Sicherung, keine externe Datenträgergarantie. Browserdaten können gelöscht/verdrängt werden. Reale IndexedDB-Fehler-/Abbruchinjektion bleibt der nächste begrenzte Nachweis; bisherige Fehlerfälle sind Portsimulationen, keine Stromausfalltests.
**P0-Recovery-Browserfehlernachweis (10.10.2026, test/recovery-browser-transactions):** PR243 nach ausdrücklicher Freigabe und grüner CI zusammengeführt. Adapter als createRecoveryStorage mit injizierbarem Verbindungsöffner extrahiert; Produktionsdatenbank und Portvertrag unverändert. benchmarks/recovery.html nutzt eine eindeutige novikov-recovery-test-UUID-Datenbank und denselben Adapter. Ein ausschließlich im Diagnosecode verwendeter Proxy bricht die echte native Transaktion nach erfolgreichem put und vor Commit ab. Danach ist der vorherige Datensatz bytegleich und mit readRecovery validierbar. Zwei echte Browser-Tabs schreiben auf dieselbe erwartete Version: genau ein Gewinner, der Verlierer erhält den Konfliktfehler; erneuter veralteter Schreibversuch lässt Gewinner bytegleich erhalten. Beschädigter aktueller JSON-Inhalt bietet den gültigen Vorgänger; Lesen/Abbruch verändert Arbeitsmodell und History nicht. Diagnose löscht ausschließlich ihre eigene Testdatenbank.

Nachweis: 3/3 native Browserprüfungen bestanden (lokaler Screenshot outputs/recovery-browser-transactions.png), keine Konsolenfehler. 829 Tests, Application- und gesamter Benchmark-Typecheck, vollständiges Lint (0 Fehler/6 bestehende Warnungen) und Produktionsbuild bestanden. Reproduktion: Benchmark-Vite auf 127.0.0.1:8081 starten, /benchmarks/recovery.html öffnen, Link zum zweiten Tab öffnen, Prüfung starten. Das ist ein lokaler Browsernachweis, keine automatisierte CI-Browserausführung und kein Nachweis für echte Quota-Erschöpfung, Eviction oder Stromausfall. Die 7 bisherigen Recovery-Porttests bleiben erhalten.
**Optionaler Autosicherungs-Pilot (10.10.2026, feat/optional-local-autosave):** PR247 nach ausdrücklicher Freigabe und grüner CI zusammengeführt. `createAutosaveController` bündelt manuelle/automatische Snapshot-Schreibvorgänge seriell über den vorhandenen validierten Recovery-Port. Expliziter Schalter in der lokalen Wiederherstellung, standardmäßig aus, nur für das geöffnete Projekt; Laden/Projektwechsel/Neustart deaktiviert ihn. Nach 2 Sekunden Pause wird nur der letzte übernommene Projektstand gesichert. Identische Inhalte verursachen keinen weiteren Snapshot, Änderungen während einer Speicherung höchstens einen anschließenden gebündelten Vorgang. Undo/Redo und gespeicherte Ansichtseinstellungen zählen, Entwürfe/Pointervorschau bleiben außerhalb.

Die Automatik bindet eine Speicherrevision bei Aktivierung und führt CAS gegen genau diese bzw. die eigene zuletzt geschriebene Revision aus. Dadurch überschreibt sie auch zeitlich versetzte fremde Tab-Schreibvorgänge nicht still. Fehler/Quota/Konflikte pausieren sichtbar ohne automatische Wiederholung; bewusstes Aus-/Einschalten oder manueller Neuversuch erneuert den Kontext. Vor Veröffentlichung wird der Projekt-/Ladekontext geprüft. Eine bereits gestartete atomare Transaktion kann beim Ausschalten noch für ihre ursprüngliche Projekt-ID abschließen. Erfolgsstatus weiterhin ausschließlich nach Commit. Datenformat und automatisches Wiederaufnehmen/Löschen unverändert.

Browserbefund behoben: Der gemeinsame Editing-Reducer bewahrt nun das letzte Lade-Token auch bei normalen Modelländerungen und Undo/Redo, statt es dabei zu verlieren; No-op-Referenzen bleiben erhalten. Sonst hätte die erste Bearbeitung nach Dateiladen fälschlich die Autosicherung ausgeschaltet. Nachweis: 858 Tests einschließlich zehn neuer Tests mit kontrollierter Uhr für Bündelung, Undo/Redo/Scale, Ausschalten/Laden, Quota, zwei Sitzungen, verzögerte Vorbereitung/Transaktion und echten Reducer-Kontext. App-/Benchmark-Typecheck, Build und Lint (0 Fehler/6 bestehende Warnungen) bestanden. Browser: Automatik aktiviert, Wandänderung, echter Fremdtab-Konflikt pausiert ohne Überschreiben, bewusstes Reaktivieren, automatisch gesicherten 8-m-Stand geladen, danach Automatik wieder aus; keine Konsolenfehler. Belege outputs/autosave-ui.png, outputs/autosave-conflict.png.

Grenzen: Browser-/Adressbindung und Verlust bei Browserdatenlöschung bleiben; kein externes Backup oder garantierter finaler Save beim abrupten Schließen. Aktueller Stand plus Vorgänger teilen sich denselben manuellen/automatischen Recovery-Platz; keine unbegrenzte Versionshistorie. Vollvalidierung/Serialisierung bleiben synchrone Arbeit nach der Pause und sind für große Dateien als nächster Einzelauftrag zu messen. Zwei Sekunden sind Pilotverhalten, noch keine globale Benutzereinstellung.

**Lokaler Sicherungsstatus (10.10.2026, feat/local-recovery-status):** PR246 nach ausdrücklicher Freigabe und erfolgreicher CI zusammengeführt. `createRecoveryStatusTracker` in Application vergleicht den vollständig übernommenen Projektinhalt mit dem validierten lokalen Wiederherstellungsstand. Die Statusleiste unterscheidet Prüfung, fehlenden Stand, aktuellen Snapshot, Änderungen seit Snapshot und unbekannten Status bei Speicherfehlern; Klick öffnet die bestehende Wiederherstellung. Datum/Browsergrenze stehen im Tooltip. Modelländerungen, gespeicherte Ebenensichtbarkeit und Maßstab zählen; Undo/Redo können wieder auf den gesicherten Inhalt führen. Kein Vergleich auf Pointer-Vorschauen, keine zusätzliche Serialisierung oder Vollvalidierung pro Mausbewegung. Vergleich erfolgt bei geändertem übernommenem Projektbezug; identische Referenz wird übersprungen.

IndexedDB bleibt alleinige Speicherquelle. Erst nach erfolgreichem Commit sendet der Browseradapter einen lokalen bzw. BroadcastChannel-Hinweis, der erneutes Lesen auslöst; Fokus-/Sichtbarkeitswechsel prüfen ebenfalls nach. Hinweise enthalten keine Projektdaten. Generation und Lade-Kontext verwerfen verspätete Antworten, auch beim erneuten Laden derselben Projekt-ID. Ein gespeicherter älterer Zustand macht inzwischen weiterbearbeiteten Inhalt nicht irrtümlich aktuell. Downloadanforderungen bleiben ohne Datenträger-Erfolgsbehauptung.

Nachweis: 848 Tests, darunter acht Statusfälle für Laden/Projektwechsel, Undo/Redo, Scale/Sichtbarkeit, Fehler/Quota, verzögerte Transaktion, verspätete Antworten/Dispose und fremde Snapshotänderung. App-/Benchmark-Typecheck, Build und Lint (0 Fehler/6 bestehende Warnungen) bestanden. Browser: vorhandenen Snapshot geladen, Wand geändert, Undo zum aktuellen Snapshot, Redo/erneute Sicherung; zweiter realer Tab erkennt fremde erfolgreiche Sicherung als Abweichung; Maßstabsänderung macht Status geändert. Keine Konsolenfehler; outputs/recovery-status-ui.png. Keine Autosicherung, keine neue Schließen-Warnung, keine Garantie gegen Browserdatenlöschung. Bei fehlendem BroadcastChannel erfolgt Fremdtab-Abgleich spätestens bei erneutem Fokus; Betriebssystem-/Stromausfallgarantien bleiben offen.

**Projektbezogene Recovery (10.10.2026, feat/project-recovery-catalog):** PR245 nach ausdrücklicher Freigabe zusammengeführt (4552be1). Application-Port `RecoveryCatalog` trennt Stände nach vorhandener Projekt-ID. IndexedDB v2 veröffentlicht Projektpayload und kleinen Listenindex gemeinsam in einer Transaktion; je Projekt bleiben aktueller Stand und gültiger Vorgänger. Migration kopiert den alten manuellen Slot, einschließlich Vorgänger eines anderen Projekts, ohne die Originalbytes zu löschen oder neuere Projektstände zu überschreiben. Unterbrochene Migration ist wiederholbar; auch bei Quota während der Kopie bleiben Legacy-Stände lesbar. Das Startangebot bleibt lesend und öffnet die Auswahl, die vollständige Validierung erfolgt vor der bestehenden Ladebestätigung. Kein automatischer Modellwechsel.

Nachweis: 840 Tests einschließlich sieben neuer Katalogtests (zwei Projekte, Migration/Retry, beschädigte Daten, Konkurrenz, Quota/Abbruch, unverändertes Arbeitsmodell bei Vorbereitung); App-/Benchmark-Typecheck, Build und Lint (0 Fehler/6 bestehende Warnungen). Native Browserdiagnose 5/5: Datenbank-v1-Upgrade, echter Transaktionsabbruch, zwei Tabs mit genau einem Gewinner, konsistenter Listenindex und gültiger Vorgänger. UI: Legacy-Projekt mit 4-m-Wand und synthetisches Zweitprojekt separat gelistet; Vorbereitung/Abbruch erhält 3-m-Ausgangsmodell und Undo, bestätigte Wiederaufnahme lädt 4-m-Stand. Keine Konsolenfehler. Belege: outputs/recovery-catalog-ui.png und outputs/recovery-catalog-diagnostic.png.

Grenzen: Browser-/Adressbindung, manuelle Sicherung, keine Löschung/Aufbewahrungsautomatik, keine Stromausfall-/Eviction-Garantie. Dateien mit gleicher Projekt-ID teilen absichtlich einen Wiederherstellungsplatz; keine neue Kopier-/Projektidentitätsregel erfunden. Die kleine Liste benötigt nicht sämtliche Projektpayloads; der höchstens zwei Stände umfassende Legacy-Slot wird weiterhin zur Migration/Kompatibilität geprüft. Indexeinträge sind zunächst Metadaten, kein Vollvalidierungsnachweis. Kein Betriebssystem- oder Plattformwechsel.

**Recovery-Startangebot (10.10.2026, feat/recovery-startup-offer):** PR244 nach ausdrücklicher Freigabe und grüner CI zusammengeführt. Read-only Application-Abfrage startRecoveryOffer liefert validierten Kandidaten, leeren oder nicht verfügbaren Speicherzustand; Dispose unterdrückt verspätete Ergebnisse und Fehler. RecoveryStartupNotice zeigt dezent Projekt-ID/Zeitpunkt sowie Weiterarbeiten/Wiederaufnahme vorbereiten. Die Vorbereitung öffnet die bestehende Ladebestätigung; keine automatische Modellübernahme oder Speicheränderung. Projektwechsel (auch gleiche ID per neuer Ladeaktion) und Unmount verwerfen den Startkontext. Fehlender Speicher erzeugt keinen Hinweis, Lesefehler blockieren die Bedienung nicht.

Nachweis: 833 Tests, darunter vier neue Tests für Angebot, fehlenden/beschädigten/gesperrten Speicher, verspäteten Erfolg und verspäteten Fehler nach Dispose; Typecheck, vollständiges Lint (0 Fehler/6 bestehende Warnungen) und Build bestanden. Browser: Startangebot mit Zeitpunkt, Weiterarbeiten bei unverändertem Modell/Undo, erneuter Start mit weiter vorhandenem Snapshot, Vorbereitung/Abbruch, bestätigtes Laden der 4-m-Wand statt 3-m-Ausgangsmodell geprüft; keine Konsolenfehler. Beleg outputs/recovery-startup.png. Keine automatische Sicherung; weiterhin ein manueller lokaler Slot plus Vorgänger. Ablehnen blendet nur das Angebot für diese Workspace-Sitzung aus, löscht keinen Snapshot.
### K01–K08

Die ursprüngliche Anforderung/Abnahme bleibt erhalten. Historische Befundzahlen sind keine aktuelle Messung. Prioritäten/Reihenfolge und erledigte Teilaufträge nach Masterplan bewerten.

| Kennung | Anforderung/Befund der Quelle | Abnahme/Architektur |
| --- | --- | --- |
| K01 / P1 | planBounds übergibt alle Extents per Spread an Math.min/max. Isolierter Original-Funktionskörper unter Node 24: 20 Polylinien mit je 10.000 Punkten, etwa 3,48 MB JSON-Testdaten, RangeError. Kein vollständiger Browser-/Projektvalidator-Test dieses Datensatzes. | Grenzen iterativ bestimmen; leere/kleine/große Fälle erhalten; gültige große Fixture und Browser-Einpassen nachweisen. |
| K02 / P1 | 10-MiB-Gesamtprojektgrenze greift auch beim Commit; Base64-Bilder liegen im Projekt; JPEG-Import normalisiert nach PNG. Harte Produktgrenze aus size.ts/history.ts/import.ts. | Kapazitätsziel und versionierten Modell-/Asset-Speichervertrag anhand K03 festlegen, bevor das Limit erhöht wird. Portable Weitergabe, Altdateimigration und Windows/macOS-Adapter berücksichtigen. |
| K03 / P1 | Kein vollständiger Nachweis für Dateigröße, Gesamtpixel, Spitzenspeicher und lange History. 16 MP ist nur ein Budget pro Bild; URL-Cache begrenzt Strings, nicht den gesamten decodierten Bild-/GPU-Speicher. | Begrenzte Kapazitätsdiagnose; mehrere Rasterreferenzen, 1/10/50/100 Undo-Stände, Import/Platzierung/Bestätigung/Laden/Speichern und 2D/3D getrennt messen. |
| K04 / P1 | Auswahlbewegung ist lokal vorbereitet, andere Vorschauen laufen weiterhin über Gesamtprojektprüfungen, u. a. Wandbearbeitung, Wandzeichnen und Bildplatzierung. Statischer Codebefund. | Häufigen verbleibenden Consumer messen, anschließend einzeln an dieselbe Infrastruktur anschließen; keine neue Interaktions-/History-Engine pro Werkzeug. |
| K05 / P1 | Bestätigung laut SESSION_WALL_EXTRUSION bei 1.000 Elementen etwa 504–512 ms in einzelnen Klickmessungen, eine Materialisierung, fünf Vollvalidierungen. | Commit separat profilieren; redundante Arbeit an derselben unveränderlichen Revision begrenzt reduzieren. Vollständige Datei-/öffentliche Eingangsprüfung und sichere Veröffentlichung erhalten. |
| K06 / P2 | Betroffene Wandmenge umfasst konservativ die ganze verbundene Komponente; doppelte Konturableitung und Fensterfilter pro Wand bleiben Kandidaten. Statisch belegt, kein neuer isolierter Zeitnachweis. | Zusammenhängenden Wandzug und dichte Anschlüsse messen, Größe der betroffenen Menge protokollieren. Fachlich sichere Grenzen/Host-Indizes und gemeinsame Ableitung erst am Befund verbessern. |
| K08 / P2 | IFC-Export enthält weitere Vollprüfungen, Fensterfilter pro Wand und vollständige Ausgabestrings im Speicher. Statischer Befund, keine neue Exportzeit. | In K03 Exportzeit/Spitzenspeicher aufnehmen; Host-Index und wiederverwendbare geprüfte Ableitungen erst anhand des Profils verbessern. |
| K07 / P2 vor großem 3D-Ausbau | BimSolidView projiziert beim Draw alle Vertices auf der CPU und lädt Geometriepuffer neu; Picking durchsucht Flächen. Kein neuer 3D-Lasttest. | Kamera/Picking/mehrere Ansichten vermessen; GPU-Geometrie wiederverwenden, räumliche Suche und gezielte Aktualisierung prüfen. Kein vorab beschlossener Rendererwechsel. |


### Aktuelle Statusüberlagerung der Ergänzungskataloge

| ID | Stand / Restauftrag |
| --- | --- |
| V01 | Temporäre 2D-Distanz/Fläche/Winkel implementiert. Persistente Maße/Räume bleiben eigene Anforderungen. |
| V02 | Geplant: markierter Bereich/Skizzenoverlay + Sprache/Text + gleiche Actions, kein Pflichttraining. |
| V03 | Geplant: Live-3D-Schnitt als Anzeige, getrennt von V09-Fachcut. |
| V04 | Geplant: First-Person/Perspektive und Navigation. |
| V05 | Geplant/Teilfähigkeiten separat: Kontext-Copy/Paste/Import/Mirror/Reihenfolge. |
| V06 | 2D-Pickup für Schraffur/Wand/Fenster/Linie/Polylinie implementiert, inklusive Ebene. 3D ausgeschlossen. |
| V07 | Bibliothek/Creator/Revision/portable Anwendungen/Winkel und Modell-/Papiermaß implementiert; Musterupload/PAT, konkurrierende Publikation und zusätzliche Formate offen. |
| V08 | Bestehende Felder/Defaults gemeinsam, zukünftige Capability-Adapter und Strukturierung offen. |
| V09 | Geplant: fachliches 3D-Trimmen, Abhängigkeit zum Dach vorher klären. |
| K01 | Großpunkt-Spread-Absturz behoben, nicht erneut als unimplementierten Auftrag starten. |
| K02 | Vertrag/Pilot, geprüfte Identitätshandles und zentrale Eingangsgrenzen produktiv; Inline-Format/10MiB/Linkrefs bleiben. Recovery-Messung 10.10.: 9,20-MiB-Datei ergibt 18,40 MiB Recovery-Payload mit Vorgänger; Bytes sind kein RAM-/Speicherplatznachweis. |
| K03 | Erste Kapazitätsbaseline plus Recovery-Serviceprofil vom 10.10.2026 vorhanden, sechs Profile bis 9,20 MiB, Rohdaten in docs/performance/recovery-capacity-2026-10-10.json. Keine umfassende Spitzenspeicher-/Langhistory-/GPU-/Großdateiabnahme und kein Kaltstartnachweis. |
| K04 | Vorbereitete Auswahl-/Endpunkt-/Wandzeichenpiloten vorhanden; restliche Consumer individuell messen/anschließen. |
| K05 | Strukturierter Modellvergleich und atomare Bestätigung verbessert; globale Commit-/Dateiprüfung nicht abgeschafft. |
| K06 | Kettenendwand-/Extrusionsreuse begrenzt integriert; allgemeine verbundene Komponenten/Öffnungsindizes offen. |
| K07 | Persistente GPU-Puffer/Kameramatrix und gemeinsamer Welt-Picking-Index produktiv; Erstaufbau/Fallback/Mehrfensterlast bleiben. |
| K08 | Exportprofil/Spitzenspeicher und weitere begründete Verbesserungen bleiben offen. |

### C01–C04 – direkte Gesprächsanforderungen

| ID | Inhalt / aktueller Umfang | Abnahme |
| --- | --- | --- |
| C01 | Dezente 3D-Auswahlumrandung. Für Wandflächen implementiert; weitere Typen später über gemeinsame Edge-Ableitung. | Verdeckungsrichtig, keine Dreiecks-/Zellnähte, Fensterselektion markiert nicht fälschlich Host. |
| C02 | Reale Mikrofon-/Transkriptqualität verbessern, z.B. „Wandlänge auf sechs Meter“. | Tatsächliche Sprachtests auf Zielsystemen; simulierte Transkripte ersetzen sie nicht. |
| C03 | Glass Flow, obere Werkzeugeigenschaften, bewegliche Actions nahe Zeiger. | Keine doppelten Modelparameter; gleiche Eigenschaftsactions und FloatingPanel. |
| C04 | Polylinie Doppelklick/Enter; Wandkette jetzt ein Undo/Redo. | Abbruch, Null-/ungültige Segmente, Abschluss und noch gültiger Kontext. |

### UX01–UX03 – zusätzlich bestätigte Wünsche vom 08.10.

| ID | Anforderung | Abnahme / offene Entscheidung |
| --- | --- | --- |
| UX01 | Anschlüsse ungleicher Wandstärken und weitere zulässige Anschlussarten | Abschlussregeln vorher festlegen; beide Achsrichtungen, Öffnungen, Plan/3D/IFC, Edit/Undo/Dateirundlauf. |
| UX02 | Allgemeine 3D-Perspektive zusätzlich zur Axonometrie, in Einstellungen wählbar | Kamera/Projektion/Picking/Fang konsistent; Parameter/Persistenz/UI konkretisieren. |
| UX03 | Settings nach Benutzer/Projekt/Ansicht/Werkzeug ordnen | Ein Besitzer-/Speichervertrag, gemeinsame Fensterhülle, keine widersprüchlichen Defaults. |

### MS – Maßstab und Abbilder

MS-01: gemeinsamer Kontext/Selector; MS-02: Größen-/Schraffurpilot; MS-03: persistenter Arbeitsmaßstab außerhalb Modell-Undo; MS-03a: produktive Schraffurmodell-/Papiermaße; MS-04a: gespeicherter Ansichtsvertrag; MS-04b: gemeinsamer Arbeitskontext. Alle im genannten Umfang vorhanden. MS-04c: gespeicherte bearbeitbare Grundriss-Abbilder mit PR238 in main (927dfcf), Schema20, gemeinsame Linien/Schraffuren und unabhängige Filter. Kontextverwaltung im Folgebranch feat/document-context-management, 809 Tests bestanden. Weitere Scope-, Schnitt-, Annotations-/Layout- und Ausgabeanforderungen bleiben N05/06/20/46/49/50/57–60. Detailverträge unten.


## 5. Produktverantwortung – neue Anforderungen vom 10.10.

Der technische CAD-Strang und der begleitende Produktstrang sind gemeinsam zu pflegen. Keine Bestätigung rechtlicher Konformität; keine fertigen Rechtstexte. Rechtsquellen/Termine der Anlagen bleiben vor Release aktuell zu prüfen. Sechs Register werden als Abschnitte dieser Datei geführt, damit keine sechs zusätzlichen Planungsdateien nötig sind. Maschinelle SBOM, Distributionstexte oder Security-Meldeeinstieg dürfen bei Umsetzung separate technische Artefakte sein und verweisen auf dieses Register.


| ID | Anforderung | Status |
| --- | --- | --- |
| RC01 | Dependencies und Code-/Assetrechte inventarisieren, eigene Werke nachweisen, kommerzielle Weitergabe-/Attributions-/Quellcodepflichten tatsächlich prüfen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC02 | Bedrohungsmodell, Import-/Archiv-/Plugin-/Lizenz-/Updategrenzen, Secret-Schutz, Schwachstellenkontakt/-prozess, sichere Updates und Supportzeitraum. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC03 | Releasegebundene tatsächliche SBOM, ergänzt um native/eingebettete Komponenten; keine Lizenz-/Sicherheitszertifizierung. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC04 | Local-first CAD, getrennte Lizenz-/Privacy-Adapter; Konto/Offlineaktivierung/Geräte/Offlinefristen/kommerzielles Modell offen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC05 | Diagnose und Crash getrennt, aus/Opt-in/Widerruf, minimierte Daten; kostenlose klar bezeichnete Public Beta, Dauer/Folgemodell offen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC06 | Nach Ablauf und Lizenzserverausfall unterstützte Projekte lesen/exportieren/drucken, laufende Arbeit sicher erhalten; keine Projektlöschung/-verschlüsselung. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC07 | P0-Dateisicherheit: Snapshot, Tempdatei/Prüfung/atomare Veröffentlichung, gültigen Vorgänger, Autosave/Backups/Recovery, Migration/Concurrency und Fehlertests. | Teilweise: projektbezogene Browser-Recovery, verlustfreie Legacy-Migration, Vorgänger/CAS und nativer Browsernachweis; optionaler Autosave-Pilot mit Konfliktpause vorhanden. Begrenzte Recovery-Kapazitätsmessung 10.10.2026 zeigt Hauptthread-Pausen bis 1,3 s; Sitzungsgebundene Revisionswiederverwendung vom 12.10. reduziert längste Auto-Task im selben Profil auf 88 ms; Fremddaten-Ladeprüfung gemäß Masterplan §9 bleibt offen. Externe Backups, allgemeine Kapazitätsfreigabe und Plattformgarantien offen. Siehe R26-02. |
| RC08 | Geometrie vs. Normberechnung/Produktversprechen trennen; unabhängige Referenzfälle/Einheiten/Toleranzen/große Koordinaten/Roundtrip. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC09 | Sechs laufende Register mit konkreten Nachweisen aktualisieren; externe Freigabe nicht erfinden. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| RC10 | Zehn vorbereitende Arbeitsbereiche und Definition of Done aus Anlage erhalten; P0 vor Komfort/externem Test, Rechts-/Steuerprüfung vor Vertrieb. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB01 | Reale Laufzeit-/transitive/native/nachgeladene Komponenten und getrennte Build-Tools erfassen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB02 | Releaseversion/Commit/Build/Plattform/Architektur/Hash und SBOM-Generator/Schema/Zeit/ID dokumentieren. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB03 | Komponenten exakt aufgelöste Version/Herkunft/Referenz/Paketkennung/Lizenz und Beziehungen/Integrität/Lücken; Unbekanntes nicht schätzen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB04 | Generator SPDX-JSON oder CycloneDX-JSON passend zu tatsächlichem Stack auswählen und schema-validieren. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB05 | Nach Build/Packaging erzeugen; fehlende/ungültige SBOM und ungeklärte Lizenzen blockieren externen Release. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB06 | SBOM/Notices/Hashes/Prüfbericht archivieren, realen Komponentenbestand stichprobenweise und neue Dependency im Neubuild prüfen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| SB07 | Änderungs-/Schwachstellenabgleich mit betroffenen Novikov-Releases, Verantwortlichkeiten/Kontakt/Support vor Verteilung. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| HP01 | Anbieteridentität/Rechtsform/Anschrift/Märkte/B2B-B2C/Accounts/Lizenzen/Dienste vor Homepage klären. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| HP02 | Passende Anbieter-/Datenschutz-/EULA-/gegebenenfalls AGB-/Preis-/Support-/Beta-/Rechte-/Security-Inhalte veröffentlichen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| HP03 | Anwendbaren Checkout/Verbraucherwiderruf/Vertragsbestätigung/Kündigung/Barrierefreiheit aktuell fachlich prüfen und umsetzen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| HP04 | Transparente Beta/kein überraschender Zahlungseintritt, nach Ablauf Lese-/Export-/Druckzugriff, keine erzwungene Projektcloud, getrennte Opt-ins, belegte Marketingaussagen. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |
| HP05 | Platzhalter auflösen, rechtliche/steuerliche Freigabe sowie Download/Opt-in/Widerruf/Kontakt/Ablauf/ggf. Kauf/Kündigung praktisch prüfen und Version/Freigabedatum dokumentieren. | Aufgenommen; technische Umsetzung/Freigaben nicht nachgewiesen |

### Vollständige neue Anlagen – Detailanforderungen erhalten

Die folgenden drei Quellen werden inhaltlich unverändert aufgenommen. Ihr damaliger Hinweis „Repository nicht geprüft“ beschreibt die Erstellung der Anlage, nicht diesen Konsolidierungsauftrag. Stack/CI sind jetzt im Masterplan bekannt; aufgelöste Dependency-/Buildinventare und juristische Freigaben bleiben ungeprüft.


#### Anlage: NOVIKOV_CODEX_RELEASE_COMPLIANCE.md

 NOVIKOV CAD – Ergänzung für Codex: Release und Produktverantwortung

Stand: 10.10.2026. Grundlage: Entscheidungen des Projektinhabers in diesem Gespräch.
Status: Verbindliche Entwicklungsanforderungen und offene Entscheidungen, keine Bescheinigung rechtlicher Konformität. Die bestehende Projekt-MD und der Quellcode lagen bei Erstellung nicht vor. Dieser Nachtrag wurde noch nicht in das Repository integriert; technische Funktionen sind damit noch nicht implementiert.

#### Integration in den bestehenden Entwicklungsplan

Codex: Diesen Nachtrag vor Änderungen an Persistenz, Dependencies, Netzwerk, Telemetrie, Lizenzierung und Releases lesen. Bestehende Architektur und Dokumentation zuerst prüfen. Inhalte in passende vorhandene Dokumente integrieren, statt parallele widersprüchliche Register zu pflegen. In der zentralen Projektanweisung auf diesen Nachtrag und NOVIKOV_SBOM_KONZEPT.md verweisen. Bestehende Nutzeränderungen erhalten.

Ein technischer Entwicklungsstrang (Core, Geometrie, UI, Dateien, Rendering, Werkzeuge) und ein begleitender Produktstrang (Lizenzen, Security, Datenschutz, Tests, Veröffentlichung) werden gemeinsam gepflegt. Dokumentation muss tatsächliche Implementierung, geplante Anforderungen und ungeprüfte Annahmen unterscheiden. Keine erfundenen Komponenten, Testergebnisse oder Freigaben.

#### Festgehaltene Entscheidungen

| Gesprächspunkt | Vorgabe | Status |
|---|---|---|
| 8 | Eigene Modelle/Schraffuren bevorzugen; Herkunft und Fremdbestandteile dokumentieren | Prüfregel aufgenommen |
| 10 | Security von Anfang an dokumentieren und in Architektur berücksichtigen | beschlossen |
| 11 | SBOM-Verfahren und Release-Zuordnung aufbauen | beschlossen; separates Konzept |
| 12 | Lokale Projektdaten bevorzugen; Konto- und Lizenzmodell separat entscheiden | Kontoentscheidung offen |
| 13 | Freiwillige, transparente Diagnose und Crashberichte | beschlossen |
| 14 | Klar gekennzeichnete kostenlose Public Beta zur Stabilisierung | beschlossen; Termin offen |
| 15 | Dauer, Ende und kostenpflichtiges Folgemodell später festlegen | ausdrücklich offen |
| 16 | Nach Lizenzablauf Projekte weiter öffnen, exportieren und drucken | beschlossen |
| 19 | Homepage-Anforderungen separat vorbereiten | separate Datei |
| 22 | Dateisicherheit und Wiederherstellung haben höchste Priorität | beschlossen |
| 24/25 | Produktanforderungen laufend pflegen; sechs Register führen | beschlossen |
| 30 | Zehn vorbereitende Arbeitsbereiche in den Plan aufnehmen | unten konkretisiert |

#### 1. Dependencies und Lizenzregister

Jede neue Bibliothek, transitive Abhängigkeit und externe Ressource erfassen. Eigener Code wird durch diese Anweisung nicht unter eine Open-Source-Lizenz gestellt. Vor Auslieferung tatsächliche Bedingungen prüfen, einschließlich Weitergabe, Änderungen, Verlinkung, Attribution, Lizenztexten und möglichen Quellcodepflichten.

Eigene 3D-Modelle und Schraffuren reduzieren den Bedarf an Fremdlizenzen, sofern sie eigenständig geschaffen sind und keine fremden geschützten Bestandteile enthalten. Selbst nachmodellierte Designmöbel, nachgezeichnete Muster, fremde Texturen, Logos und aus anderen CAD-Produkten exportierte Bibliotheken gelten nicht automatisch als frei. Auch Nutzungsbedingungen eingesetzter Erstellungswerkzeuge prüfen. Kein pauschales Freigeben allein wegen „selbst erstellt“.

Für eigene Assets Entstehungsdateien, Autor, Datum, Vorlagen und verwendete Fremdbestandteile dokumentieren. Einfache geometrische Muster nicht pauschal als schutzfähig oder schutzfrei einstufen. Eine SBOM ersetzt das Asset- und Lizenzregister nicht.

#### 2. Security und sichere Updates

Security-Dokumentation proportional zum Entwicklungsstand führen. Bedrohungsmodell mindestens für Projektimporte, Archive, Parser, Plugins/Skripte, Exporte, Lizenzprüfung und Updates erstellen. Netzwerkgrenzen, externe Dienste, gespeicherte Geheimnisse und Vertrauensannahmen sichtbar machen.

- Fremde Dateien als nicht vertrauenswürdig behandeln; Größen-, Pfad-, Ressourcen- und Schema-Prüfungen vorsehen.
- Keine Zugangsdaten oder privaten Signaturschlüssel in Repository, Client oder Logs ablegen.
- Release- und Update-Integrität prüfen; fehlerhafte oder manipulierte Updates ablehnen. Wiederherstellung nach Updatefehlern planen.
- Abhängigkeiten regelmäßig auf bekannte Schwachstellen prüfen; Treffer bewerten, statt automatisch jedes Paket unkontrolliert zu aktualisieren.
- Sicherheitsmeldungen erfassen, priorisieren, betroffene Versionen zuordnen, beheben und dokumentieren. Kontaktweg vor externer Bereitstellung festlegen.
- Supportzeitraum und Verfahren für Sicherheitsupdates vor Veröffentlichung festlegen; nicht mit Beta-Laufzeit gleichsetzen.

CRA-Anwendungsbereich, Übergangsregeln, Produktkategorie, mögliche Meldepflichten und spätere Konformitätsanforderungen vor externer Bereitstellung fachlich prüfen. Kostenlosigkeit oder die Bezeichnung Beta nicht als automatische Ausnahme behandeln. Die EU nennt 11.09.2026 für Meldepflichten und 11.12.2027 für die Hauptpflichten. Diese Dokumente allein erfüllen die gesetzlichen Anforderungen nicht.

#### 3. SBOM

Das beigefügte NOVIKOV_SBOM_KONZEPT.md ist Teil dieses Nachtrags. Vor dem ersten verteilten Build aus realen Build- und Paketdaten eine maschinenlesbare Komponentenliste erzeugen. Bis das Repository geprüft wurde, bleibt die Komponentenliste ausdrücklich unbefüllt.

#### 4. Datenschutz, Local First und Konten

Projektbearbeitung und Projektspeicherung sollen grundsätzlich lokal möglich sein. Ein Lizenzkonto erfordert keine Cloudspeicherung von CAD-Dateien. Lizenzierung als separaten Dienst/Adapter anlegen; Geometrie, Dateiformat und Wiederherstellung dürfen keine versteckte Kontoabhängigkeit erhalten.

Noch zu entscheiden: signierte Offline-Lizenzdatei, Online-Aktivierung ohne dauerhaftes Konto oder Konto mit Lizenzverwaltung. Ebenso offen: Gerätebindung, Gerätewechsel, Offline-Frist, Abo/Dauerlizenz und Umgang mit Betriebseinstellung. Keine Kontopflicht, Preise, Fristen oder Zahlungsumstellung erfinden.

Für jede Datenverarbeitung Zweck, Datenfelder, Empfänger, Rechtsgrundlage, Speicherfrist und Löschverfahren festhalten. Lizenzdaten und Diagnosedaten trennen. Keine Projektinhalte für Lizenzprüfung übertragen. Beim Einsatz externer Anbieter Datenschutzrollen, Verträge und Übermittlungen prüfen.

#### 5. Freiwillige Diagnose und Beta

Nutzungsdiagnosen und Crashberichte getrennt anbieten, standardmäßig deaktiviert. Einwilligungsbasierte optionale Übertragung erst nach aktiver Zustimmung; Widerruf leicht erreichbar. Keine Nachteile für normale CAD-Nutzung bei Ablehnung.

Vor Versand offenlegen, welche Daten übertragen werden. Dateipfade, Nutzernamen, Tokens, Projektinhalte und Speicherabbilder können sensible Inhalte enthalten: vermeiden oder vor Versand bereinigen; technische Grenzen dokumentieren. „Anonym“ nur verwenden, wenn dies tatsächlich nachgewiesen ist; pseudonyme Daten nicht als anonym bezeichnen. Manuelle Fehlerberichte ermöglichen.

Kostenlose Public Beta deutlich als Vorabversion kennzeichnen. Bekannte Einschränkungen, unterstützte Systeme, Dateikompatibilität und Rückmeldeweg dokumentieren. Reale Projekte nur unter klar kommunizierten Testbedingungen verwenden; Backups und Wiederherstellungsverfahren müssen vorher funktionieren. Vorgelagerte kleine Testgruppe als Planungsoption, keine festgelegte Nutzerzahl.

Der Übergang zu kostenpflichtigen Lizenzen bleibt offen. Keine automatische Zahlungspflicht oder überraschende Projektsperre implementieren. Vor Start der Beta müssen die konkret verwendeten Bedingungen bekannt sein.

#### 6. Zugriff nach Lizenzablauf

Lesen, Exportieren und Drucken vorhandener unterstützter Projekte bleiben ohne aktive Bearbeitungslizenz möglich. Bearbeiten und Neuanlegen dürfen nach später festzulegenden Lizenzbedingungen eingeschränkt werden. Diese Trennung auf Anwendungsebene durchsetzen und testen; Projekte nicht durch Lizenzablauf verschlüsseln, löschen oder verändern.

Lesen/Export/Druck müssen auch bei ausgefallenem Lizenzserver funktionieren. Unterstützte Exportformate und mögliche Informationsverluste vor Release festlegen. Eine laufende Arbeit bei Statuswechsel nicht abrupt verwerfen; sichere Speicherung/Wiederherstellung ermöglichen.

#### 7. Dateisicherheit und Versionierung – höchste technische Priorität

Speichern soll einen konsistenten Projektzustand erfassen, in eine temporäre Datei am geeigneten Speicherort schreiben, deren Integrität prüfen und erst anschließend die Zieldatei atomar ersetzen, soweit das Zielsystem dies unterstützt. Persistenzgarantien pro Plattform und Dateisystem prüfen; atomare Umbenennung allein garantiert keine Sicherheit bei Stromausfall.

- Letzten gültigen Stand erhalten; fehlgeschlagene Speicherung darf ihn nicht überschreiben.
- Autosaves getrennt von der Hauptdatei schreiben und Wiederherstellung nach Absturz anbieten.
- Versionierte Sicherungen, Aufbewahrung, Wiederherstellungsdialog und verständliche Fehlermeldungen vorsehen.
- Format-/Schemaversion, Einheiten, Koordinatenkonventionen und Integritätsprüfung definieren.
- Migrationen versioniert und getestet ausführen; Original vor Migration sichern. Unbekannte neuere Formate nicht destruktiv überschreiben.
- Gleichzeitige Schreibzugriffe erkennen; Netzwerk- und synchronisierte Speicherorte gesondert betrachten.

Abnahmetests: Abbruch während Speicherung, voller Datenträger, fehlende Rechte, beschädigte/trunkierte Datei, konkurrierender Zugriff und fehlgeschlagene Migration. Erfolg bedeutet: letzter gültiger Stand bleibt nutzbar oder kann nachvollziehbar wiederhergestellt werden. Backup und Recovery auch praktisch testen.

#### 8. Geometrie, fachliche Berechnungen und Product Claims

Geometrische Berechnung von normbezogener Fachauswertung trennen. Polygonfläche ist keine zugesicherte Wohnfläche nach WoFlV. Keine Behauptungen über Statik, Brandschutz, Zertifizierung oder Normkonformität ohne passenden Umfang, Prüfung und Nachweis.

Für kritische Geometrie unabhängige Referenzfälle testen: Einheiten, Maßstäbe, Rundung, große Koordinaten, kleine Abstände, degenerierte Geometrien sowie Import-/Export-Rundläufe. Numerischen Datentyp nicht mit garantierter Messgenauigkeit gleichsetzen; Toleranzen und Gültigkeitsbereich ausweisen.

#### 9. Die sechs laufenden Register

Bei Integration unter docs/product/ anlegen oder vorhandene gleichwertige Dateien ergänzen. Die folgenden Tabellen sind Startvorlagen, keine bereits geprüfte Bestandsaufnahme.

##### 01_DEPENDENCIES.md

| Komponente/Version | Quelle/Lockfile | direkt/transitiv | Einsatzbereich | ausgeliefert? | Security-Status/Nachweis |
|---|---|---|---|---|---|
| Noch aus Repository zu ermitteln | offen | offen | offen | offen | ungeprüft |

##### 02_LICENSE_REGISTER.md

| Code/Asset/Version | Autor/Quelle | Lizenz/Rechtenachweis | geändert? | Verteilung/kommerzielle Nutzung | Pflichten | Freigabestatus |
|---|---|---|---|---|---|---|
| Noch zu inventarisieren | offen | offen | offen | zu prüfen | zu prüfen | ungeprüft |

##### 03_SECURITY.md

| Risiko/Schwachstelle | betroffene Version | Auswirkung | Maßnahme | Verantwortlich | Termin | Nachweis/Status |
|---|---|---|---|---|---|---|
| Erstes Bedrohungsmodell erstellen | offen | offen | Datenflüsse und Angriffsflächen prüfen | Projektinhaber | vor externem Test | geplant |

##### 04_PRIVACY.md

| Verarbeitung | Zweck/Daten | Empfänger | Rechtsgrundlage | Aufbewahrung/Löschung | Einwilligung/Widerruf | Status |
|---|---|---|---|---|---|---|
| Lizenzverwaltung | Modell offen | offen | zu prüfen | zu definieren | modellabhängig | offen |
| Optionale Diagnose | minimierte Fehlerdaten | offen | zu prüfen | zu definieren | getrenntes Opt-in | beschlossen, nicht implementiert |

##### 05_RELEASE_REQUIREMENTS.md

| Freigabekriterium | Nachweis | Status |
|---|---|---|
| Speicher-/Recovery- und Migrationstests erfolgreich | Testbericht je Build | offen |
| Kritische Geometrie geprüft | Referenztests und Toleranzen | offen |
| Rechte und Notices geklärt | Register und ausgelieferte Lizenztexte | offen |
| SBOM passt zum Artefakt | Build-ID, Hash, validierte SBOM | offen |
| Security-Bewertung und Updateweg geprüft | Risikobewertung/Testprotokoll | offen |
| Datenschutz/Beta/Lizenzbedingungen passend | fachliche Prüfung | offen |
| Lesen/Export/Druck nach Ablauf und offline möglich | Abnahmetests | offen |

##### 06_PRODUCT_CLAIMS.md

| Funktion/Aussage | tatsächlicher Status | Norm/Version | Gültigkeitsbereich/Toleranz | Testnachweis | zulässige Kommunikation |
|---|---|---|---|---|---|
| Bestand aus Code ermitteln | ungeprüft | offen | offen | fehlt | bis Prüfung keine Zusicherung |

Ergänzend SECURITY.md als Einstieg für Sicherheitsmeldungen, THREAT_MODEL.md, RELEASE_PROCESS.md und VULNERABILITY_PROCESS.md erstellen, soweit nicht bereits gleichwertig vorhanden. Inhalte verlinken statt duplizieren. THIRD_PARTY_NOTICES und erforderliche Lizenztexte aus dem geprüften Register für die Distribution bereitstellen.

#### 10. Arbeitsreihenfolge und Definition of Done

1. Vorhandenen Code und Projektplan sichten; Status der zehn Bereiche aus Punkt 30 erfassen: Dependencies/Lizenzen, Security, Local First, Persistenz, Berechnungstrennung, Geometrietests, Releases/Versionierung, Claims, Beta/Telemetrie, externe Rechts-/Steuerprüfung.
2. Register und Security-Einstieg integrieren; echte Abhängigkeiten ermitteln und SBOM-Erzeugung passend zum Stack auswählen.
3. Dateisicherheit und kritische Geometrietests priorisieren; Risiken vor neuen Komfortfunktionen bearbeiten.
4. Konto-/Lizenzentscheidung vorbereiten, ohne jetzt einen Anbieter oder kommerzielle Konditionen festzulegen.
5. Vor Public Beta technische Freigabekriterien erfüllen und relevante Bedingungen sowie steuerliche/gewerbliche Fragen fachlich prüfen lassen.

Jede einschlägige Änderung aktualisiert die betroffenen Register und liefert angemessene Tests/Nachweise. Datenverlust und unerkannte falsche Maße sind Freigabeblocker. Sicherheitsbefunde nach tatsächlichem Risiko bewerten. Codex darf technische Arbeit umsetzen und dokumentieren, aber keine rechtliche Prüfung oder Produktfreigabe als erfolgt ausgeben, wenn der Nachweis fehlt.

#### Quellen und Einordnung

Arbeitsstand Deutschland/EU, keine individuelle Rechtsberatung; Rechtsprüfung vor Veröffentlichung aktualisieren.

- UrhG § 23: https://www.gesetze-im-internet.de/urhg/__23.html
- DesignG § 38: https://www.gesetze-im-internet.de/geschmmg_2004/__38.html
- EU-Kommission, CRA: https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act

Die frühere Aussage zum konkreten deutschen Produkthaftungs-Gesetzgebungsverfahren wird hier nicht als geprüfte Tatsache übernommen. Anwendbares Haftungsrecht vor Release gesondert prüfen.



#### Anlage: NOVIKOV_HOMEPAGE_ANFORDERUNGEN.md

 NOVIKOV CAD – Anforderungen für die spätere Homepage

Stand: 10.10.2026. Separates Planungsdokument zu Gesprächspunkt 19.
Status: Checkliste für spätere Umsetzung; keine fertigen AGB, EULA oder Datenschutzerklärung. Website, Verkauf und Accounts werden durch diese Datei nicht aktiviert. Rechtslage und konkretes Geschäftsmodell vor Veröffentlichung erneut prüfen.

#### Vor der Umsetzung zu klären

- Anbieteridentität, Rechtsform, Geschäftsanschrift und Kontakt.
- Zielmärkte und B2B/B2C-Ausrichtung; keine Entscheidung vorwegnehmen.
- Konto-, Aktivierungs-, Geräte- und Lizenzmodell.
- Beta-Dauer, Ablaufregelung, späterer Preis und Vertragslaufzeit: ausdrücklich offen.
- Zahlungs-, Hosting-, Support- und sonstige Dienstleister sowie deren Datenflüsse.

#### Seiten und Inhalte

| Bereich | Anforderung | Freigabe/Nachweis |
|---|---|---|
| Impressum | Anbieterangaben und Kontakt leicht auffindbar, unmittelbar erreichbar, dauerhaft verfügbar; zusätzliche Angaben je Anbieterform | Angaben fachlich geprüft |
| Datenschutz | Tatsächliche Verarbeitung durch Website, Accounts, Zahlung, Support und Diagnose beschreiben; Daten, Zwecke, Rechtsgrundlagen, Empfänger, Fristen und Rechte | Datenflussprüfung und passende Erklärung |
| Lizenzbedingungen/EULA | Umfang der Nutzung, Geräte, Laufzeit, Updates, Support, Beta-Einschränkungen und Folgen des Ablaufs | Prüfung für tatsächliches Modell |
| AGB, sofern eingesetzt | Vertragsregeln passend zu Angebot und Zielgruppe; zugänglich und wirksam einbezogen | rechtliche Prüfung |
| Preise/Lizenzen | Gesamtpreis und anwendbare Steuern, Zahlungsrhythmus, Dauer, Verlängerung/Kündigung sowie Funktionsumfang transparent | endgültiges Modell beschlossen |
| Support/Updates | Kontakt, unterstützte Systeme/Versionen, Updateversorgung und Supportzeitraum nachvollziehbar erklären | technisch und organisatorisch leistbar |
| Beta-Download | Vorabstatus, Einschränkungen, Kompatibilität, Backup-Hinweise, Bedingungen und Feedbackweg | Beta-Freigabe |
| Rechtehinweise | Drittanbieter-Lizenzen und erforderliche Attributionen zugänglich machen | geprüftes Lizenzregister |
| Sicherheit | Meldeweg für Schwachstellen und unterstützte Versionen bereitstellen | funktionierender Meldeprozess |

#### Checkout und Verbraucherfunktionen – soweit anwendbar

Vor Vertragsschluss erforderliche Produkt-, Preis- und Vertragsinformationen bereitstellen. Bei zahlungspflichtiger Verbraucherbestellung eindeutige Bestätigung der Zahlungspflicht vorsehen. Widerrufsbelehrung, Formular und gegebenenfalls Zustimmung zum vorzeitigen Beginn digitaler Bereitstellung einschließlich Kenntnisbestätigung und Vertragsbestätigung rechtlich passend umsetzen. Kein pauschaler Satz „Software ist vom Widerruf ausgeschlossen“.

Bei Abonnements die jeweils erforderlichen Kündigungs-/Widerrufsfunktionen und weitere aktuelle Verbraucherpflichten gesondert prüfen. Auch Barrierefreiheitsanforderungen und etwaige Ausnahmen für das konkrete Angebot prüfen. Diese Checkliste ist nicht abschließend.

#### Produktentscheidungen, die die Homepage abbilden muss

- Kostenlose Public Beta wird klar als Vorabversion bezeichnet.
- Keine Umstellung auf Zahlung ohne zuvor geklärte und transparent vereinbarte Bedingungen.
- Nach Lizenzablauf bleiben vorhandene unterstützte Projekte lesbar, exportierbar und druckbar.
- Keine Cloudspeicherung von Projekten allein wegen eines Lizenzkontos voraussetzen.
- Optionale Nutzungsdiagnose und Crashberichte getrennt und standardmäßig ausgeschaltet; keine vorangekreuzten Zustimmungen.
- Marketingaussagen müssen dem geprüften Funktionsstand entsprechen. Keine pauschalen Genauigkeits-, Normkonformitäts- oder Zertifizierungsversprechen.
- Rechtlich erforderliche Einwilligungen für optionale Tracking-Technologien vor deren Einsatz einholen; keine unnötigen Tracker als Standard einbauen.

#### Freigabe vor Veröffentlichung

Alle Platzhalter auflösen. Bedingungen, Datenschutzstruktur und Vertrieb durch fachkundige Beratung prüfen lassen; Gewerbe-/Steuerfragen mit Steuerberatung klären. Download, Opt-in/Widerruf, Kontakt, Lizenzablauf und gegebenenfalls Kauf-/Kündigungsprozess praktisch testen. Textversionen und Freigabedatum dokumentieren. Keine ungeprüften Rechtstexte als produktionsreif behandeln.

#### Offizielle Ausgangsquellen

- Impressum: https://www.gesetze-im-internet.de/ddg/__5.html
- Elektronischer Geschäftsverkehr mit Verbrauchern: https://www.gesetze-im-internet.de/bgb/__312j.html
- Widerruf bei digitalen Inhalten: https://www.gesetze-im-internet.de/bgb/__356.html

Diese Quellen ersetzen nicht die Prüfung weiterer anwendbarer Vorschriften zum tatsächlichen Veröffentlichungszeitpunkt.



#### Anlage: NOVIKOV_SBOM_KONZEPT.md

 NOVIKOV CAD – SBOM-Konzept und Umsetzungsvorgabe

Stand: 10.10.2026. Zugehörig: NOVIKOV_CODEX_RELEASE_COMPLIANCE.md.
Status: Konzept angelegt; keine fertige SBOM. Ohne Repository, Paketauflösung und Build-Artefakte können keine tatsächlichen Komponenten oder Versionen angegeben werden.

#### Ziel

Für jeden extern verteilten Build eine maschinenlesbare Software Bill of Materials erzeugen und mit dem tatsächlichen Release archivieren. Sie unterstützt Sicherheitsanalyse, Lizenzprüfung und die Zuordnung betroffener Produktversionen. Eine Komponentenliste ist kein Sicherheits- oder Konformitätszertifikat.

#### Umfang

Direkte und transitive Laufzeitabhängigkeiten, native Bibliotheken, eingebettete Laufzeiten, gebündelte SDKs und separat mitgelieferte Programme berücksichtigen. Entwicklungs-/Build-Werkzeuge getrennt kennzeichnen. Dynamisch nachgeladene Komponenten und Plugins mit ihrem eigenen Versions-/Auslieferungsstand erfassen. Assets zusätzlich im Lizenzregister pflegen; ein Paketmanager sieht nicht alle Fonts, Texturen und Modelle.

#### Erforderliche Angaben

| Ebene | Felder |
|---|---|
| Release | Produktversion, Commit, Build-ID, Plattform/Architektur, Zeitpunkt, Hash des ausgelieferten Artefakts |
| SBOM | Format und Schemaversion, Generator/Version, Erstellungszeitpunkt, eindeutige Dokumentkennung |
| Komponente | Name, exakt aufgelöste Version, Herkunft/Lieferant soweit bekannt, eindeutige Referenz, Paketkennung soweit verfügbar |
| Beziehungen | direkte/transitive Abhängigkeiten und Zuordnung zum Produkt |
| Integrität | Hashes der tatsächlich vorliegenden Komponenten/Artefakte, soweit ermittelbar |
| Rechte | erkannte/deklarierte Lizenz mit Herkunft; geprüfte Bewertung separat im Lizenzregister |
| Einschränkungen | fehlende Daten, nicht erfasste Komponenten und ungeprüfte Befunde ausdrücklich nennen |

Unbekannte Lizenz oder Version nicht schätzen. Erkannte Metadaten sind keine juristische Freigabe.

#### Codex-Arbeitsauftrag für das Repository

1. Paketmanager, Lockfiles, native Builds, Verpackung und Zielplattformen feststellen.
2. Einen zum Stack passenden Generator für CycloneDX-JSON oder SPDX-JSON auswählen; Entscheidung und Version dokumentieren. Schema erst bei Integration konkret festlegen und validieren.
3. Aus aufgelösten Abhängigkeiten und dem tatsächlich verpackten Build generieren; reine Manifest-Auswertung nicht als vollständige Erfassung ausgeben.
4. Fehlende eingebettete Komponenten ergänzen und Abhängigkeitsbeziehungen überprüfen.
5. CI-Schritt nach Build/Packaging einführen. Fehlende/ungültige SBOM verhindert externen Release; unklare Lizenzen werden vor Auslieferung geklärt.
6. SBOM, Lizenztexte, Build-Zuordnung und Release-Prüfbericht gemeinsam archivieren. Zugang und Veröffentlichungsumfang separat festlegen; keine Geheimnisse oder privaten Pfade aufnehmen.
7. Änderungen zur vorherigen Version prüfen und Komponenten regelmäßig mit Schwachstelleninformationen abgleichen; Betroffenheit dokumentiert bewerten.

#### Abnahme

- Schema-valides Dokument ist vorhanden und eindeutig dem verteilten Artefakt zugeordnet.
- Stichproben bestätigen, dass reale direkte, transitive und native Komponenten erfasst sind.
- Neu hinzugefügte Dependency erscheint nach erneutem Build in der SBOM.
- Nicht automatisch erkennbare Bestandteile sind ergänzt oder als Lücke ausgewiesen und vor Freigabe bewertet.
- Ein bekannter Komponentenbefund lässt sich betroffenen NOVIKOV-Releases zuordnen.
- Keine nicht vorhandenen Komponenten und keine pauschale Behauptung „alle Lizenzen geprüft“.

#### Noch offen

Technologiestack, Generator, Schema-Version, CI-System, Artefaktablage und Verantwortungs-/Prüfablauf. Diese Angaben erst nach Sichtung des Repositories ausfüllen. Sicherheitskontakt und Supportzeitraum gemeinsam mit dem Release-Prozess festlegen.




### Laufende Produktregister – zunächst bewusst ohne erfundene Befunde

#### Register 01 – Dependencies

| Komponente/Version | Quelle | direkt/transitiv | ausgeliefert | Security/Nachweis |
| --- | --- | --- | --- | --- |
| Stack festgestellt, tatsächliche Paketauflösung noch zu inventarisieren | package.json / bun.lock, main-Referenz | offen | Packaging offen | Keine SBOM oder Lizenzfreigabe erzeugt |

#### Register 02 – Code-/Assetlizenzen

| Code/Asset/Version | Autor/Quelle | Rechte/Lizenz | Änderung/Weitergabe/Pflichten | Freigabe |
| --- | --- | --- | --- | --- |
| Tatsächlichen Bestand inventarisieren | offen | ungeprüft | vor Distribution klären | offen |

#### Register 03 – Security

| Risiko | betroffene Version | Maßnahme | Verantwortlicher/Termin | Nachweis |
| --- | --- | --- | --- | --- |
| Imports/Parser/Archive, Persistenz, Updates, Plugins, Lizenzdienste | Architekturflächen; kein hier nachgewiesener Exploit | Erstes konkretes Bedrohungsmodell/Trust-Grenzen | Projektverantwortung zuordnen; vor externem Test | geplant |

#### Register 04 – Datenschutz

| Verarbeitung | Zweck/Daten | Empfänger/Rechtsgrundlage | Frist/Löschung/Zustimmung | Status |
| --- | --- | --- | --- | --- |
| Lizenzverwaltung | separat zu definieren; keine Projektinhalte | Modell/Anbieter offen | modellabhängig | Entscheidung offen |
| Optionale Diagnose/Crash | getrennt/minimiert, sensible Inhalte bereinigen | zu definieren/prüfen | aus, getrenntes Opt-in/Widerruf, Fristen offen | Anforderung beschlossen, nicht implementiert |
| Externe AI/Dokumentanalyse | genau zu definierende projektbezogene Übermittlung | Provider/Datenrollen offen | Rechte/Zustimmung/Fristen vor Pilot klären | geplant |

#### Register 05 – Externe Releasefreigabe

| Gate | benötigter Nachweis | Status |
| --- | --- | --- |
| Dateisicherheit/Recovery/Migration | Abbruch, voller Datenträger, Rechte, beschädigte Datei, Konkurrenz, fehlerhafte Migration; letzter gültiger Stand | offen |
| Fachgeometrie/Toleranzen/Claims | unabhängige Referenzfälle und definierter Gültigkeitsbereich | Teiltests vorhanden; gesamte Releasefreigabe offen |
| Rechte/Notices | vollständiges geprüftes Code-/Assetregister und ausgelieferte Hinweise | offen |
| SBOM/Integrität | reales Artefakt, Build-ID/Hash, schema-valide SBOM | offen |
| Security/Updates/Support | Risikobewertung, Update-/Recoverytest, Kontakt/Zeitraum | offen |
| Datenschutz/Beta/Lizenzen/Homepage | tatsächliche Datenflüsse/Bedingungen, fachliche Prüfung | offen |
| Ablauf-/Offlinezugriff | Lesen/Export/Druck ohne gültige Bearbeitungslizenz oder erreichbaren Server | offen |

#### Register 06 – Produktversprechen

| Aussage/Funktion | tatsächlicher Umfang | Regel/Toleranz | Beleg | zulässige Kommunikation |
| --- | --- | --- | --- | --- |
| Aktueller Entwicklungsprototyp | Bestand im Masterplan §4 | kein allgemeines Norm-/Großdatenversprechen | dortige Commit-/Testquellen | nur konkret vorhandenen Umfang benennen |
| Autonome AI-CAD-Entwürfe | Hauptvision, nicht implementiert | Quellen/Unsicherheit/Fachregeln erst aufbauen | Zielabnahme A11/AI | als Entwicklungsziel kennzeichnen |
| Automatische Wohnfläche | nicht implementiert | geprüftes versioniertes WoFlV-Profil fehlt | N35/Guide-F01 | keine fertige Wohnflächen-/Normzusage |
| Große Dateien | 10MiB-Produktlimit, begrenzte Diagnoseprofile | keine 200–300MB-Zusage | K03/CAPACITY_BASELINE historisch | gemessene Szenarien/Hardware nennen |


## 6. Zusammengeführte Detailverträge

Diese Quellenkapseln erhalten die präzisen Regeln, Grenzen, offenen Wünsche und Akzeptanzfälle. Jede Kapsel ist ein datierter Originaltext; der Masterplan und aktuelle Statusüberlagerungen oben bestimmen, welche Passagen weiter gelten. Alte Folgeaufträge, Planungsstatus und Schemaangaben sind historische Evidenz. Inhaltliche Pflege künftig im passenden Registerabschnitt; ursprüngliche Datei als Herkunft, keine zweite aktiv gepflegte Prioritätenquelle.


### Detail D01 – F13_HILFLINIENSYSTEM.md

Herkunft: `F13_HILFLINIENSYSTEM.md`, Snapshot main/PR237. Altstatus nicht als aktuelle Fertigmeldung lesen.

#### F13 Hilfliniensystem

Status: aufgenommen, noch nicht implementiert. Umsetzung gemäß Nutzerwunsch zu einem geeigneten späteren Zeitpunkt. Die folgenden Anforderungen sind der vollständig übernommene Nutzerinhalt aus der Anlage „Eingefügter Text.txt“. Imperative darin beschreiben die spätere Implementierung und starten sie nicht automatisch.

#### Vollständige Anforderungen

Implementiere für NOVIKOV CAD ein professionelles, intelligentes Raster-, Fang- und Hilfsliniensystem für präzises geometrisches Zeichnen.

Orientiere dich beim Bediengefühl an etablierten Architektur-CAD-Systemen wie Archicad und Allplan. Die konkrete Implementierung soll eigenständig sein. Ziel ist kein einfaches sichtbares Raster, sondern ein intelligentes CAD-Tracking-System, das die wahrscheinliche geometrische Absicht des Benutzers erkennt und während des Zeichnens dynamisch passende Fangpunkte und temporäre Hilfslinien anbietet.

#### 1. Grundprinzip

Das System soll permanent die Position des Mauszeigers in Relation zur vorhandenen Geometrie analysieren.

Es soll relevante geometrische Punkte und Beziehungen erkennen, darunter insbesondere:

- Endpunkte
- Startpunkte
- Mittelpunkte
- Segmentmittelpunkte
- Schnittpunkte
- Eckpunkte
- Kreismittelpunkte
- Bogenmittelpunkte
- Tangentialpunkte
- Lotpunkte
- Punkte auf vorhandenen Linien oder Kanten
- Rasterpunkte
- benutzerdefinierte Referenzpunkte

Befindet sich der Mauszeiger innerhalb eines definierten Fangradius um einen relevanten Punkt, soll dieser Punkt visuell hervorgehoben werden.

Verweilt der Mauszeiger für eine konfigurierbare Zeit X in der Nähe dieses Punktes, wird der Punkt automatisch als temporärer Tracking-/Referenzpunkt aktiviert.

Wichtig:

Der Benutzer muss den Punkt dafür nicht anklicken.

Hover + kurze Verweildauer reichen aus.

Beispiel:

1. Maus bewegt sich in die Nähe einer Wandecke.
2. Die Ecke wird als Fangpunkt erkannt und markiert.
3. Der Benutzer verweilt beispielsweise 300–500 ms in deren Nähe.
4. Der Punkt wird als temporärer Referenzpunkt gespeichert.
5. Bewegt der Benutzer anschließend die Maus weg, entstehen aus diesem Punkt automatisch geometrisch sinnvolle Hilfslinien.

Die Hover-Zeit muss später über eine zentrale CAD-Einstellung konfigurierbar sein.

#### 2. Intelligente temporäre Hilfslinien

Aus aktivierten Referenzpunkten sollen dynamisch Hilfslinien entstehen.

Das System soll insbesondere folgende Beziehungen erkennen:

- horizontal
- vertikal
- parallel zu vorhandener Geometrie
- lotrecht / orthogonal zu vorhandener Geometrie
- Verlängerung vorhandener Linien
- Winkelbeziehungen
- Tangenten
- Fluchten
- Achsen
- Schnittpunkte mehrerer Hilfslinien
- definierte Winkelraster
- Abstände zu Referenzpunkten

Die Hilfslinien existieren nur temporär und sollen automatisch verschwinden, sobald sie für die aktuelle Zeichenoperation nicht mehr relevant sind.

#### 3. Automatische Erkennung der Zeichenabsicht

Das System soll nicht einfach alle mathematisch möglichen Hilfslinien gleichzeitig anzeigen.

Es soll anhand der Mausbewegung priorisieren, welche geometrische Beziehung der Benutzer wahrscheinlich herstellen möchte.

Beispiele:

Bewegt sich der Cursor annähernd horizontal von einem aktivierten Referenzpunkt weg, soll die horizontale Hilfslinie bevorzugt werden.

Bewegt sich der Cursor annähernd vertikal, soll die vertikale Hilfslinie bevorzugt werden.

Bewegt sich der Cursor annähernd parallel zu einer vorhandenen Wand oder Linie, soll eine Parallelführung angeboten werden.

Bewegt sich der Cursor ungefähr im rechten Winkel zu einer vorhandenen Kante, soll automatisch eine lotrechte Führung angeboten werden.

Befindet sich der Cursor in der Nähe einer sinnvollen Winkelbeziehung, soll der entsprechende Winkel erkannt und angeboten werden.

Die Priorisierung soll aus einer Kombination folgender Faktoren entstehen:

- Abstand des Cursors zur möglichen Fangposition
- Winkelabweichung
- Bewegungsrichtung des Cursors
- zuletzt aktivierte Referenzpunkte
- Nähe vorhandener Geometrie
- geometrische Relevanz
- aktuell verwendetes Werkzeug

Vermeide visuelles Flackern oder permanentes Umschalten zwischen konkurrierenden Fangmöglichkeiten.

Verwende dafür sinnvolle Toleranzen und Hysterese.

#### 4. Winkel-Tracking

Implementiere dynamisches Winkeltracking.

Standardmäßig sollen unter anderem folgende Winkel einfach fangbar sein:

0°
30°
45°
60°
90°
120°
135°
150°
180°
270°

Die Architektur muss jedoch beliebige Winkelintervalle und benutzerdefinierte Winkel unterstützen.

Wird ein Winkel erkannt, soll eine temporäre Hilfslinie vom aktuellen Referenzpunkt in diese Richtung angezeigt werden.

Der erkannte Winkel soll optional direkt am Cursor angezeigt werden.

#### 5. Parallel- und Lot-Erkennung

Bewegt sich der Cursor relativ zu einer bestehenden Linie, Kante oder Wand, soll das System erkennen können, ob der Benutzer wahrscheinlich:

- parallel dazu zeichnen möchte
- lotrecht dazu zeichnen möchte
- die Linie verlängern möchte
- deren Flucht übernehmen möchte

Diese Beziehungen sollen visuell eindeutig unterschieden werden können.

Die mathematische Beziehung muss exakt sein.

Die Mausbewegung dient lediglich dazu, die gewünschte Beziehung zu erkennen. Sobald die Beziehung aktiv ist, muss die daraus berechnete Geometrie mathematisch exakt parallel, orthogonal oder kollinear sein.

#### 6. Mehrere Referenzpunkte

Das System muss mehrere temporär aktivierte Referenzpunkte gleichzeitig unterstützen.

Beispiel:

Der Benutzer aktiviert durch Hover Punkt A.

Danach aktiviert er Punkt B.

Beim weiteren Bewegen des Cursors können Hilfslinien aus A und B entstehen.

Schneiden sich zwei aktive Hilfslinien, muss deren Schnittpunkt automatisch als temporärer Fangpunkt erkannt werden.

Damit müssen Konstruktionen möglich sein wie:

„Horizontal von Punkt A und vertikal von Punkt B.“

Der resultierende Schnittpunkt muss exakt berechnet und fangbar sein.

#### 7. Visuelles Feedback

Jeder Zustand muss für den Benutzer sofort verständlich sein.

Unterscheide visuell zwischen:

- erkanntem Fangpunkt
- aktiviertem Trackingpunkt
- temporärer Hilfslinie
- aktuell bevorzugter Hilfslinie
- resultierendem Fangpunkt
- Schnittpunkt mehrerer Hilfslinien

Fangpunkte sollen durch kleine, klare CAD-typische Symbole dargestellt werden.

Hilfslinien sollen deutlich sichtbar, aber gegenüber echter Modellgeometrie visuell untergeordnet sein.

Sie dürfen niemals wie echte gezeichnete Elemente wirken.

Zusätzlich können kleine kontextabhängige Hinweise erscheinen, beispielsweise:

„Endpunkt“

„Mittelpunkt“

„Schnittpunkt“

„Parallel“

„Lotrecht“

„45°“

„Verlängerung“

Diese Hinweise sollen nur erscheinen, wenn sie hilfreich sind, und das Interface nicht überladen.

#### 8. Fanglogik und Prioritäten

Wenn mehrere mögliche Fangpunkte nahe beieinanderliegen, darf der Cursor nicht unkontrolliert zwischen ihnen springen.

Implementiere ein Prioritätssystem.

Hohe Priorität sollen beispielsweise echte geometrische Punkte erhalten:

1. expliziter Schnittpunkt
2. End-/Eckpunkt
3. Mittelpunkt
4. aktiver Tracking-Schnittpunkt
5. Lot-/Tangentialpunkt
6. Punkt auf Element
7. Winkel-/Rasterfang

Die Priorisierung soll später konfigurierbar sein.

Zusätzlich muss eine Hysterese vorhanden sein:

Ein bereits erkannter Fangpunkt bleibt bevorzugt, solange der Cursor sich innerhalb eines etwas größeren Release-Radius befindet.

Dadurch entsteht ein ruhiges und präzises CAD-Gefühl.

#### 9. Snap Pipeline

Baue die Funktion nicht als einzelne UI-Funktion, sondern als zentrale Snap-/Tracking-Engine.

Die Verarbeitung sollte logisch ungefähr folgender Pipeline folgen:

Pointer Input
→ Nearby Geometry Query
→ Candidate Detection
→ Snap Candidate Generation
→ Hover Tracking
→ Reference Point Activation
→ Constraint Generation
→ Candidate Scoring
→ Hysteresis / Stabilization
→ Best Candidate
→ Visual Feedback
→ Tool Constraint Output

Die Snap Engine soll keine endgültige Modellgeometrie erzeugen.

Sie liefert dem aktuell aktiven Werkzeug lediglich präzise Informationen wie:

- snappedPosition
- rawPointerPosition
- snapType
- sourceEntityId
- sourcePointId
- referencePoint
- activeConstraint
- angle
- distance
- confidence / priority
- visualGuides

Dadurch können später Wand-, Linien-, Decken-, Achsen-, Objekt- und andere Werkzeuge dieselbe Snap Engine verwenden.

#### 10. Performance

Die Erkennung muss während jeder Mausbewegung flüssig funktionieren.

Vermeide deshalb vollständige Suchen über die gesamte Modellgeometrie.

Plane eine räumliche Suche ein, beispielsweise über:

- Spatial Index
- BVH
- Quadtree
- Octree
- Bounding-Box-Abfragen

Es sollen nur Elemente untersucht werden, die sich innerhalb eines relevanten Bereichs um Cursor oder aktive Referenzpunkte befinden.

Die Architektur muss auch bei großen BIM-Modellen performant bleiben.

#### 11. Zustandsmodell

Verwende klare Zustände, beispielsweise:

IDLE

CANDIDATE_DETECTED

HOVER_PENDING

REFERENCE_ACQUIRED

TRACKING

SNAP_LOCKED

Nach Verlassen eines Fangpunkts darf der erworbene Referenzpunkt weiterhin temporär aktiv bleiben.

Definiere Regeln dafür, wann Trackingpunkte wieder entfernt werden, beispielsweise:

- Abschluss der aktuellen Zeichenoperation
- Escape
- Werkzeugwechsel
- explizites Löschen
- Timeout
- Überschreiten einer maximalen Anzahl aktiver Referenzpunkte

#### 12. Einstellungen

Bereite zentrale Einstellungen vor für:

snapEnabled
trackingEnabled
gridSnapEnabled
angleSnapEnabled
parallelSnapEnabled
perpendicularSnapEnabled
extensionSnapEnabled
intersectionSnapEnabled
tangentSnapEnabled

Zusätzlich:

snapRadiusPx
releaseRadiusPx
trackingHoverDelayMs
guideVisibility
angleToleranceDeg
customAngles
maxTrackingPoints

Pixelbasierte Bildschirmtoleranzen müssen unabhängig vom aktuellen Zoomlevel funktionieren.

Die daraus resultierende Modellposition muss trotzdem mathematisch exakt berechnet werden.

#### 13. Bediengefühl

Das wichtigste Qualitätskriterium ist das Bediengefühl.

Die Funktion soll sich so verhalten, dass der Benutzer beim Zeichnen nicht bewusst „Hilfslinien erzeugen“ muss.

Er zeigt dem System lediglich durch seine Mausbewegung und kurzes Verweilen, welche vorhandenen Punkte oder Elemente für die nächste Konstruktion relevant sind.

Das CAD erkennt daraus automatisch die wahrscheinlich gewünschte geometrische Beziehung und bietet sie an.

Dabei gilt:

Weniger, aber relevante Hilfslinien sind besser als viele gleichzeitig sichtbare Hilfslinien.

Die Automatik darf niemals gegen den Benutzer kämpfen.

Sie soll Vorschläge machen und präzises Zeichnen unterstützen, aber die Kontrolle muss jederzeit beim Benutzer bleiben.

#### 14. Architektur für spätere Erweiterungen

Entwickle das System modular.

Trenne mindestens:

SnapEngine
SnapCandidateProvider
GeometryQuery
TrackingPointManager
ConstraintResolver
AngleTracker
GuideManager
SnapScorer
SnapRenderer
SnapSettings

Werkzeugspezifische Logik darf nicht fest in der Snap Engine implementiert werden.

Ein Wandwerkzeug, Linienwerkzeug oder späteres BIM-Werkzeug soll lediglich Snap-Kontext an die Engine übergeben und das berechnete Ergebnis verwenden.

Berücksichtige bereits zukünftige Erweiterungen wie:

- 3D-Snapping
- Ebenen-/Flächenfang
- BIM-Achsraster
- temporäre Maßketten
- Abstandstracking
- Verlängerungen von Bögen
- Tangentialkonstruktionen
- intelligente Wandachsen
- Geschoss- und Höhenbezüge
- Z-Achsen-Tracking
- benutzerdefinierte Fangfilter

#### Akzeptanztests

Die Implementierung gilt erst als abgeschlossen, wenn mindestens folgende Situationen zuverlässig funktionieren:

Test 1:
Cursor kurz über eine Wandecke halten → Punkt wird erkannt → nach Hover-Zeit aktiviert → Cursor wegbewegen → horizontale und vertikale Trackingmöglichkeiten entstehen.

Test 2:
Punkt A aktivieren → Punkt B aktivieren → horizontal von A und vertikal von B bewegen → exakter Schnittpunkt wird erkannt.

Test 3:
Cursor entlang der Richtung einer vorhandenen Wand bewegen → Parallelbeziehung wird erkannt → resultierende Linie ist mathematisch exakt parallel.

Test 4:
Cursor ungefähr 90° zu einer vorhandenen Kante bewegen → Lotrecht-Beziehung wird erkannt → resultierende Konstruktion ist exakt 90°.

Test 5:
Cursor ungefähr in 45°-Richtung bewegen → 45°-Tracking wird aktiviert → resultierende Geometrie liegt exakt auf 45°.

Test 6:
Mehrere Fangmöglichkeiten liegen nahe beieinander → System wählt stabil den sinnvollsten Kandidaten und flackert nicht zwischen Fangpunkten.

Test 7:
Stark hinein- oder herauszoomen → visuelle Fangtoleranz bleibt für den Benutzer ungefähr gleich, während die Modellkoordinaten weiterhin exakt sind.

Test 8:
Großes Modell mit vielen Elementen → Cursorbewegung und Snap-Berechnung bleiben flüssig.

Implementiere zunächst die zugrunde liegende Engine und Zustandslogik sauber und modular. Erst danach das visuelle Feedback anbinden.

Keine Demo- oder Mock-Logik verwenden, wenn die reale geometrische Berechnung bereits implementiert werden kann.

Bestehende Architektur und vorhandene Funktionen von NOVIKOV CAD nicht unnötig umbauen. Neue Komponenten sauber in die bestehende Core-/Engine-Struktur integrieren.

Vor der Implementierung zuerst die bestehende Codebasis analysieren und feststellen, welche Geometry-, Pointer-, Viewport-, Tool- und Rendering-Systeme bereits vorhanden sind. Bestehende Funktionen wiederverwenden, statt parallele Systeme zu erzeugen.



### Detail D02 – docs/archiv/planung/3D_INTERACTION_CONTRACT.md

Herkunft: `docs/archiv/planung/3D_INTERACTION_CONTRACT.md`, Snapshot main/PR237. Altstatus nicht als aktuelle Fertigmeldung lesen.

#### Horizontale 3D-Arbeitsebene: Integrations- und Bedienentwurf

Stand 04.10.2026, geprüft auf 509d133 nach Freigabe von PR #70. Dieser Auftrag ändert nur Dokumentation. Die Produktvorschläge unten sind noch keine Nutzerentscheidungen.

#### Codebefund

- BimSolidView zeichnet mit createProjectionFrame(solid) und gerundetem Backbuffer-Aspect. PointerUp ruft pickWall dagegen mit CSS-Breite/CSS-Höhe auf. Bei ungeraden Größen und DPR können beide geringfügig abweichen. Kein im Browser nachgewiesener Fehlklick, aber eine konkrete Abweichung im Code.
- pickWall prüft sichtbare Dreiecke samt Tiefe und Fensteröffnungen, liefert jedoch nur eine Wand-ID. Der an onSelect übergebene anchor sind Client-Pixel für das Menü, kein Modellpunkt.
- Linksziehen dreht derzeit die Kamera, im Pan-Modus verschiebt es die Ansicht. Ein Klick bis vier CSS-Pixel Bewegung wählt auf PointerUp; Pfeiltasten drehen, Rad und +/- zoomen. PointerCancel und Capture-Verlust beenden die Geste.
- CadWorkspace startet Wand-/Linienwerkzeuge teils ausdrücklich in 2D; Moduswechsel brechen Entwürfe ab. BimSolidView hat keine ToolInteraction-Anbindung und keinen Ebenen-Cursor.
- Gemeinsame Projektion, Inverse, lokale Suche, Ranking, Führungen, Hover und Referenz-Picking unterstützen jetzt ScreenMetric. Das ist noch keine vollständige 3D-Integration: Overlaypositionen, Quellensichtbarkeit, Gestenzuständigkeit und Projektionsrahmen müssen angeschlossen werden.
- buildSolid zeichnet Wände mit Öffnungen, keine allgemeinen Linien. Unsichtbare Linien dürfen nicht unbemerkt als neue 3D-Ziele angeboten werden. Das aktuelle XY-Modell unterstützt keine freie Fußpunkthöhe; erster Integrationsbereich bleibt z=0.

#### Verbindliche technische Regeln

Ein Modell und dieselben validierten Application-Aktionen bleiben maßgeblich. Bauteilselektion, geometrischer Ursprung und Menüposition sind unterschiedliche Daten. Eine Wand-ID oder ein Bildschirmanker darf nicht als ausgewählter Modellpunkt ausgegeben werden. Ein später gewählter Ursprung wird sofort in der gemeinsamen Referenzverwaltung geschützt.

Renderer, Picking und Ebeneninverse müssen denselben Rahmen, Kamerastand und Render-Aspect verwenden. CSS bestimmt Zeigerkoordinaten und Fangradius; DPR nur die Auflösung. Vorschaugeometrie darf den gebundenen Rahmen eines Vorgangs nicht verändern. Eine ungültige Inverse liefert keinen bestätigbaren Punkt. Navigation und Wiederherstellung eines gültigen Blicks bleiben möglich. Modell-/History-/Ebenenwechsel invalidieren alte Ziele; Kameranavigation erhält Modellreferenzen und suspendiert den Erwerb.

Sichtbarkeit und Fangbarkeit müssen zusammenpassen. Navigation darf niemals zugleich eine Modellaktion bestätigen. Tab/Winkel/Länge verwenden weiterhin ToolInteraction; Modellwinkel werden nicht durch Bildschirmwinkel ersetzt. Keine zweite 3D- oder AI-Modelllogik.

#### Produktvorschläge und offene Entscheidungen

| Thema | Empfehlung zur späteren Abstimmung | Alternative / Folge |
| --- | --- | --- |
| Ebene erkennen | Während eines Ebenenvorgangs dezente Kennzeichnung „XY · z=0“, temporäre Hilfslinien und hohle silbergraue Anker im bestehenden Stil | Dauerhaftes Ebenengitter möglich, aber visuell dichter; noch nicht beschlossen |
| Bewegungsursprung | Ausgewähltes Element bietet eindeutig benannte Fußpunkte auf z=0; erst deren Wahl startet den Vorgang | Wandflächenklick allein bleibt Elementauswahl; Oberpunkte nicht still nach unten projizieren |
| Verdeckte Ziele | Standardmäßig nur sichtbare Anker anbieten; gesonderter, ausdrücklich aktivierter Referenzmodus könnte verdeckte Quellen anzeigen | X-Ray oder durchscheinende Ebene müssen erkennbar und abschaltbar sein; keine automatische Freigabe |
| Kamera während Bearbeitung | Werkzeugklick und Navigation über expliziten Navigationsmodus trennen; nach Navigation Entwurf fortsetzen | Mitteltaste/Modifier wären schneller, benötigen aber ein einheitliches Konzept für 2D, 3D und Touch |
| Kein Werkzeug aktiv | Bestehendes Wand-Picking und Linksziehen zunächst erhalten | Eine globale neue Gestenbelegung wäre ein eigener Auftrag |
| Fast seitliche Ebene | Kleiner Hinweis „Arbeitsebene aus diesem Blick nicht eindeutig“, Cursorziel pausieren | Kein automatisches Drehen, kein erfundener Ersatzpunkt |

Diese Empfehlungen werden durch Freigabe des Dokumentations-PRs nicht automatisch zu einer Gesten- oder X-Ray-Entscheidung. Vor dem entsprechenden UI-Auftrag sind die betroffenen offenen Punkte konkret zu klären. Der folgende technische Schritt benötigt diese Entscheidungen nicht.

#### Genau nächstes Umsetzungspaket: gemeinsamer Projektionsstand

Im Rendering-Adapter einen konkreten unveränderlichen Projektionsstand aus Rahmen, Kamera, CSS-Rechteck und tatsächlichen Backbuffer-Abmessungen erzeugen. BimSolidView soll für einen dargestellten Stand exakt diesen Rahmen/Aspect für Darstellung und Wand-Picking verwenden; die horizontale Inverse muss denselben Stand beziehen können. Bestehendes pickWall kompatibel halten, keine zweite Projektionsformel und keine leere allgemeine Szenenverwaltung.

Bei Resize, DPR- oder Kameraänderung Stand zusammenhängend erneuern. Bei verlorener Grafikdarstellung oder nicht passendem Stand keinen alten Treffer bestätigen. Der künftige Vorgangsrahmen muss als expliziter Eingabewert möglich sein; noch keine 3D-Modellaktion anschließen.

Abnahme: ungerade CSS-Größen, DPR 1/1,25/2, Hoch-/Querformat, Pan/Zoom/Orbit und Resize; projizierte bekannte Wandpunkte und Öffnungen müssen mit Picking übereinstimmen. Snapshot bleibt trotz Mutation externer Eingaben unverändert. Bestehende Inversen-/Pickingtests, gesamte Tests, TypeScript, Build und Lint bestehen. Browser: Wand wählen, durch Öffnung klicken, navigieren und Ansicht ändern. Keine geänderte Gestenbelegung, Fangoberfläche, Persistenz oder Modellmutation.

#### Spätere Freischaltungskriterien

Vor 3D-Bearbeitung zusätzlich prüfen: sichtbare Quellen und Overlay, expliziter Ursprung, gemeinsame Quellenfilter, 600-ms-Erwerb/Lösen, Referenzerhalt bei Kameraänderung, ungültige Inverse, Modal-/Escape-Priorität und eine bestätigte Aktion mit Undo/Redo. Diese Liste ist kein paralleler Folgeauftrag; die Reihenfolge wird nach dem Projektionspaket neu abgeglichen.

#### Preview decision accepted and implemented (2026-10-04)

After PR #74 the user explicitly instructed continuation of the presented proposal. For the first read-only preview: Snap enables visible z=0 wall footpoints even without a drawing tool; immediate hollow silver-grey ring, shared 600ms acquire/toggle; hidden targets are not acquired; navigation suspends acquisition and retains references; existing wall click and left-drag orbit/pan remain. Escape clears the preview. This resolves those preview decisions only. Future model-movement gestures and a hidden-reference mode are not implicitly approved.

Projection state, visibility and local candidates described above are implemented by PRs #72-74. The first visible preview now uses them and the shared hover state machine. No full 3D editing or generated guide-intersection acquisition is claimed.




### Detail D03 – docs/archiv/planung/3D_WORKPLANE_PLAN.md

Herkunft: `docs/archiv/planung/3D_WORKPLANE_PLAN.md`, Snapshot main/PR237. Altstatus nicht als aktuelle Fertigmeldung lesen.

#### Aktive horizontale 3D-Arbeitsebene — Arbeitsvertrag

Aktualisierung nach PR #70: Die historische Bestandsaufnahme unten beschreibt den Ausgangsstand. Projektion und ScreenMetric-Anschlüsse sind inzwischen umgesetzt. Aktueller Integrationsbefund, offene Produktvorschläge und genau nächstes Paket: [3D_INTERACTION_CONTRACT.md](3D_INTERACTION_CONTRACT.md). Die historische Tabelle ist keine Liste weiterhin fehlender Metrikfunktionen.

Stand: 04.10.2026. Codebasis: `acc5c44` (PR #63, noch offen).
Dieser Auftrag verändert ausschließlich Dokumentation. Die nachfolgend vorgeschlagenen Schnittstellen und Bedienregeln sind nicht implementiert und keine vom Nutzer bereits entschiedenen Produktdetails.

#### 1. Nachgewiesener Bestand

| Bereich | Vorhanden | Für eine Arbeitsebene fehlt |
| --- | --- | --- |
| `src/lib/bim/model.ts` | Meter, eine Geschoss-ID, XY-Wände und Linien; Wandhöhe und Fensterbrüstung | Geschosshöhe, beliebige Z-Koordinate für einen Wandfuß oder Zeichnungspunkt |
| `src/lib/bim/geometry.ts` | `buildSolid`, Z nach oben, orthographisches `projectPoint`; Zentrierung und Maßstab aus Solid-Grenzen | inverse Projektion auf eine Ebene, unabhängiger Projektionsrahmen |
| `src/components/cad/BimSolidView.tsx` | WebGL-Wände mit Öffnungen, Orbit/Pan/Zoom, Auswählen per Wand-ID | Arbeitsebenen-Cursor, Fangoverlay, ToolInteraction-Anbindung; Linien werden nicht als 3D-Geometrie gezeichnet |
| `src/lib/bim/picking.ts` | `pickWall` prüft projizierte Dreiecke und Tiefe, respektiert Öffnungen | kein Welt-Trefferpunkt; Wand-ID allein ist kein Bewegungsursprung |
| `src/application/tools/interaction.ts`, `snapping.ts` | gemeinsamer Ursprung, validierte Vorschau/Bestätigung, Werkzeugausschlüsse und Fangresolver | Rendering-Adapter für Ebenenkoordinaten aus 3D-Zeigerposition |
| `src/application/snapping/local-sources.ts` | Modell-Snapshotcache, lokale XY-Primitivsuche, volle Quellenvalidierung | projektionsabhängiges Suchgebiet und exakte CSS-Metrik |
| `src/constraints/snapping/*`, `inference/segment-hover.ts`, `src/rendering/viewport/reference-picking.ts` | Ranking, Hover und Picking mit skalarem Pixel-pro-Meter-Faktor | anisotrope Bildschirmabstände einer schräg gesehenen Ebene |
| `src/components/cad/CadViewport.tsx`, `CadWorkspace.tsx` | aktive Ansicht, getrennte 2D-/3D-Kamera, gemeinsames Modell | 3D ist heute primär Darstellung/Auswahl; Werkzeugstart/Einzelansicht und Moduswechsel führen teils zurück nach 2D bzw. brechen Entwürfe ab |

Der Stand ist keine perspektivische Kamera und kein 3D-Flächenmodellierer. Bestehende stabile Bauteil-IDs, Undo/Redo, Projektdateien und IFC bleiben maßgeblich. `pickWall` und Punktfang beantworten verschiedene Fragen: welches Bauteil ausgewählt wird und welcher geometrische Zielpunkt gemeint ist.

#### 2. Verbindliche Grenzen aus der bestehenden Architektur

- Es bleibt genau ein autoritatives Modell. Arbeitsebene, projizierte Fangziele und Overlay sind abgeleitete Interaktionsdaten, keine zweite Bauteilkopie.
- Eine gemeinsame Fang-/Inferenzpipeline und dieselben validierten Application-Aktionen für Maus, Maßeingabe, Text/Voice/AI. Ein 3D-Adapter übersetzt Koordinaten und bindet den stabilen Zielkontext; keine eigene AI- oder 3D-Modellmutation.
- Meter und geometrische Winkel gelten in der Arbeitsebene. Ein in 3D verkürzt dargestellter rechter Winkel bleibt fachlich 90 Grad.
- Modellpunkte werden nicht durch Bildschirmrundung, UI-Pixel oder Rendererdreiecke ersetzt. Quellen tragen stabile Element-ID und Snapshot-Feature; zusammengesetzte Referenzen behalten ihre Abhängigkeiten.
- Geometrie kennt weder React noch BIM. Rendering verantwortet Kamera/Pixel/Picking, Application die zulässigen Quellen und Aktionen, Constraints das gemeinsame Fangverhalten.
- Keine neuen Geschosse, schrägen Ebenen, Bauteilarten, Persistenzversionen oder freien Z-Transformationen in diesem Paket. Das Skalierverbot für BIM bleibt unverändert.

#### 3. Vorgeschlagener Ebenenvertrag für den ersten Einsatz

Start mit einer viewportbezogenen horizontalen XY-Ebene: Ursprung O=(0,0,0), U=(1,0,0), V=(0,1,0), N=(0,0,1). Ebenenkoordinaten (u,v) entsprechen damit heutigen Modellkoordinaten (x,y). Keine zusätzliche Höhensteuerung. Die Ebene bekommt eine stabile temporäre Identität; Kameraänderungen ändern diese nicht.

Die Mathematik darf eine feste horizontale Höhe h als Parameter testen. Produktiv ist zunächst ausschließlich h=0 zulässig: Das aktuelle Modell kann andere Fußpunkthöhen nicht ausdrücken. Eine spätere Geschossebene verwendet echte Geschossdaten und ist ein eigener Modellauftrag. Es gibt keinen stillen Rückfall einer nicht unterstützten Ebene auf z=0.

Ein `WorkplaneProjection`-ähnlicher Datensatz (Name vorgeschlagen, noch kein API) enthält: Ebenenidentität, Weltbasis, eingefrorenen Projektionsrahmen, CSS-Viewportgröße, denselben Aspect wie der Renderer, vorwärts/invers nutzbare affine Abbildung und einen strukturierten Gültigkeitsstatus. Kameraparameter sind nicht Teil der Modell- oder Ebenen-ID.

Für eine spätere Aktion bleibt die vorhandene `ToolInteraction` zunächst bei `Point2`: Bei h=0 liefert der Rendering-Adapter (u,v)=(x,y), dann folgen `resolveToolSnap`, Vorschau, `validate` und `commit`. Ausgewähltes Element, Modell-Snapshot und Ursprung werden bei Vorgangsbeginn gebunden. Eine Wandfläche anklicken liefert heute noch keinen exakten Ursprung: Erst ein sichtbarer, eindeutiger Fußpunkt/Arbeitsebenenanker darf diesen setzen; kein stilles Herunterprojizieren eines Wandoberpunkts.

#### 4. Projektion und Zeigerabbildung

Die bestehende orthographische Projektion ist auf einer festen horizontalen Ebene affin:

`screen(u,v) = b + A * [u,v]` (CSS-Pixel, relativ zur Zeichenfläche).

A besteht aus den projizierten Einheitsrichtungen U und V; b ist der projizierte Ebenenursprung. NDC nach CSS: x=(ndcX+1)*Breite/2, y=(1-ndcY)*Höhe/2. Nur diese Darstellung kehrt Y um. Welt und Ebenenkoordinaten bleiben rechtshändig und in Metern.

Für invertierbares A wird die Mausposition durch `A^-1*(screen-b)` zurückgeführt. Kein Ray-Mesh-Treffer und keine Dreiecksebene als Ersatz. Die Begriffe Strahl/Ebene dürfen später dieselbe Schnittstelle erweitern; perspektivische Kameras sind jetzt nicht vorgesehen.

Renderer und Inverse müssen denselben Mittelpunkt, Radius, Aspect und Kamerastand verwenden. Aktuell stammen Mittelpunkt/Radius aus `Solid.min/max`; Vorschaugeometrie kann diese Grenzen verändern. Während eines Entwurfs ist deshalb ein gemeinsamer Projektionsrahmen zu binden, sonst wandert die Mauszuordnung mit der Vorschau. Bewusstes Fit/Modellwechsel erzeugt einen neuen Rahmen, Kameranavigation nur eine neue Abbildung innerhalb desselben Rahmens. Leere bzw. reine Linienprojekte brauchen definierte Grenzen; der heutige Solid-Fallback [0,0,0]–[1,1,1] ist darstellbar, aber keine automatische Zusage, dass entfernte Linien eingerahmt sind.

CSS-Pixel bestimmen Fangabstände. DevicePixelRatio bestimmt nur die Renderauflösung. Der Renderer nutzt derzeit gerundete Backbuffer-Abmessungen und deren Aspect: Die gemeinsame Abbildung muss exakt diesen Aspect berücksichtigen oder beide Verbraucher konsistent auf CSS-Aspect umstellen; getrennte Näherungen sind ausgeschlossen.

Bei seitlicher Ansicht kollabiert die XY-Ebene: In der aktuellen Kamera ist `pitch=0` singulär. Kein Clamp auf eine willkürliche Zielkoordinate. Vorgeschlagene Statusfälle: gültig, entartete/zu schlecht konditionierte Projektion, ungültige Parameter. Dann keine Punktbestätigung; Navigation bleibt möglich und vorhandene Referenzen werden lediglich pausiert. Ein numerischer Grenzwert für schlechte Konditionierung wird erst anhand Fehlerbudget und Tests festgelegt, nicht als Nutzerentscheidung erfunden.

Lesende Rechnung mit vorhandener `projectPoint`, Testgrundriss `docs/fixtures/reference-selection.json`, 800×600 CSS-Pixel, initialem Yaw/Zoom: Bei pitch=0 ist det(A)=0; bei pitch=0,3 rad sind die projizierten Einheitsachsen ungefähr 112,61 bzw. 63,13 Pixel lang. Dies belegt die ungleichen Maßstäbe, ist kein Performancebenchmark und kein neuer Projektionstest im Repository.

#### 5. Gemeinsame Fangengine: notwendige Erweiterung, noch nicht Umsetzungspaket

Ein einziger Faktor `pixelsPerMetre` genügt in schräger Ansicht nicht. Der gemeinsame Resolver benötigt später einen rein numerischen Screen-Metric-Vertrag, etwa Vorwärtsabbildung, exakten CSS-Abstand und konservative Suchgrenzen. React/Kameraobjekte gehören nicht in Constraints. Der bisherige 2D-Faktor bleibt als isotroper Adapter mit identischen Ergebnissen erhalten.

Abhängigkeiten dieser späteren Integration:

1. Lokale Suche: Inverses Bild des CSS-Fangquadrats konservativ in ein Ebenen-AABB umschließen. Alternativ ist r/sigmaMin(A) eine sichere grobe Radiusgrenze. Diese dient nur der Vorauswahl; sie darf nicht Ranking oder exakten Fangradius ersetzen. Lange Segmente und Fangradiusrandfälle müssen enthalten bleiben.
2. Vor Dichtezählung und Paarbildung tatsächliche Bildschirmnähe der Segmentabschnitte prüfen. Sonst erzeugen stark verkürzte Ansichten falsche Dichtepausen oder unnötige Paarmengen. Keine globale Schnittpunktliste.
3. End-/Mittelpunkte und exakte Schnittpunkte bleiben Ebenengeometrie. Ranking, Hover-Erwerb/-Entfernung und manuelles Picking verwenden einheitliche CSS-Abstände. Bei einer Führung liefert eine euklidische Ebenenprojektion nicht zwingend den nächsten Bildschirmpunkt: für freie Näheprojektion auf Richtung d ist die Metrik G=AᵀA zu berücksichtigen, t=(dᵀG(p-o))/(dᵀGd). Fachliche Achsen, genaue Längen und Winkel bleiben in Modellmetern und sind keine Pixelprojektionen.
4. Shift-45°, Parallelen und Lotrechte meinen Modellrichtungen. Richtungswahl und Hysterese nicht auf Bildschirmwinkel umdeuten. Erst danach wird die wirksame Führung projiziert und ihre Nähe bewertet.
5. Entfernte aktive Referenzen separat über vollständige Snapshot-Quellen validieren. Dichtepause (>32, Rückkehr <=24/250 ms) und 600-ms-Erwerb sind unterschiedliche Regeln und bleiben gemeinsam implementiert. Vier zusätzliche Referenzen und separater Bewegungsursprung bleiben bestehen.

Alle Entfernungspfade erfassen: `candidates.ts`, Achsenkandidaten in `engine.ts`, lokale `near`-Prüfung, Segment-Hover, Referenz-Picking und Overlaypositionen. Nur einen neuen Abstand im Renderer einzubauen wäre unvollständig.

#### 6. Lebenszyklus und Eingabe — vorgeschlagene Fortführung

| Ereignis | Verhalten beim späteren Anschluss |
| --- | --- |
| Ebenenbezogenen Vorgang starten | Modell/Element-ID/Ebene binden; exakten gewählten Ursprung sofort als geschützte Referenz setzen |
| Mausbewegung | CSS → Ebene → gemeinsame lokale Suche plus aktive Referenzen → Vorschau/Overlay |
| Tab, Winkel/Länge, Shift | bestehende ToolInteraction und Hilfseingabe; keine zweite Eingabeleiste oder Kopie der Tab-Logik |
| Orbit/Pan/Zoom/Resize | Erwerb während Navigation suspendieren, Cursor anschließend neu berechnen; Modellreferenzen behalten, Gültigkeit der Abbildung prüfen |
| Fast seitlicher Blick | keine Bestätigung aus ungültiger Inverse; Entwurf/Referenzen erhalten; gültiger Blick setzt fort |
| Ebene/aktive Ansicht/Layout wechseln | Entwurf abbrechen, temporäre Quellen verwerfen; kein Übertragen in eine andere Ebene ohne ausdrücklichen Vorgang |
| Modell/Undo/Redo/Laden | bestehende Snapshot-Invalidierung; alte Ereignisse nicht mehr übernehmen |
| Snap aus/ein | heutiger Vertrag: zusätzliche Referenzen löschen, geschützten Ursprung bei aktiver Aktion wieder anbieten; numerische Eingabe bleibt fachlich validiert |
| Escape | zuerst modaler Dialog, dann Mehrdeutigkeitsliste, dann Referenzauswahl, schließlich Werkzeugentwurf; keine doppelte Bestätigung/Abbruchwirkung |

Heute nutzt die 3D-Navigation Linksziehen und PointerUp zur Wandselektion. Die spätere Arbeitsebenenbedienung benötigt explizite gegenseitige Zuständigkeit: Navigationsgeste bestätigt nie ein Modell, Werkzeugklick ersetzt keine stabile Zielselektion. Konkrete Gestenwahl ist noch offen; bevor eine 3D-Modellaktion freigeschaltet wird, muss sie zur vorhandenen 2D-Bedienung passen. Die Ausblendung inaktiver Auswahlpanels aus PR #63 bleibt gültig.

#### 7. Offene Produktdetails und spätere Grenzen

- Kennzeichnung/Einblenden der Ebene und ihrer Fußpunktanker; keine jetzt eingeführte permanente Leiste.
- Verdeckte bzw. hinter der Wand liegende Ebenenanker: Sichtbarkeit und Auswahl müssen zusammenpassen. Kein automatischer Fang unsichtbarer Punkte als stillschweigende Entscheidung. Auswahlmodus/X-Ray oder strikte Sichtprüfung sind Alternativen, hier nicht beschlossen.
- Kamera-Gesten während einer Aktion und Verhalten beim absichtlichen Fit. Der Projektionsrahmenvertrag ist technisch erforderlich; die konkrete Bedienung noch abzustimmen.
- Konkrete Schwelle für fast entartete Projektionen; abhängig von robustem Inversentest und maximal vertretbarer Weltkoordinatenabweichung.
- Perspektive, frei geneigte Ebenen, echte Z-Änderung, Geschosshöhen und Raumflächen gehören nicht zum ersten Anschluss. Keine neue Entscheidung über ältere offene Themen wie Wandachsenwechsel oder D/Strg+D.

Diese Fragen blockieren das nächste reine Projektionspaket nicht. Sie müssen vor Freischaltung der entsprechenden 3D-Modellbedienung geklärt sein.

#### 8. Abgeschlossenes Umsetzungspaket

**Orthographische Vorwärts-/Rückprojektion für eine horizontale Ebene als gemeinsame, getestete Grundlage.**

- Vorhandene Projektionsrechnung ohne Verhaltensänderung aus `lib/bim/geometry.ts` in einen fachunabhängigen numerischen Projektionsbaustein unter `geometry/projections` überführen. `projectPoint` bleibt als kompatibler Wrapper und nutzt diesen Baustein; keine zweite Kameraformel im Arbeitsebenenadapter.
- Rendering-Adapter unter `rendering/viewport` bindet denselben Rahmen, Aspect und CSS-Rechteck an die horizontale Ebene und liefert Vorwärtsabbildung, Inverse und strukturierten Ungültigkeitsstatus. Eine konkrete numerische Fehlerschranke begründen und testen. Keine leeren Klassen oder neue allgemeine Ebenenverwaltung.
- Tests: Vorwärtswerte/Depth identisch zum bisherigen Renderer; Ebene→CSS→Ebene bei mehreren Yaw/Pitch/Zoom/Pan, Hoch-/Querformat, negativen Koordinaten, CSS-/Backbuffer-Verhältnissen und h=0 sowie festem h; pitch=0, NaN/Infinity, Nullabmessungen und beinahe singuläre Fälle sicher ablehnen. Konservatives inverses CSS-Suchrechteck auf enthaltene Randpunkte prüfen. Modellmutation ausgeschlossen.
- Bestehende Geometrie-/Pickingtests und gesamte Testsuite, TypeScript, Build, Lint. Browserabnahme beschränkt sich auf unveränderte 3D-Wanddarstellung/-Auswahl und Navigation, da der neue Arbeitsebenenadapter noch keinen UI-Verbraucher hat.
- Noch keine neue 3D-Modellaktion, kein Fang-Overlay und keine Erweiterung aller Fangmetriken in diesem Paket. Der Vorwärtsbaustein wird bereits produktiv vom existierenden Renderer verwendet; die geprüfte Inverse ist die konkrete Grundlage für die spätere gemeinsame Metrik-Anbindung.

Planungsabnahme: Keine Änderung unter `src` oder am Dateiformat; vorhandene 2D-/3D-Abläufe bleiben unverändert. Dokumentation und Pfade prüfen. Die 257 bestandenen Tests beziehen sich auf PR #63, nicht auf neu implementierte 3D-Funktionen.

#### 9. Implementierungsnachweis — 04.10.2026

Abschnitt 8 ist umgesetzt: `geometry/projections/orthographic.ts` ist die gemeinsame Vorwärtsrechnung; `rendering/viewport/horizontal-workplane.ts` bindet den horizontalen Adapter. Renderer und Picking erzeugen den Rahmen einmal pro Aufruf. Der Adapter kopiert Kamera/Rechteck und friert seinen Rahmen ein; Vorschauen können ihn nicht nachträglich verändern. Ein späterer Verbraucher muss denselben festgehaltenen Rahmen und den tatsächlichen Renderer-Aspect liefern. Es gibt noch keinen 3D-Interaktionsverbraucher.

Die normalisierte 2x2-Matrix verhindert unnötigen Determinantenüberlauf. Das Verhältnis der Singulärwerte darf höchstens 1e6 sein; seitlicher Blick wird abgelehnt. Pro Rückrechnung wird zusätzlich 32 * Maschinen-Epsilon * (CSS-Größenordnung * Unendlichnorm der Inversen + Welt-Größenordnung) als konservative Rundungsreserve geschätzt. Sie berücksichtigt die Größen der Subtraktionen und die Verstärkung durch die Inverse; Ergebnisse über 1e-6 m werden abgelehnt. Der Sicherheitsfaktor deckt die kurze arithmetische Rechenkette in den getesteten Bereichen ab, ist aber kein formaler Intervallbeweis für beliebige IEEE-754-Eingaben. Gerätegenauigkeit, CSS-Quantisierung und ungenaue Quelldaten sind ausdrücklich nicht enthalten. Diese Grenze ist kein Fangradius und verändert keine Modellvalidierung.

Die vier inversen Ecken des CSS-Suchquadrats bilden dessen affines Parallelogramm. Seine um die Rundungsreserve erweiterte AABB ist nur Kandidaten-Vorauswahl; genaue Abstände müssen anschließend in CSS geprüft werden. Tests decken Randpunkte, negative Koordinaten, verschiedene Kameras, Zoom/Pan, CSS-Backbuffer-Rundung, h=0/h=3,2, Snapshot-Isolation und bewusst abgelehnte Extremwerte ab. 264 Tests/TypeScript/Build erfolgreich, ESLint ohne Fehler (sechs bekannte Warnungen); Browserprüfung der bisherigen Wanddarstellung und Auswahl bestanden. Der einzige aktive Folgeauftrag steht in DEVELOPMENT_PLAN.md.




### Detail D07 – docs/archiv/planung/LOCAL_SNAP_QUERY_PLAN.md

Herkunft: `docs/archiv/planung/LOCAL_SNAP_QUERY_PLAN.md`, Snapshot main/PR237. Altstatus nicht als aktuelle Fertigmeldung lesen.

#### Lokale Fangabfrage: Codeabgleich und Migrationsplan

Stand: 04.10.2026. Planungsauftrag, keine neue Engine implementiert.
Basis: PR #53 (6a5f47a), zuvor lokal f55912e. Der Wiederverwendungsschritt ist unverändert veröffentlicht. #51–53 sind offen; keine Merge-Freigabe abgeleitet.

#### Verbindliche Zielregeln

- Sofortiger Fang auf nahe Endpunkte, Mittelpunkte und echte Segmentschnittpunkte. Die 600 ms steuern ausschließlich Referenzaktivierung/-lösung, nicht die Verfügbarkeit eines Fangtreffers.
- Räumliche Suche umfasst Punkte **und vollständige Segmentausdehnungen**: lange Linien mit weit entfernten Enden müssen an einer Kreuzung nahe der Maus gefunden werden.
- Nur lokale Segmentpaare erzeugen unmittelbare Schnittpunktkandidaten. Kein globales Schnittpunktverzeichnis im Produktionspfad auf Vorrat.
- Aktive, auch entfernte Referenzen und ihre Fluchten werden getrennt von lokalen Geometrietreffern ausgewertet. Der sofort gepinnte Bewegungsursprung bleibt erhalten.
- Eine gemeinsame Kandidatenrangfolge, gemeinsame Quellenausschlüsse und dieselben validierten Modellaktionen für Zeichnen und Direct Edit. Keine Werkzeugkopien.
- Fangabstand in CSS-Pixeln; Umrechnung in Modellmeter pro Abfrage. Zoom verändert den Suchbereich, nicht den geometrischen Index oder gültige Referenzen.
- Index und Quellenverzeichnis sind abgeleitete Daten des unveränderlichen Modellstands, nie eine zweite Modellhaltung und kein Bestandteil von JSON/IFC.

#### Iststand und konkrete Änderungen

| Vorhandenes Modul | Befund | Geplante Verantwortung |
|---|---|---|
| application/snapping/project-references.ts | Baut Punkte/Segmente und über segmentIntersectionReferences alle Kreuzungen. WeakMap hält den fertigen Satz je Project. | Primitive Quellen und Segmentgeometrie ohne globale Kreuzungen ableiten; Snapshot mit Index und stabilem Quellenverzeichnis wiederverwenden. |
| constraints/snapping/segment-references.ts | Vollständige Paarprüfung, kanonische Quellenreihenfolge und Abhängigkeiten. | Dieselbe exakte Schnittprüfung nur auf lokalen Segmenten; bisherige Vollprüfung als Testoracle behalten. |
| geometry/intersections/segments.ts und tolerances/model.ts | Geprüfte Schnitt- und Toleranzregeln. | Unverändert für endgültige Trefferentscheidung; konservative Suchboxen dürfen keine hier akzeptierten Treffer verlieren. |
| application/tools/snapping.ts, direct-edit/snapping.ts | Gemeinsamer Einstieg, Eigen-/Host-Ausschlüsse, feste Achsen. | Suchsnapshot und Quellenerlaubnis weitergeben; beide Blätter eines Schnittpunkts prüfen. Keine globale Listenfilterung pro Mausbewegung. |
| constraints/snapping/candidates.ts | Durchläuft alle Punktquellen; activeSources baut pro Abfrage eine vollständige Map. | Lokale Punkte getrennt von aktiven Quellen auswerten; Gültigkeit aktiver Quellen über Snapshot-Lookup prüfen. |
| constraints/inference/construction-reference.ts | Prüft Blattabhängigkeiten gegen vollständige Basisliste; acquisitionReference sucht Kandidaten in dieser Liste. | Identität und Blattgeometrie über Quellenverzeichnis prüfen; lokal erzeugte Schnittreferenz direkt übernehmen können. Kein räumlicher Ausschluss gültiger entfernter Blätter. |
| constraints/inference/hover-reference.ts | sameHoverSession hängt an Array-Identität. | Modell-/Policy-/Reset-Identität statt wechselnder lokaler Ergebnisliste; Mausbewegung darf Timer und Referenzen nicht pauschal zurücksetzen. |
| useHoverReference.ts, segment-hover.ts | Zweite querySnap-Abfrage und linearer Segmentscan für Referenzerwerb. | Dieselbe lokale Geometriesuche nutzen; bestehende getrennte Hover-Semantik und Zeitquelle erhalten. Hover-Abfrage muss nicht dieselben Achsbeschränkungen wie der Commit haben. |
| BimPlan.tsx | Liefert Kamera, Pointer, Policy, Hover und Darstellung. | Liefert Abfragekontext; enthält weder Indexbau noch eigene Schnittmathematik. Vorschau und Bestätigung verwenden dieselbe Auflösung. |

#### Gemeinsamer Abfragevertrag (Semantik verbindlich, Namen Vorschlag)

Modellaufbereitung liefert `SnapSourceSnapshot`: Modellidentität, primitive Punkt-/Segmentquellen, räumlicher Index und `lookup(sourceKey)`. Der Lookup enthält gespeicherte Blattquellen, keine vorsorglich erzeugten Kreuzungen. Der Index kennt nur Geometrie und opake Schlüssel; keine Wand-, Fenster- oder React-Typen.

Eine Abfrage erhält Mausposition, CSS-Maßstab/Fangradien, Snapshot, Werkzeug-Quellenerlaubnis, feste Achse/Shift/Ortho, aktive Referenzen und deren Richtungszustand. Ergebnis: lokale Punkt- und Segmentquellen, lokal berechnete Schnittreferenzen sowie davon getrennte gültige aktive Quellen. Die bestehende Engine erzeugt daraus Fang-/Guide-Kandidaten und verwendet ranking.ts. Hover darf denselben lokalen Suchdienst für Segmenttracking verwenden, ohne seine Auswahl künstlich auf die Commit-Achse zu beschränken.

Suchbox: um die Maus mit Radius `radiusPx / pixelsPerMetre`, konservativ um numerische Modellkompatibilität erweitert. Bei verschiedenen Hover-/Fangradien beide Abfragen beziehungsweise die größere Box mit nachträglicher exakter Prüfung verwenden. Bounding-Box-Überlappung ist nur Vorauswahl. Punktabstand, Segmentabstand, tatsächlicher Schnittpunkt und Kreisradius werden danach geprüft. Originalsegmente nicht auf die Suchbox zuschneiden: Das könnte künstliche Endpunkte und andere Toleranzentscheidungen erzeugen.

Lokale Schnittpunkte tragen weiterhin beide originalen Blattquellen, kanonisch sortierte Identität und Richtungen. Zuerst Quellenausschlüsse anwenden, dann lokale Paare schneiden, duplizierte Treffer deterministisch behandeln. Mehrere Paare am selben Ort nicht allein nach Koordinate zusammenwerfen: Herkunft und Ausschlüsse bleiben entscheidend. Räumliche Traversierungsreihenfolge darf das Ranking nicht beeinflussen.

Aktive Quellen werden über vollständige Identität/Geometriesnapshot und erlaubte Blätter validiert, nicht über Anwesenheit in der Suchbox und nicht allein über Element-ID. Pinned Origins gehören zur aktuellen Sitzung; konstruierte Punkte bleiben temporär mit abgeflachten Blattabhängigkeiten. Entfernte aktive Referenzen können lokale Fluchten und Flucht-Flucht-Schnittpunkte liefern. Eine zusätzliche neue Fangart „beliebige Flucht schneidet beliebiges Segment“ ist nicht Teil dieser Migration.

#### Lebenszyklus und vorgeschlagene Umsetzung

Verbindlich: neues unveränderliches Project erzeugt einen passenden Index; Werkzeug-/Ursprungswechsel und Zoom nicht. Undo/Redo dürfen einen Index des passenden historischen Snapshots wiederverwenden. Neu geladene Projekte mit gleichen IDs sind neue Snapshots. Abbruch ändert das Modell nicht; bestehende Regeln für Session-Ende und Referenz-Reset bleiben erhalten. WeakMap-Schlüssel vermeiden künstliches Festhalten gelöschter Projekte; während Snapshot-History ältere Modelle hält, können deren Indexdaten allerdings ebenfalls Speicher belegen. Dies ist zu messen, keine feste Speicherzusage.

Vorschlag für die erste Implementierung: statischer balancierter AABB-Baum mit konservativen Boxen für Punkt-/Segmentprimitive in geometry/spatial, gebaut je Modell-Snapshot. Er vermeidet die Vervielfachung sehr langer Segmente in vielen Rasterzellen. Application hält Zuordnung zu Modellquellen und Snapshot-Lookup; Constraints führt Fangabfrage und Rangfolge aus. Exakter Baumaufbau, Blattgröße und API-Namen sind Implementierungsentscheidungen, keine festgelegten Nutzerwünsche. Keine neue Bibliothek verbindlich gewählt.

Zunächst vollständiger Neuaufbau des **Primitivindex** bei Modelländerung; inkrementelle Indexupdates erst nach Messung und belastbarem Änderungsvertrag. Das ist bereits grundsätzlich anders als der bisherige vollständige Schnittpunktaufbau. Sehr dichte lokale Geometrie kann weiterhin viele Paare erfordern; keine harte Kandidatenkappung mit still verlorenem Fang.

#### Geordnete Migration

1. Reiner, funktionierender lokaler Quellensuchdienst mit Index, Lookup und lokalen Schnittpunkten; gegen bisherigen Vollaufbau vergleichen. Noch keine UI-Umschaltung. Dies ist der einzige jetzt ausführbare Folgeauftrag unten.
2. Danach gemeinsamen Engine-/Hover-Vertrag integrieren: lokale Geometrie und entfernte aktive Quellen trennen, Sitzungsidentität stabilisieren und Acquisition umstellen. Zeichnen, Idle-Hover und Direct Edit gemeinsam umschalten; keine Werkzeugkopien und kein Produktionsfallback, der unbemerkt global alle Kreuzungen erzeugt.
3. Danach praktische Abnahme und identische Größenklassen messen. Altes globales Verfahren bleibt nur Testoracle/alte Baseline; nicht behaupten, die bisherige kalte Messung sei schon der neue Produktionspfad.

Die Schritte 2–3 sind Abhängigkeiten, keine parallelen Aufträge. Kein Komplettumbau, keine leeren Interfaces/Klassen auf Vorrat.

#### Nachweise für die spätere Integration

- Sofortiger Fang bei 0/599 ms; Aktivieren/Lösen erst bei 600 ms, einmal pro Besuch.
- Lange kreuzende Segmente mit beiden Enden außerhalb der Suchbox, schräge/fast parallele Linien, Endberührung, kollineare Überlappung, kurze/entartete Geometrie, negative und große Koordinaten, Suchbox- und Fangradiusgrenzen.
- Gleiche Gewinner, Herkunft und Prioritäten gegenüber Vollprüfung bei mehreren Zoomstufen und unabhängig von Indexreihenfolge. Zoom darf lokale Treffer ändern, aber keine erworbene Referenz löschen.
- Entfernte aktive Referenzen und erworbene Schnittpunkte bleiben gültig, solange ihre Blätter gültig sind. Geänderte/gelöschte Quelle, gleiche IDs nach Laden, Undo/Redo und Session-Ende prüfen.
- Eigenmodell-/Fensterhost-Ausschlüsse, abhängige Schnittpunkte, feste Achsen, Shift/Ortho, Snap aus, Rasterfallback sowie gleiche Vorschau/Commit-Koordinaten erhalten.
- Modellaufbereitung, lokale Suche, lokale Schnittprüfung, aktive Guides und gesamte Abfrage getrennt messen; Kandidaten-/Paarzahlen zählen. 100/1000/5000 Elemente und zusätzlich dichte lokale Kreuzungen. Speicher und Wiederaufbau getrennt berichten, keine Browser-FPS aus Node-Zeiten ableiten.

#### Genau ein ausführbarer Folgeauftrag

Den reinen lokalen Quellensuchdienst implementieren: primitive Modellableitung ohne Kreuzungen, unveränderlicher räumlicher Index mit Quellen-Lookup, CSS-Radiusabfrage für Punkte und lange Segmente sowie lokale Schnittreferenzen mit bestehender Identität/Toleranz. Differentialtests gegen vollständigen Referenzaufbau im Suchradius und ein reproduzierbarer Messlauf für 100/1000/5000 Elemente. Keine UI-/Hover-Umschaltung, keine neue Fangart, kein globaler Index aller Kreuzungen. Der Dienst muss tatsächlich abfragbar und getestet sein, nicht nur aus Platzhaltertypen bestehen. Erst auf diesem Nachweis die gemeinsame Integration planen.




### Detail D13 – docs/archiv/planung/planning-HATCH_PATTERN_LIBRARY.md

Herkunft: `docs/archiv/planung/planning-HATCH_PATTERN_LIBRARY.md`, Snapshot main/PR237. Altstatus nicht als aktuelle Fertigmeldung lesen.

#### V07a Schraffurverwaltung und Linien-Creator

Stand 08.10.2026. Abgleich und begrenzter Folgeauftrag; noch keine neue Bedienfunktion.
Nutzer bestaetigt die praktische V06-2D-Abnahme. PR213 ist zusammengefuehrt.

#### Bestaetigte Anforderungen

Tools > Schraffurenverwaltung. Vorhandene Muster als Liste mit kleiner Vorschau.
Von dort zum Schraffurcreator: Muster selbst mit Linien zeichnen, anlegen und
als Raster wiederholen. Musterdateien hochladen. Uploadformat noch offen:
Nutzer recherchiert; PAT/SVG/PNG/JPEG sind keine getroffene Formatentscheidung.
Aeltere Wuensche nach Mauerwerk, Farbe/Deckkraft, Hintergrund, Kontur, vier
Erstellungsarten und eigener Ebenenzuordnung bleiben gueltig.

#### Bestand und Architektur

Hatch ist heute eine geschlossene 2D-Kontur mit Fill, Hintergrund, Kontur und Ebene.
Es gibt noch keine Musterdefinitionen oder Referenzen darauf. Tools ist im Toolbar
noch kein Verwaltungsmenue. Bestehende Zeichen-/Fangdienste und validierte Aktionen
werden wiederverwendet. Die 2D-Uebernahme bleibt der gemeinsame Vorgabenadapter.

Verbindlich: Musterdefinition und Musteranwendung sind unterschiedliche Daten.
Eine Definition enthaelt stabile ID, Namen und Liniengeometrie in einer lokalen
Wiederholungszelle. Eine Anwendung bleibt die vorhandene Schraffurkontur; sie
referenziert ein Muster. Renderer erzeugt die geklippten Wiederholungen daraus,
keine tausend kopierten Modelllinien. Musterduplikate erhalten neue IDs. Creator-
Vorschau und Entwurf sind transient; Speichern/Anwenden gehen durch Application.
Keine Musterberechnung oder Modellmutation ausschliesslich in React.
Import spaeter ueber Interop-Adapter in denselben validierten Definitionsvertrag.
AI/Text/Voice spaeter ueber dieselben Aktionen mit stabilem Zielkontext.

Vorschlag fuer den ersten Creator: rechteckige positive Wiederholungszelle,
Liniensegmente in lokalen Metern, Vorschau eines begrenzten 3x3-Rasters.
Interne Meter sind gesetzt; sichtbare Musterabstaende in Modell- oder Papiermass
und spaetere Skalierung benoetigen eine ausdrueckliche Festlegung. Noch keine
Entscheidung ueber globale Bibliothek versus projektgebundene Bibliothek,
assoziatives Aendern aller Anwendungen, Importformate oder endlose Linienfamilien.
Vorerst kein neues Projektdateiformat ohne geprueften Migrationsauftrag.

#### Genau ein naechster Auftrag: V07b Linien-Creator als Entwurf

Unter Tools > Schraffurenverwaltung einen funktionierenden Einstieg zum Creator
bauen. Einen rechteckigen lokalen Linienmuster-Entwurf zeichnen und unmittelbar
mit einer 3x3-Wiederholung pruefen. Gemeinsame Punkt-/Fanggeometrie verwenden;
separater Entwurfskontext ohne BIM-Auswahl oder BIM-Modellkopie. Zellenmasse und
Linien validieren (endlich, positive Zelle, keine Nullsegmente, begrenzte Menge).
Werkzeugeigenschaften im vorhandenen UI-Konzept behalten. Keine inaktive Upload-
Schaltflaeche als vorgetaeuschte Funktion. Import bleibt bis Formatentscheidung offen.

Dieser erste Auftrag demonstriert den Creator; permanente Bibliothek, Bearbeiten
bestehender Definitionen und Fuellen einer Projektkontur folgen im naechsten
abgegrenzten Auftrag nach Bibliotheks-/Einheitenentscheidung. Keine Zusage einer
vollstaendigen Bibliothek oder Dateimigration durch diesen Entwurf.
Abnahme: zwei Linien zeichnen, Zelle aendern, Wiederholung ansehen, letzte Linie
im Entwurf rueckgaengig, abbrechen: BIM-Modell und dessen Undo bleiben unveraendert.
Geometrie-/Grenztests, Typecheck/Build und praktische Browser-Abnahme.

#### Pruefung dieses Abgleichs

Guide Etappe 5, V07 und Quelltext abgeglichen. Reine Dokumentationsaenderung;
Diff-Pruefung, keine erneut ausgefuehrten Produktions-Tests oder Builds.

#### V07b Umsetzung

Lokaler Creator unter Tools, Linienentwurf, Zellmaße, eigene Undo-Liste,
gemeinsame querySnap-Abfrage und 3x3-SVG-Musterwiederholung implementiert.
Keine Bibliothekspersistenz, kein Upload und keine Anwendung auf Projektkonturen.
722 Tests, Typecheck, gezielter Lint und Build erfolgreich. Browser-Abnahme
wegen Browser-Sandbox-Startfehler offen. Nächster Auftrag: V07c Vertrag zur
Bibliothekspersistenz und Musteranwendung mit den offenen Nutzerentscheidungen.

#### V07c Bibliothek: Nutzerentscheidung vom 08.10.2026

Verbindlich: Die Musterbibliothek soll von Anfang an global und projektübergreifend
sein. Die frühere Frage projektgebunden versus global ist damit beantwortet.
Verbindlich: Modellmaß und Papiermaß sind in den Werkzeugeigenschaften bei
Schraffuren wählbar. Der Maßbezug gehört zur Anwendung, nicht zur Musterdefinition.
Verbindlich: Bearbeiten eines verwendeten Musters aktualisiert gemeinsam alle
Anwendungen dieses Musters. Uploadformat bleibt offen.

Technischer Vorschlag (noch keine Nutzerentscheidung): globale Bibliothek über
plattformneutralen Storage-Adapter; Projektdateien führen die tatsächlich
verwendeten Definitionen mit, sodass die Darstellung ohne globale Installation
reproduzierbar bleibt. IDs allein dürfen keine stille Musterersetzung bewirken.
Anwendungsdaten bleiben im Projekt; Wiederholung/Clipping sind abgeleitet.
Kein Speichersystem oder Projektformatwechsel vor dem begrenzten Migrationsauftrag.

V07c abgeschlossen als Vertrag; praktische Creator-Abnahme bleibt offen.

Technischer Vorschlag zur Synchronisation: stabile globale Muster-ID mit Revision;
Anwendungen referenzieren diese ID. Geöffnete Projekte übernehmen Änderungen über
eine gemeinsame validierte Aktion; geschlossene Dateien werden nicht heimlich
umgeschrieben. Synchronisation beim Öffnen, Offline-Konflikte und Bedeutung von
Undo für projektübergreifende Musteränderungen müssen vor diesem Ausbau geklärt
werden. Eingebettete Definitionen sichern reproduzierbare Offline-Darstellung.
Papiermaß benötigt einen expliziten Maßstab der Ansicht; Zoom allein ist kein
Planmaßstab. Das ist noch keine implementierte Synchronisationsfunktion.

Genau ein nächster Auftrag V07d: eine globale lokale Musterbibliothek mit
Storage-Adapter, validierten Definitionen/IDs/Namen, Liste mit Vorschauen und
Speichern eines Creator-Entwurfs implementieren. Laden nach Neustart prüfen;
keine Anwendung, Projektmigration, Synchronisation oder Upload in diesem Schritt.
Anwendungs-/Maßstabs- und Aktualisierungsregeln folgen als eigener Auftrag.


#### V07d Umsetzung - 09.10.2026

Globale lokale Bibliothek mit Storage-Adapter und Domain-Validierung umgesetzt.
Speichern mit stabiler neuer ID, Namen, Zellmaßen und lokalen Linien; Liste mit
Vorschauen und als neuen Entwurf laden. Neustart-Wiederladen durch frischen
Storage-Consumer getestet. Bibliothek gilt für Browserprofil/Origin über Projekte;
noch keine Geräte-Synchronisation oder Musteranwendung. Alte Daten werden bei
Lesefehlern nicht überschrieben; Schreibfehler lassen die Liste unverändert.
741 Tests, Typecheck, Lint/Build erfolgreich. Browser-Abnahme offen.
Nächster Auftrag V07e: Musteranwendungs-/Aktualisierungsvertrag am vorhandenen
Projektformat konkretisieren; offene Konflikt- und globale Undo-Regeln klären.

#### V07e Musteranwendungs- und Aktualisierungsvertrag - 09.10.2026

#### Geprüfter Bestand

PR221 (38b571e) mit erfolgreicher GitHub-CI nach Nutzerfreigabe zusammengeführt.
Produktionsschema 10 enthält noch keine Musterzuweisung an Hatch. Hatch besitzt
Kontur, Fill, Hintergrund, Konturfarbe und Ebene (domain/elements/hatch/model.ts).
previewHatch/commitHatch validieren am aktuellen Projektsnapshot und bieten einen
Commit/Undo-Schritt (application/hatches/actions.ts). PlanSceneRun zeichnet heute
die Fläche; project-file/load.ts migriert die älteren Formate. Die Musterbibliothek
v1 speichert Definitionen mit ID, Namen und Zellgeometrie, noch ohne Revisionen
oder globale Bearbeitung. Es existiert kein implementierter ModelView-/DrawingDocument-
Maßstabsvertrag; Bildschirmzoom ist Kamerazustand, kein Ausgabe-Maßstab.
Projekt-History speichert Projektsnapshots und hält bereits Ebenensichtbarkeit
außerhalb des Modell-Undo. Dieses Prinzip ist kein Beweis einer Muster-History.

#### Verbindliche Nutzerentscheidungen

- Bibliothek global und projektübergreifend; aktuell lokal pro Profil/Origin.
- Modellmaß und Papiermaß sind bei Schraffuren wählbar, nicht bei allen Werkzeugen.
- Bearbeiten einer Definition aktualisiert alle Anwendungen dieser Definition.
- Antwort vom 09.10.2026: beim Öffnen älterer Projekte aktuelle verfügbare Muster
  automatisch übernehmen; keine Bestätigungsfrage für reguläre neue Revisionen.
- Antwort vom 09.10.2026: Bibliothek besitzt eigene Undo/Redo-History. Projekt-Undo
  nimmt Zuweisung und Modellaktionen zurück, verändert niemals die globale Bibliothek.
- Uploadformat bleibt offen. Linienarten und Schraffurmuster bleiben getrennte Systeme.

#### Technische Entscheidungen für den schrittweisen Ausbau

**Definitionen und Referenzen:** Das nächste Projektformat erhält eine projektweite
Tabelle tatsächlich verwendeter Musterdefinitionen, referenziert über stabile ID.
Eine Schraffur enthält die Musterreferenz und Anwendungsparameter, keine weitere
Bauteilkopie und keine einzeln gespeicherten Wiederholungslinien. Die Tabelle
ermöglicht portable Darstellung ohne installierte Bibliothek und ein gemeinsames
Aktualisieren aller Referenzen. Bestehende Schema-10-Projekte behalten Vollflächen;
Migration ergänzt eine leere Tabelle, niemals automatisch ein Muster.

**Anwendung:** Maßbezug gehört zur Schraffur. Im Modellmaß bleiben Zellabstände in
Metern. Der Pattern-Anker ist ein expliziter Punkt in derselben 2D-Ebene wie die
Kontur; Translation bewegt ihn mit, Konturbearbeitung erzeugt ihn nicht laufend
neu. Initialer Anker kann der untere linke Kontur-Bounding-Box-Punkt sein. Diese
Vorgabe ist eine technische Initialisierung, keine neue Nutzer-Geste. Übernahme
per Doppel-Rechtsklick kopiert Muster-/Darstellungsvorgaben, keine ID, Kontur oder
positionsabhängigen Anker. Bestehende Fill-Farbe/Deckkraft steuern zunächst die
Musterstriche; Hintergrund und Kontur bleiben unabhängige bestehende Eigenschaften.

**Papiermaß:** Eine explizite positive Ausgabe-Skalenzahl S für 1:S muss vom
ModelView/DrawingDocument bzw. Layout-Kontext kommen; nicht von pixelsPerMetre
oder einem Zoomprozent. Papierlängen werden im Adapter in Meter umgerechnet:
Beispiel 2 mm bei 1:50 entsprechen 0,1 m Modellabstand. Die Definition bleibt in
lokalen Metern; Anwendungsparameter bestimmen die Papier-Zellgröße. Ohne gültigen
Maßstab ist eine Papiermaß-Aktion nicht zulässig. Der erste Pilot bietet nur
Modellmaß; Papiermaß bleibt als geforderte Fähigkeit offen und bekommt keinen
funktionslosen Auswahlpunkt. Kein Layouteditor oder Ersatz-Ansichtsmodell hierfür.

**Revisionen und Auflösung:** Vor der Bearbeitung verwendeter Definitionen wird
die globale Bibliothek versioniert um monotone Revisionen ergänzt (v1 -> Revision 1).
Die eingebettete Tabelle nennt die verwendete Revision. Regulär neuere verfügbare
Revisionen werden beim Öffnen automatisch validiert übernommen; alle Referenzen
im geöffneten Projekt verwenden dann denselben Stand. Kein implizites Schreiben
in geschlossene Projektdateien. Das Projekt wird als geändert markiert und erst
beim normalen Speichern dauerhaft aktualisiert. Fehlende Bibliothek oder dort
ältere Revision: eingebettete Definition beibehalten, kein Downgrade. Gleiche
ID/Revision mit anderem Inhalt ist ein Integritätskonflikt: keine stille Ersetzung,
Diagnose und vorhandene portable Darstellung erhalten. Fehler bei Validierung oder
Dateigrenzen dürfen keine teilweise aktualisierte Projekttabelle veröffentlichen.

**Getrennte Histories:** Globale Änderungen bekommen eine eigene Bibliotheks-History.
Bibliotheks-Undo veröffentlicht den früheren Inhalt als neue monotone Revision,
nicht als Zurücksetzen der Revisionsnummer. Geöffnete Projekte gleichen diese
Revision über dieselbe Application-Aktion ab. Projekt-Undo/Redo verändert die
Zuweisung und Kontur, aber darf eine bereits global aktualisierte Definition nicht
über alte Projektsnapshots zurückdrehen. Beim Wiederherstellen eines Snapshots
muss dieselbe zentrale Auflösung die verfügbaren Definitionen berücksichtigen.
Gleichzeitig laufende Vorschauen werden bei geänderter Basis verworfen. Keine
Zusicherung einer atomaren Transaktion über Browser-Tabs oder geschlossene Dateien;
Updates benötigen stabile Revisionen, erneute Validierung und sichtbare Fehler.
Diese globale Bearbeitung/History ist noch nicht implementiert.

**Abhängigkeiten:** Domain prüft Definition, Referenzintegrität und Anwendungswerte;
Application führt Zuweisen/Entfernen und später Revision-Abgleich aus. Interop
migriert Dateien und stellt Storage bereit. Rendering nutzt begrenzte SVG-Kacheln
und Kontur-Clipping; keine Allocation je sichtbarer Wiederholung. UI-Felder bleiben
in Werkzeugeigenschaften. Maus, Eigenschaften, Vorgabenübernahme und spätere
Text/AI/Voice-Adapter verwenden denselben typisierten Aktionsvertrag mit Projekt-ID,
Hatch-ID und gebundenem aktuellen Snapshot. Geometrie/Fanglogik bleibt gemeinsam.

#### Genau ein ausführbarer Folgeauftrag V07f

**Portabler Modellmaß-Pilot für vorhandene Schraffurkonturen.** Projektformat
inkrementell erweitern; tatsächliche verwendete Definitionen einmal pro Projekt
speichern, referenzierte IDs und Maßwerte validieren. Zuweisen/Entfernen über die
vorhandene snapshotgebundene Hatch-Application-Aktion in den Eigenschaften sowie
Vorgaben für neue Schraffuren und Doppel-Rechtsklick ergänzen. Pattern im Modellmaß
geklippt rendern, Fill/Hintergrund/Kontur erhalten; Translation/Undo/Dateirundlauf
mit gemeinsamem Anker prüfen. Katalogeinträge nur auswählen, nicht bearbeiten.

Abnahme: zwei Schraffuren mit gleicher Muster-ID, davon eine konkav, zuweisen;
zoomen, bewegen, Kontur ändern, rückgängig/wiederholen, speichern/öffnen. Frischer
Storage ohne Bibliothek muss die eingebettete Darstellung reproduzieren. Kein
Datenverlust bei älteren Projekten, ungültiger ID, beschädigter Definition oder
Speichergrenze. Dichte Wiederholung darf Modell-/DOM-Größe nicht vervielfachen.
Tests für Migration, Referenzen, Snapshots, Aktionsschutz, Undo und Renderableitung;
Typecheck, Lint, Build sowie praktische Sichtprüfung. Papiermaß, globale Bearbeitung,
Revision-Abgleich, globale History, Upload und Layout bleiben separate Folgeaufträge.

Dieser V07e-Auftrag ändert ausschließlich Dokumentation. Keine neuen Test-/Build-
Ergebnisse behauptet; die 741 Tests und CI gehören zum überprüften PR221-Commit.

#### V07f Umsetzung - 09.10.2026

Modellmaß-Zuweisung in Werkzeugeigenschaften/Inspector, gemeinsame Erstellung und
Doppel-Rechtsklick-Vorgaben, begrenzte SVG-Darstellung inklusive Vorschau umgesetzt.
Schema 11: eine Definitionstabelle pro Projekt, stabile Referenzen/Ursprung je Kontur;
strikte Migration 1–10. Bewegung nimmt Ursprung mit, Konturbearbeitung behält ihn.
746 Tests, Typecheck, Lint/Build erfolgreich; Browser-Sichtprüfung wegen Sandboxfehler
offen. Globale Bibliotheksbearbeitung/-History, Revision-Synchronisation und Papiermaß
bleiben offen. Nächster Auftrag V07g: Revisions-/Bibliotheks-History-Kern und zentrale
Auflösung als getestete Domain-/Application-Aktionen, vor UI-/Tab-Synchronisation.

#### V07g Umsetzung - 09.10.2026

Bibliothek v2 mit monotonem Revisionszähler, verlustfreies Lesen von v1 und getrennte
sitzungsbezogene Bibliotheks-History umgesetzt. Bearbeiten prüft ID, Zielrevision und
Speichertoken; Undo/Redo veröffentlicht neuen Revisionsstand. 20 Schritte und vier
Millionen serialisierte Zeichen begrenzen die History. Zentrale Projektauflösung
übernimmt neuere Definitionen gemeinsam, erhält fehlende/ältere und meldet gleiche
Revision mit abweichendem Inhalt. Speicherfehler und veraltete Aktionen schreiben
keinen neuen Aktionszustand. Keine atomare Mehrtab-Sicherheit zugesichert.

753 Tests, Typecheck, Build erfolgreich; Lint ohne Fehler mit sechs bekannten
Warnungen. Projektformat 11 besitzt noch keine persistierten Revisionen: Auflösung
verwendet expliziten Kontext und ist noch nicht automatisch beim Laden/Undo aktiv.
Nächster begrenzter Auftrag V07h: portabler Revisionskontext mit strikter Migration
und gemeinsamer Auflösung beim Öffnen/Wiederherstellen. Globale Bearbeitungs-UI,
Papiermaß, Upload und Tab-Synchronisation bleiben nachgelagert.

#### V07h Umsetzung - 09.10.2026

Projektformat 12 hält bekannte Revisionen direkt in der einmaligen Mustertabelle.
Altdateien 1–11 behalten unbekannte Herkunft, ohne erfundene Revisionsnummer.
Projektöffnung/-übernahme und Undo/Redo verwenden den zentralen Resolver. Der Browser-
Adapter liest Storage vor Dispatch; Domain/Reducer bleiben frei von Speicherzugriffen.
Keine Bibliotheksschreibvorgänge und keine zusätzlichen Modell-Undo-Schritte. Fehlende
Bibliothek erhält portable Inhalte; gleichversionige Konflikte werden gemeldet.
Wiederherstellen desselben Projekts erhält dessen neueren bekannten Musterstand auch
bei inzwischen fehlender Bibliothek. 758 Tests sowie Typecheck und Build bestanden.

Abnahme: Musterschraffur speichern/öffnen; Erscheinungsbild ändern, Undo/Redo und
erneuter Dateirundlauf. Neue globale Versionen sind noch nicht über die UI bearbeitbar.
Genau ein Folgeauftrag V07i: Bearbeiten und eigene Bibliotheks-History im vorhandenen
FloatingPanel anbinden, aktives Projekt ohne Modell-History-Schritt zentral auflösen.
Papiermaß, Upload und vollständige Mehrtab-Synchronisation bleiben getrennte Schritte.

#### V07i Umsetzung - 09.10.2026

Muster bearbeiten mit stabiler ID und gebundener Ausgangsrevision, eigene Bibliotheks-
Undo/Redo-Pfeile und reversible Neuanlage im vorhandenen FloatingPanel umgesetzt.
Entwurfslinien sind einzeln entfernbar. Kopie/Neuer Entwurf erzeugen neue Identität;
Speichern eines gerade angelegten Musters bearbeitet danach dieses. Fenster schließen
behält History; Neu laden setzt sie zurück und erhält den unveröffentlichten Entwurf.
Externe Änderungen erzwingen Neu laden; ein veralteter Zielentwurf bleibt gesperrt
durch den Revisionsschutz, bis das aktuelle Muster bewusst wieder geöffnet wird.

Gemeinsame Storage-Ereignisse aktualisieren das aktive Projekt ohne Modell-History-
Schritt. Past/Future bleiben erhalten; tatsächliche Basisänderung beendet direkte
Vorschau. Werkzeugvorgaben folgen dem aufgelösten Projekt-/Bibliotheksstand. Fehlende
oder ältere Definitionen erhalten portable Inhalte; Konflikte werden angezeigt.
Geschlossene Dateien werden nicht geschrieben; Abgleich erfolgt beim Öffnen.
Atomare parallele Tab-Schreibvorgänge und Bibliothekslöschung bleiben ausstehend.

765 Tests, Typecheck, Build und Lint ohne Fehler (sechs bekannte Warnungen). Browser-
Abnahme wegen Sandbox-Kernelstartfehler offen. Abnahme: zwei Schraffuren zuweisen,
Muster bearbeiten, speichern, beide prüfen; Bibliotheks-Undo/Redo und Projekt-Undo
getrennt testen, Fenster schließen/öffnen, Kopie und Entwurfslinien entfernen.
Genau ein Folgeauftrag V07j: Papiermaß-/Ansichtsmaßstab-Vertrag anhand Code/Architektur
prüfen und einen begrenzten Umsetzungspiloten planen. Keine Zoom-basierte Ersatzregel.
Upload wartet weiterhin auf die Nutzerentscheidung zum konkreten Austauschformat.


Erledigte (D04–D06, D08–D12, D14–D20) und historische Kapseln dieses Abschnitts stehen unverändert in `docs/archiv/REGISTER_ARCHIV.md`.

## AUD14 – verbindlicher Architektur-/Leistungsauftrag vom 14.10.2026

Quelle: Nutzerfreigabe 14.10.2026, 21:01 Europe/Berlin: „ich möchte dass du Codex anweist, sich jedem dieser Punkte schritt für schritt und zwar sofort anzunehmen.“
Prüfbezug: Review PR281–317 / main c081040d5fb7a8833ac8493bfd0ae669ef617e1e. Offener PR318 enthält Z-Maus-/Präzisionsanbindung und ist vor jedem Eingriff abzugleichen. Spätere Änderungen prüfen, Befunde nicht blind wiederholen.
Verbindliche aktive Reihenfolge ausschließlich im Masterplan §9. Alle sieben Punkte sind zur Diagnose, begrenzten Umsetzung und Prüfung freigegeben; genau einer wird aktiv bearbeitet. Historische Fortsetzungsprompts werden dadurch ersetzt. Nach erfolgreichem Abschluss unmittelbar zum nächsten offenen Punkt weitergehen. Keine weiteren Featureaufträge vor Abschluss dieses Blocks. Kein Punkt wird durch bloßen PR-Merge, einen isolierten Mikrobenchmark oder eine unbelegte Aussage „optimiert“ geschlossen.

### AUD14-01 – Projektzulässigkeit und Recovery-Gesamtbudget
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): erfüllt – PR319 (aggregiertes Pixelbudget an Import/Commit/Recovery, Übergangsvertrag); echte Quota nur simuliert, geführt unter AUD14-06.
Früherer Status: begrenzt implementiert und fokussiert geprüft; PR-Abnahme offen, P0. Nachweis/Übergangsvertrag am Dateiende. Bezug: A03/A10, K02/K03, R26-01/02, RC07.
Befund: portables Projektlimit 128 MiB; Einzelbild maximal 16.000.000 Pixel; Recovery zusätzlich 128.000.000 Gesamtpixel. validateProject hat kein entsprechendes aggregiertes Pixelbudget. Assetvorbereitung zählt logische Assets, Restore-Budget zählt eindeutige Blobpayloads. Neun unterschiedliche 4.000×4.000-Pläne können unter der Dateigrenze liegen und dennoch das Recovery-Pixelbudget überschreiten. Dies war statisch festgestellt, kein vollständiger neuer Browsernachweis.
Auftrag: Grenzfall mit echten ausreichend komprimierten Bildern reproduzieren. Gemeinsamen Vertrag für zulässige Modellzustände/Dateiöffnung/Import/Commit/Export/Recovery definieren und implementieren. Logische Links vs. eindeutige Payloads vs. dekodierter Rasterbedarf explizit unterscheiden; Duplikate dürfen keinen unbemerkten Budgetwechsel bewirken. Raster-/RAM-Grenzen nicht durch blindes Erhöhen umgehen. Bereits vorhandene überbudgetierte Daten les-/exportierbar und letzte gültige Sicherung geschützt halten; Migration/Überschreitung verständlich melden. Wenn die endgültige Ressourcenpolitik eine fehlende Nutzerentscheidung verlangt, erst Reproduktion, gemessene Optionen und sicher überprüfbaren Lösungsvorschlag erstellen.
Abnahme: unter/an/über Byte- und Pixelgrenzen, neun große unterschiedliche Bilder, gleiche Payload mit mehreren IDs/Links, Unicode, Migration, manuelle/automatische Sicherung, Reload/Wiederaufnahme, Fehler/Abbruch/Quota und Vorgängererhalt. Kein offen angenommener Projektzustand darf ohne deutlich dokumentierten Übergangsvertrag später unerwartet unsicherbar sein.

### AUD14-02 – Änderungsvergleich ohne gesamte Bildserialisierung
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): erfüllt – PR320 (kein Gesamt-JSON mehr in Translation/Schraffur-No-op), danach PR440–445; keine Restblocker.
Früherer Status: begrenzt implementiert und geprüft am 15.10.2026, neue PR-Abnahme offen, P1. Bezug: A03/A04, K02/K03.
Code: application/selection/storey-translation.ts, application/selection/z-translation.ts, domain/project/prepared-translation.ts; zusätzlich application/hatches/actions.ts mit vollständigem JSON-No-op-Vergleich.
Befund: vollständige JSON-Fingerabdrücke/Bestätigungsvergleiche enthalten unveränderte Bilder. Geschossübergreifende XY-Vorbereitung prüft die Gesamtbasis zusätzlich pro beteiligtem Geschoss. Der Zeigerpfad der vorbereiteten Gruppenbewegung materialisiert bereits nicht das Gesamtprojekt; diese Verbesserung erhalten.
Auftrag: gemeinsame sichere Snapshot-/Revisions-/Ownership-Grenze und vorhandenen strukturierten Modellvergleich nutzen oder begrenzt erweitern. Identität allein ersetzt nicht den bestehenden Schutz gegen mutierte öffentliche Eingaben. Kein Hash des gesamten Projekts bei jeder Bewegung als Ersatz. Unveränderte Payloads/Geometrie teilen; keine duplizierte Implementierung für Maus/Text/Sprache.
Abnahme: Einzelwand sowie 2/5 Geschosse, große Bilder mit unveränderter Auswahlgröße, Vorbereitung/Pointer/Commit getrennt; stale/mutierte Basis, No-op, externe/interne Anschlüsse, Fenster einmal mitnehmen, ein Undo/Redo und Datei-/Recoverygleichheit. Messung und Instrumentierung belegen entfernte Payloadserialisierung; Integrität bleibt erhalten.

### AUD14-03 – 3D-Ressourcen lokal aktualisieren
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): teilweise – Ressourcen- und Patch-Reuse belegt (PR385/386, PR404–411); offen: Native-/GPU-/Dauerframe-Gate, Kaltaufbau/Partitionswechsel, Vollupload bei Topologiewechsel, Kontextverlust nicht in CI.
Früherer Status 21.10.2026: stabile Ressourcen, Patchuploads und Fensterbasis bis PR406 integriert; kalte Vorbereitung separat vermessen (Nachweis unten). Pufferpackung im Folgebranch perf/direct-solid-packing ohne neue Cache-Schicht reduziert und bytegleich geprüft; Gebäudeaufbau und erste/gewechselte Partition bleiben Kostenblöcke; Native-/Frame-Gates offen, P1. Bezug: A02/A04/A05.
Code: rendering/viewport/selection-move-preview.ts, rendering/viewport/solid-renderer.ts, components/cad/BimSolidView.tsx.
Befund: vorbereitete Geometriepatches werden wieder zu Gesamtflächen komponiert. Neue Solididentität oder andere Wandauswahl führt im Renderer zu vollständiger Ressourcenentsorgung/-erstellung, Shaderkompilierung, Dreieckspackung und GPU-Upload. Reine Kamerabewegung verwendet Ressourcen bereits weiter.
Auftrag: vorhandenen Renderer inkrementell weiterentwickeln: stabile Programmlaufzeit, unveränderte Geometriepuffer wiederverwenden; Auswahl und betroffene Vorschauflächen separat bzw. begrenzt aktualisieren. Kein zusätzlicher autoritativer Meshbestand, kein pauschaler Rendererwechsel. Verdeckung, Fenster, Präzision großer Koordinaten, DPR, Verlust/Wiederherstellung des WebGL-Kontexts erhalten.
Abnahme: Auswahlwechsel und Pointervorschau mit fest kleiner Auswahl bei wachsendem Restgebäude; Ressourcen-/Uploadzähler und CPU-/Framezeiten; korrekte stehende Nachbarn, Fenster-Hitflächen, Umrandung, Abbruch und Vorschau-Commit-Vergleich.

### AUD14-04 – Validierung, Ansichtskontext und verbleibende Vorschauen
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): teilweise – Ansichtskontext und Validierung ohne Wiederholung erfüllt (PR440–445, PR463/464, PR472); offen: Wand x/y/axis (Nutzer-Zurückstellung 24.10.2026), restlicher Fangindex-Neuaufbau, Frame-/Native-Gates.
Früherer Status 24.10.2026: teilweise umgesetzt bis main PR438. Primitive-Cache nach Browservergleich geparkt: Änderung schneller, Vollinvalidierung langsamer;1536 Queries exakt. Produktion unverändert. Wand-x/y/axis-Rest gemäß §9 messen. Fangindexneuaufbau, Frame-/Native-/Speicher-Gates bleiben offen.
Code: domain/project/schema.ts, lib/bim/history.ts, application/storeys/working-storey.ts, lib/bim/geometry.ts, application/direct-edit/controller.ts, components/cad/BimSolidView.tsx.
Befund: vollständige Modellvalidierung kopiert Struktur und leitet Anschlussgeometrie für alle Geschosse ab. Aktionen und History prüfen teilweise mehrfach; Ansichtsschalter erzeugen eine neue Gesamtprojektidentität und entwerten nach dieser Identität gecachte unveränderte Gebäudedarstellung. Direkte Fenster-/Punkt-/Achsenbearbeitungen können weiterhin vollständige Projektvorschauen erzeugen. Schraffurvalidierung prüft Muster je Schraffur und Abbild.
Auftrag: zunächst Aufruf-/Kopier-/Geometriearbeit nachweisen; gemeinsam begrenzen. Dateieingang, untrusted öffentliche Grenzen und finaler Commit bleiben fachlich vollständig abgesichert. Modellrevision von bloßem Ansichtskontext sauber trennen, immutable Daten/Indexe teilen und Geometrie nicht nur wegen Geschosswahl neu aufbauen. Verbleibende direkte 3D-Verbraucher auf gemeinsame vorbereitete Vorschauverträge anschließen, keine eigene Werkzeug-History/Fang-/Präzisionslogik. Schraffuren×Abbilder und Wand×Fenster-Scans gezielt prüfen; nicht auf Verdacht ganze Schichten ersetzen.
Abnahme: Geschosswechsel ohne unnötige Gebäudeableitung; Fensterbewegung/Punkt-/Achsenaktion in großem Mehrgeschossprojekt; Aufrufzahlen, kalte/warme Läufe, Commit/Undo, veraltete Aktionen, ungültige Daten und alle bestehenden Fachregeln. Property- und Text-/Sprachpfade verwenden dieselben Aktionen.

### AUD14-05 – Lokaler räumlicher Fang und sichere Abhängigkeitsmenge
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): teilweise – lokale Ursprungs-/Tiefen-/Fremdendpunktsuche indiziert (PR344–346, PR474), Abhängigkeitsmenge belegt (door-scopes, PR391–400); offen: Restkosten großer Gruppen neu messen, Kamerawechsel-Vorbereitung, Einzelbelege Radiusrand/große Koordinaten/Keller/Höhenversatz.
Früherer Status: offen, P1. Bezug: A04/A05, Fang-/Dichteanforderungen.
Code: rendering/viewport/movement-origin.ts, rendering/viewport/wall-preview-context.ts, domain/project/prepared-translation.ts, application/selection/z-translation.ts.
Befund: createMovementOriginQuery berechnet pro Cursorabfrage Entfernung zu allen vorbereiteten projizierten Gebäudeecken; Radiusfilter folgt danach. Keine globalen Paarvergleiche, aber globale lineare Quellensuche. Konservative Anschluss-Closure kann eine große verbundene Gruppe umfassen.
Auftrag: vorhandene räumliche Indexinfrastruktur für screen-/kameraabhängige lokale Kandidatensuche nutzen, Kamera/Sichtbarkeit/Höhe korrekt invalidieren. Exakte Rangfolge, CSS-Radius und Verdeckung erhalten. Große Ketten/T-Netze vermessen; nur eine fachlich nachweislich vollständige kleinere Closure/reusable Ableitung wählen. Stehende Anschlussnachbarn niemals ignorieren.
Abnahme: Ergebnisvergleich gegen bisherigen Pfad, obere/untere Ecken, EG/OG/Keller, Höhenversatz, verdeckte/ausgeblendete Punkte, Radiusrand, große Koordinaten, Kamerawechsel, Shift und Dichtefälle. Kleine lokale Treffermenge bei wachsendem Gesamtmodell messen; Vergleich auch an zusammenhängenden Wandnetzen.

### AUD14-06 – Langzeit-Speicher und Recovery-Aufbewahrung
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): teilweise – Aufbewahrung/Bereinigung, Slots, CAS, Transaktionsabbruch, Vorgängerschutz umgesetzt (PR347–361, PR384, PR461, PR475/476); offen (Umgebung): echte Quota, echte Mehr-Tab-Fälle, Lauf ≥ 2 h, Prozess-/GPU-Spitzen.
Früherer Status: offen, P1; P0 wenn reproduzierter Sicherungsverlust. Bezug: A10, K02/K03, R26-01/02, RC07.
Befund: V2 hat bisher keine Bereinigung unreferenzierter alter Payloads; V1-Migrationsoriginale bleiben erhalten. History bis 100 Stände und WeakMap-Caches können Daten durch lebende Modellhandles halten. Kein nachgewiesenes Speicherleck; Bildhandles teilen unveränderte Payloads, 100 Undo-Stände sind nicht automatisch 100 volle Bildkopien.
Auftrag: Langsitzungen mit wechselnden Bildern, 1/10/50/100 History-Ständen, Kamera/Ansichten und Reload profilieren; JS-Heap-Stichprobe, Peak-/Prozessspeicher, dekodierte Raster und GPU getrennt benennen. Explizite Aufbewahrungs-/Bereinigungsstrategie implementieren, soweit Messung und Recoveryvertrag sie tragen. Referenzen aller gültigen current/previous-Heads, anderer Projekte, Migrationsoriginale und konkurrierender Schreiber berücksichtigen; keine ungeschützte Blob-Löschung. Sichere Quota-/Retry-/Abbruchmeldungen, letzter gültiger Stand erhalten. Private Testdatenbanken statt Nutzerdaten löschen.
Abnahme: Langlauf/Restart, Bildaustausch/-entfernung, Undo/Redo, mehrere Projekt-Slots/Tabs, CAS-Konflikt, Quota, Abbruch an Transaktionsgrenzen, beschädigter aktueller Stand mit gültigem Vorgänger und migrationseigene Rückfallwege.

### AUD14-07 – Codequalität, aktueller Status und Gesamt-Abnahme
Status 27.10.2026 (Abgleich, docs/AUD14_ABGLEICH.md): teilweise – Schulprofil-Lauf s/l/x auf main bestanden (27.10.2026); Umlaute (mit Kodierungsprüfung), Testliste und §9-Tabelle mit PR479 behoben; Schullauf mit Z, IFC-Export, Inhaltsvergleich und Kalt/Warm (PR480); offen: Native-/Peak-Speicher, Browserprozess-Neustart, weitere Browser/Hardware.
Früherer Status: offen, P2 / Abschlussgate. Bezug: A01/A11/A12 und zentraler Pflegevertrag.
Befund: widersprüchliche historische „ein Geschoss“-/PR-/Weiterauftragsangaben im Masterplan; beschädigte UTF-8-Umlaute in Laufzeitmeldungen (pattern-resolution, neue Z-Aktion); CadWorkspace etwa 1.736 Zeilen mit wachsender Koordination. Länge allein ist kein Architekturfehler. Gemeinsame XY/Z-Vorbereitung wiederholt Teile von Freeze-/Anschlussgruppenlogik.
Auftrag: aktuelle Statusübersicht/§9 als eindeutig maßgeblich pflegen, historische Quellen/Anforderungen erhalten und als solche markieren. Laufzeittexte ohne Verhaltensänderung korrigieren; relevante UI-Fehlermeldungen prüfen. Gemeinsame Infrastruktur/Orchestrierung fokussiert kapseln, Fachmodell bleibt Application/Domain; keine reine Zeilenzahl-Refaktorierung. Noch fehlende Fachfunktionen weiter offen lassen.
Gesamtabnahme: repräsentatives Schulprofil mit fünf Geschossen (ca. 1.000 m² je Geschoss), vielen vorhandenen BIM-Elementen/Eck-/T-Verbindungen/Fenstern, Schraffuren/Polygonpunkten, mehreren Abbildern und bis zu 20 Referenzplänen als Richtwert. Geometrieschwere und bildschwere Fälle getrennt/kombiniert; 128-MiB-Dateivertrag beachten. Öffnen, Geschosswechsel, Auswahl, XY/Z-Vorschau und Commit, Undo/Redo, Export, Autosave/Snapshot/Reload/Wiederaufnahme. Wiederholungen, kalte/warme Caches, Hardware/Browser, Median/angebenbare Verteilung, Task-/Framepausen, Speicher und vollständige Inhalt-/Geometrievergleiche dokumentieren. Bisheriger ~102-MiB-Test mit 10.000 Linien/12 PNGs ist kein Ersatz für einen schweren BIM-Nachweis. Reale Archicad-Datei erst bei unterstütztem Import; fehlende Raum-/Decken-/Dachobjekte nicht vortäuschen.
Abschluss: alle sieben IDs mit Beleg/PR/Commit als erfüllt oder konkret verbleibender Blocker ausgewiesen; danach neuer Architekturreview. Keine pauschale Garantie für alle großen Gebäude oder Dateigrößen aus einzelnen Messläufen ableiten.

Die datierten AUD14-Nachweise (14.–27.10.2026) stehen unverändert in `docs/archiv/REGISTER_ARCHIV.md`; aktueller AUD14-Stand: `docs/STATUS_ANFORDERUNGEN.md`.
