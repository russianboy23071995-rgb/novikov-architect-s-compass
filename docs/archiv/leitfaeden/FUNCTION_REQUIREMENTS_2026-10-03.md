> **Zentrale Dokumentation seit 10.10.2026:** [NOVIKOV_MASTERPLAN.md](NOVIKOV_MASTERPLAN.md) enthält Mission, aktuellen Architekturvertrag, bestätigten Stand und genau einen nächsten Auftrag. [NOVIKOV_REQUIREMENTS_REGISTER.md](NOVIKOV_REQUIREMENTS_REGISTER.md) erhält detaillierte Anforderungen, Altkennungen und Quellen. Diese Datei bleibt als historische Detail-/Nachweisquelle erhalten; alte Status-, Schema- und Folgeauftragsformulierungen sind keine aktuelle Reihenfolge. Neue Anforderungen/Entscheidungen/Status in den zentralen Dateien pflegen. Bei Konflikten gelten die dort festgehaltenen neueren Nutzerentscheidungen.

# Funktionsabgleich N01–N60 — 03.10.2026

## Fortschreibung vom 08.10.2026

Die erneut hochgeladene DOCX wurde vollständig als
[Textquelle](docs/archiv/planung/requirements-FUNKTIONEN_2026-10-08_SOURCE.md) erfasst.
Die Schlussabsätze sind in der
[Entwicklungsabstimmung V01–V09](docs/archiv/planung/planning-DEVELOPMENT_ALIGNMENT_2026-10-08.md)
zugeordnet. N01–N60 bleiben erhalten; ihre historischen Statusangaben unten
sind kein aktueller Implementierungsnachweis. Aktueller Code, Entwicklungsplan
und verifizierte PR-Nachweise bestimmen den Fortschritt. Die neue Reihenfolge
berücksichtigt große Dateien, den implementierten Vorschaupiloten und PR179.

## Quellen, Stand und Belegqualität

Nutzerauftrag: reine Dokumentation und Planung. Quelle für N01–N60 ist der unverändert abgelegte [Arbeitsentwurf](NOVIKOV_FUNKTIONSARCHITEKTUR_2026-10-03.md). Die dort genannte fünfseitige „FUNKTIONEN 03.10.2026.pdf“ wurde nicht separat bereitgestellt/gelesen; Seitenverweise und die Vollständigkeit gegenüber dem PDF-Original sind damit nicht unabhängig geprüft. Die 60 Einträge des Entwurfs sind vollständig zugeordnet.

Maßgeblich: [ARCHITECTURE.md](ARCHITECTURE.md), ergänzend [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md) und frühere Gesprächswünsche. Guide-F01–F29 sind andere Kennungen als historische Roadmap-F01–F14. Der neue Entwurf erweitert den Umfang, ersetzt keine älteren Anforderungen pauschal.

Ausgangszweig: feat/direct-edit-shared-snap, HEAD 3bbe2dd8dd3526c66bfa2cdb8633da3e7ead6770, sauberer Arbeitsbaum. Dokumentationszweig: docs/function-architecture-2026-10-03. Seit Review-main dd3e358e3856e4ab4224815b5d959252f9938b6b liegen zwei Commits vor:

| Stand            | Geprüfte Änderung                                                                                            | Nachweis / Grenze                                                                                                                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ef3241d / PR #27 | Zentrale numerische Kompatibilität; Ortho-Endpunkte/Guides/Schnittpunkte/Raster behalten Originalkoordinaten | geometry/tolerances/model.ts; engine.test.ts: 0.3 gegenüber 0.1+0.2, beide Achsen, große Offsets, Zoom, echte Abweichungen, veraltete Quellen. Kein allgemeines Zusammenlegen von Geometrie.                               |
| 3bbe2dd / PR #28 | Gemeinsames Snapping in Direct Edit, Quellenausschluss, gleicher Resolver für Vorschau/Klick                 | application/direct-edit/snapping.ts und controller.test.ts, BimPlan.tsx. Eigene Quellen ausgeschlossen; Fenster zusätzlich Host; feste Achsen vor Shift. Seitliche Führungen werden noch nicht mit Editachsen geschnitten. |

149 vorhandene Tests heute erneut bestanden, einschließlich Toleranzregressionen, Direct Edit, Stage-1-Workflow, JSON und IFC. Log: outputs/function-architecture-tests.log außerhalb des Repositories. Build/TypeScript/Lint und Browserabnahme von PR #28 sind historische Nachweise des unveränderten Codes, heute nicht wiederholt. Archicad-Import ist früherer Nutzernachweis. Keine heutige Mikrofon-, Layout-, PDF- oder 3D-Exportabnahme. Diese Dokumentation ändert kein CAD-Verhalten.

## Modulschlüssel und Status

**V** = vorhanden nur im ausdrücklich genannten Umfang; **T** = teilweise; **O** = offen. „Ziel“ benennt Verantwortung, keine existierende Implementierung. Maßgebliche vorhandene Dateien:

- **M**: src/lib/bim/model.ts (Schema 1, ein storey, Wand/Fenster/Linie), history.ts, workflow.test.ts.
- **E**: src/application/direct-edit/{controller,snapping}.ts und src/lib/bim/{direct-edit,transforms}.ts, zugehörige Tests.
- **S**: src/constraints/snapping/engine.ts, constraints/inference/hover-reference.ts, application/snapping/project-references.ts, geometry/{projections/direction,tolerances/model}.ts; engine.test.ts.
- **Vw**: src/components/cad/{BimPlan,BimSolidView,CadViewport}.tsx, rendering/viewport/plan-camera.ts, lib/bim/{geometry,picking}.ts.
- **UI**: src/components/cad/{CadWorkspace,DemandMenu,BimInspector,LineControls,ProjectNavigator,TopToolbar}.tsx; cad-types.ts, demand-menu.ts.
- **A**: src/lib/bim/{commands,voice}.ts, components/cad/AiCommandBar.tsx, commands.test.ts und voice.test.ts.
- **IO**: src/lib/bim/{history,ifc}.ts samt Tests. Noch Übergangsorte; keine umfassende Migration nötig.

## Vollständige Zuordnung

„Früher“ bezeichnet Guide-F-Kennungen oder ausdrücklich benannte Gesprächsanforderungen. „Neu“ heißt Ergänzung ohne exakte alte F-Entsprechung, nicht Verdrängung.

| ID  | Wunsch / heutiger Stand                                                                      | Zuständigkeit jetzt → Ziel                              | Früher                                           | Konkrete Abhängigkeiten / fehlender Nachweis                                                                     |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| N01 | T: ein validiertes Modell für Wand/Fenster/Linie; keine komplexen Körper                     | M, E → domain/project, geometry/solids                  | Architekturvertrag; Stage 1                      | Neue Elementverträge, robuste Geometrie, Migration; keine Leistungszusage für Großprojekte                       |
| N02 | T: IFC-Wand/Fenster und Projekt-JSON; PDF/DXF/separater 3D-Export fehlen                     | IO → interop/ifc, pdf, dxf, 3d                          | Guide-F03; Gespräch IFC                          | N05/N59 für Pläne, N36 für Bericht; 3D-Format und DXF-Inhalte offen                                              |
| N03 | T: 2D-Linienstile vorhanden; keine allgemeinen 2D/3D-Overrides/Schraffuren                   | UI, Vw → rendering/styles, domain/views                 | Guide-F17/F23/F24                                | N16/N39/N40, Trennung Material vs Darstellung und Dokument-Scope                                                 |
| N04 | T: 2D-Zoom px/m; kein gespeicherter Ausgabemaßstab/Schnitt                                   | Vw → ModelView, DrawingDocument                         | Guide-F10                                        | N05/N57; Modellmetres, Bildschirmzoom, Papiermaßstab getrennt                                                    |
| N05 | O: keine Schnitt-/Ansichtserzeugung                                                          | Ziel domain/views, geometry/projections, rendering      | Gespräch gemeinsame Ansichten; neu konkretisiert | N21/N47 für erweiterte Geometrie; Feature-ID-Zuordnung, Schnittdefinition                                        |
| N06 | O: keine bearbeitbaren Ableitungsdokumente                                                   | Ziel domain/documents, application/document-actions     | Neu; Guide-F23/F24 als Ergänzungen               | N05/N57, Annotation-Scope, Modus Modellaktion vs Dekoration                                                      |
| N07 | O: 3D-Auswahl vorhanden, kein räumlicher Fang/Arbeitsebenen-Edit                             | Vw, S → geometry/Point3/Ray/Plane, constraints          | Guide-F14; F13_HILFLINIENSYSTEM                  | Explizite Arbeitsebene, Bildschirmabstand, N29 und Capability-Kontext                                            |
| N08 | T: Endpunkte/Ecken, Raster, 0,4-s-Hover, vier Referenzen, Flucht/Lot/45°, HV-Guide-Schnitt   | S, E, Vw → gemeinsame constraints                       | Guide-F14; Gespräch Ring/Mehrfachreferenz        | Rekursive Kandidatenabfragen beseitigen; Mittelpunkt, echte Segmentschnitte, allgemeine Guides, Hysterese fehlen |
| N09 | V: bewegliches Elementmenü für Wand/Fenster/Linie                                            | UI/DemandMenu, E → UI plus application capabilities     | Guide-F05/F08; C03                               | Neue Typen nur mit geprüften Aktionen; Menüposition und Tastatur erhalten                                        |
| N10 | T: Wand/Linie frei, Fenster entlang Host verschiebbar                                        | E → application/actions                                 | Guide-F07                                        | Neue Typen/N29 benötigen Capability- und Kontextverträge; kein 3D-Move bisher                                    |
| N11 | T: vorhandene Wandenden/Linienvertices verschieben; Einfügen fehlt                           | E, M → application/topology                             | Guide-F06                                        | N08, stabile Feature-Bezüge; gerade Wand nicht beliebig knicken                                                  |
| N12 | T: Polylinie zeichnen; nachträgliches Knicken/Vertex-Einfügen fehlt                          | M, UI → application/topology, geometry                  | Guide-F15/F16                                    | N11, line→polyline-Regel, Nullsegmente und Selbstschnitte behandeln                                              |
| N13 | O: kein Versetzen ganzer Polygonkante; Punktstrecken ist etwas anderes                       | E → geometry/offset, application/edge-edit              | Guide-F09                                        | Gültige Polygonkontur, N08/N39, Nachbarkanten/Aussparungen                                                       |
| N14 | O: keine gemerkte letzte kompatible Menüaktion                                               | Ziel application/capabilities, UI/preferences           | Neu gegenüber Guide-F05                          | N09/N11; nur Modus vorwählen, keine automatische Modelländerung                                                  |
| N15 | T: untere px/m-Leiste und Meterbalken vorhanden                                              | Vw/CadViewport → UI/view-scale                          | Guide-F10                                        | N04; Ausgabe 1:n gesondert, keine Modellskalierung                                                               |
| N16 | O: kein Layer/layerId im Schema                                                              | M → domain/layers, application/layers                   | Guide-F25/F26/F27                                | Migration aller vorhandenen Typen; künftige Annotationen und Möbel einbeziehen                                   |
| N17 | O: keine Layer-Sichtbarkeit, Grid-Schalter ist kein Ebenenfilter                             | Ziel application/visibility, ModelView/ViewOverrides    | Guide-F28/F29                                    | N16; Filter gemeinsam für Rendering/Picking/Snap, Exportumfang getrennt                                          |
| N18 | T: begrenzte deutsche Maß-/Zentrierbefehle, Vorschau/staler Kontext; kein freier AI-Parser   | A, E → ai/commands, voice, context                      | Guide-F12; C02; stabile Auswahl aus Gespräch     | Für jede neue geprüfte Aktion typisierter Adaptervertrag; Transkriptqualität separat                             |
| N19 | O: Erstellen der genannten Bauteile per Sprache/Text fehlt; Maßänderung vorhanden            | A → application creation actions, domain                | Gespräch BIM/AI; neu konkretisiert               | N18 und jeweils vorhandener Typ/Host/Geschoss, kein erfundener Zieldatensatz                                     |
| N20 | O: keine gespeicherten Maßketten/Dimension-Aktionen                                          | Ziel application/dimensions, ai adapters                | Neu                                              | N46 zuerst, dann geprüfte Intents/Feature-Kontext                                                                |
| N21 | O: nur ein Geschoss mit ID, kein freies Anlegen/Höhen                                        | M, UI/Navigator → domain/storeys                        | Gespräch mehrere Geschosse                       | Migration Schema 1, Namen/Höhen/Bezüge, N16; 2D/3D/IFC-Rundlauf                                                  |
| N22 | O: keine HeightBinding, keine Stützen                                                        | M → domain/height-binding                               | Gespräch Geschosse/Höhen                         | N21, fester vs gebundener Modus, atomare Prüfung abhängiger Öffnungen                                            |
| N23 | T: Deutsch/Englisch gemischt; deutscher Parser vorhanden                                     | UI, A → gemeinsame Texte/Units-Adapter                  | Gespräch deutsche Bedienung; neu explizit        | Lokalisierung aller UI-/Fehlermeldungen; nicht mit TypeScript als Programmiersprache verwechseln                 |
| N24 | V: Modellmeter, finite Maße; Parser/Teile der UI unterstützen Komma                          | M, A, LineControls → Units                              | Stage 1; Guide-F10/F12                           | Alle neuen Eingaben/Importe normieren; Stift-mm/Papiermaße bleiben Darstellungseinheiten                         |
| N25 | O: keine Skalier-/PDF-Kalibrieraktion                                                        | Ziel application/Scale2DSelection, interop/pdf          | Guide-F11/F12/F13, neue Einschränkung            | N16/N08, echte 2D-/PDF-Typen; Application-Guard vor Vorschau/Commit, BIM auch im Grundriss verbieten             |
| N26 | O: kein allgemeiner Solid-/Boolean-Kern                                                      | Ziel geometry/solids, domain/features                   | Neu                                              | Separater Machbarkeitsnachweis, Toleranzen, N27, abgeleitete Meshes nicht autoritativ                            |
| N27 | T: rechteckige Fensteröffnungen in Wandgeometrie; freie Schnitte fehlen                      | M, Vw/geometry → domain/cut-features                    | Gespräch Öffnungen                               | N26 für freie Körperoperationen; Host-Abhängigkeit, Invalidierung, IFC                                           |
| N28 | O: kein PDF-Import oder Zerlegen                                                             | Ziel interop/pdf, domain/references, application/import | Guide-F11 (Import), Zerlegung neu                | Vektor/Raster unterscheiden, N25, Assets/Einheiten/Importbericht, keine automatische BIM-Erkennung behaupten     |
| N29 | T: gemeinsames Modell für 2D/3D; direkte Bearbeitung derzeit 2D                              | E, Vw, A → application/view-context                     | Architekturvertrag; Gespräch                     | N05/N07, Treffer→stabile IDs/zulässige Features, gemeinsame Aktionen                                             |
| N30 | T: Wand/Fenster bewegen; allgemeine Löschaktion fehlt                                        | E, M → application/delete                               | Guide-F07; Gespräch                              | N10; Löschregeln für Hosts/Öffnungen/Annotationen, atomare History                                               |
| N31 | O: kein Raummodell                                                                           | Ziel domain/room, geometry/polygon, application         | Guide-F18                                        | N16/N39, manuelle geschlossene/virtuelle Grenzen; später N44 für Ableitung                                       |
| N32 | O: keine Raumkennung/Flächenberechnung                                                       | Ziel domain/room, application/area                      | Guide-F19                                        | N31; stabile interne ID getrennt von R-001, Nummerierungsbereich festlegen                                       |
| N33 | O: keine lichte Höhenverteilung/Höhenlinien                                                  | Ziel geometry/height-query, domain/room                 | Guide-F20/F22                                    | N31/N34, definierte obere/untere Flächen; zwei Messpunkte sind kein Höhenfeld                                    |
| N34 | O: keine persistenten FFB-/Dachunterkantenbezüge                                             | Ziel domain/height-sources                              | Guide-F21                                        | N21/N47 und Dach oder explizite manuelle Flächen; fehlende Quelle sichtbar melden                                |
| N35 | O: kein Wohnflächen-Regelservice                                                             | Ziel application/area-rules, domain/corrections         | Guide-F01/F02/F22                                | N31–N34; amtliche WoFlV erst vor Umsetzung prüfen, Korrekturen/Rundung versionieren                              |
| N36 | O: kein Bericht/PDF                                                                          | Ziel interop/reports/pdf                                | Guide-F03                                        | N35/N37, unabhängige Berichtsdaten ohne zweite Berechnung, Renderprüfung                                         |
| N37 | O: keine Adresse/Berichtskopfdaten, keine Raumzählung                                        | M → domain/project-metadata, application/report-scope   | Guide-F04                                        | N21/N32/N36; Zählungen aus gewähltem Umfang                                                                      |
| N38 | O: Standardebene Raum fehlt                                                                  | Ziel domain/layers, room defaults                       | Guide-F25/F26 erweitert                          | N16/N31; bisherige zwölf Guide-Ebenen nicht ersetzen                                                             |
| N39 | T: geschlossene Polylinie möglich, kein validiertes Flächen-/Schraffurmodell                 | M/lines → domain/drawing-polygon/hatch                  | Guide-F15/F16/F23                                | N16, Polygonvalidierung/Aussparungen, Annotation-Scope                                                           |
| N40 | T: Linienfarbe/Kontur vorhanden; Füllung/Deckkraft/Muster fehlen                             | UI/LineControls, Vw → rendering/appearance              | Guide-F17/F23/F24                                | N39, Papier-/Modellgrößen der Muster und Stil-Scope                                                              |
| N41 | T: numerische feste Wandstärke/-höhe; keine Geschossbindung                                  | M, BimInspector → domain/wall/height-binding            | Stage 1; Gespräch                                | N21/N22; Moduswechsel und Öffnungen atomar validieren                                                            |
| N42 | O: Wand hat Gesamtstärke, keinen Schichtenaufbau                                             | Ziel domain/assembly/materials                          | Neu                                              | N41/N45; AssemblyLayer getrennt von Layer; Summe statt widersprüchlicher Dicken                                  |
| N43 | T: Einzelwand; Polylinien-Doppelklick vorhanden, keine Wandkette                             | UI/CadWorkspace → application/wall-tool                 | C04 erweitert; Gespräch Wandzeichnen             | N08/N44; Undo pro Segment oder Kette offen, Abbruch/Nullsegmente definieren                                      |
| N44 | T: reine rechtwinklige Eckkonturen; keine produktiven Verbindungen/T-Knoten                                                      | Ziel domain/wall-joins, geometry                        | Gespräch Wandanschlüsse                          | N45 umgesetzt; Eckgriff korrigiert; explizites Verbinden, automatisches Lösen bei Einzelwandbewegung; N42/Endzonen offen                                |
| N45 | T: feste Zeichenachse, numerischer Körperversatz und 2D-/3D-Achsanzeige implementiert                                   | M, E → domain/wall-reference                            | Neu                                              | Nutzerentscheidung physische Lage vs Zeichenachse; N42, Fenster-/Join-Abhängigkeiten                             |
| N46 | T: abgeleitetes Wandlängenlabel, keine assoziativen Bemaßungen                               | Vw → domain/dimensions, application                     | Neu; Guide-F25 Ebene Bemaßung                    | N16, stabile Feature-Referenzen, Annotation-Scope, ungültige Referenzen                                          |
| N47 | O: Slab-Werkzeug ist nur UI-Eintrag, kein Deckenmodell                                       | Ziel domain/slab/assembly, geometry                     | Gespräch Geschosse/Decken                        | N16/N21/N22/N39/N42; Stärke/Höhenlage, 2D/3D/IFC                                                                 |
| N48 | O: keine Deckendurchbrüche                                                                   | Ziel domain/openings, application                       | Neu                                              | N47, gültiges Öffnungsprofil/Host, Rand-/Überschneidungsregeln                                                   |
| N49 | O: keine gespeicherten formatierten Texte                                                    | Ziel domain/annotations, rendering/text                 | Neu                                              | N16; Annotation-Scope, Font/Einheiten/Export, eigene Aktion plus AI-Vertrag                                      |
| N50 | O: keine Textumrandung/-hintergründe                                                         | Ziel domain/text-style, rendering                       | Neu                                              | N49, Scope und Farbe/Deckkraft, keine BIM-Geometrie                                                              |
| N51 | O: kein Typ-/Eigenschaftsfilter                                                              | Ziel application/query-selection                        | Neu                                              | N16/N17 und zentrale Capabilities; sichtbare/gefilterte Ziele eindeutig                                          |
| N52 | O: keine Pipette im Filter                                                                   | Ziel UI/pipette → application/query                     | Neu                                              | N51/N03; gespeicherte vs dargestellte Farbe vor Umsetzung unterscheiden                                          |
| N53 | T: gemeinsame obere Leiste, Linienvorgaben und Auswahl; keine generische Capability-Struktur | UI/BimInspector/LineControls → schema-/capability-UI    | Guide-F08/F16/F17; C03                           | Neue geprüfte Aktionen/Typen, keine zweiten Modellparameter in UI                                                |
| N54 | O: E/Strg+E/D/Strg+D nicht als gewünschte Aktionen implementiert                             | UI-Keyhandler → application/shortcuts                   | Neu                                              | N10, Kopier-/Rotationsaktionen; D/Strg+D offen, Texteingaben/Browserkonflikte abfangen                           |
| N55 | O: keine RotateSession oder Rotationshilfe                                                   | Ziel application/rotate, S, rendering/overlay           | Neu                                              | N54, Pivot/Feature-Kontext, echte Rotation über gemeinsame Aktion                                                |
| N56 | T: Navigator zeigt ein Geschoss/Wand/Fenster/Linie                                           | UI/ProjectNavigator → ModelView/Storey-Verweise         | Gespräch Navigator                               | N21/N05; benannte 3D-Views, keine Inhaltskopien                                                                  |
| N57 | O: keine gespeicherten aktualisierbaren Abbilder                                             | Ziel domain/DrawingDocument, application                | Neu                                              | N05/N16/N17; Quelle ModelView-ID, Overrides/Invalidierung/Migration                                              |
| N58 | O: kein dokumentbezogener Ausschnitt/Ergänzungen                                             | Ziel DrawingDocument, Annotation-Scope                  | Guide-F23/F24 ergänzt; Texte neu                 | N57/N39/N49; Dokumentaktionen getrennt von Modellaktionen                                                        |
| N59 | O: kein Papierlayout/Master/Plankopf                                                         | Ziel domain/layout, application, interop/pdf            | Neu; Guide-F03 betrifft anderen Bericht          | N57/N58/N04; A4/A3/A2, Placement/Einheiten, Template-Abhängigkeiten                                              |
| N60 | T: Bildschirmaufteilungen vorhanden; Modus global, kein unabhängiges Dokument-Binding        | UI/CadViewport, cad-types → application/ViewportBinding | Gespräch Mehrfachansichten                       | N56–N59; aktives Fenster, Kamera pro Pane, gemeinsame Auswahl, keine Projektkopie                                |

## Erhalt früherer Anforderungen und Konflikte

Alle Guide-F01–F29 bleiben erfasst: F01–F04 → N35–N37; F05–F09 → N09–N13/N53; F10–F14 → N04/N08/N15/N18/N25; F15–F17 → N03/N12/N39/N40/N53; F18–F22 → N31–N35; F23/F24 → N39/N40/N58; F25–F29 → N16/N17/N38. Ein Mapping bedeutet keine vollständige Umsetzung.

Zusätzlich erhalten:

- C01: dezente Auswahlumrandung auch in 3D für alle künftigen Typen. Noch offen; bloße Farbänderung genügt nicht. Ziel rendering/selection auf stabilen IDs, Bezug N03/N29.
- C02: reale Mikrofon-/Transkriptprobleme (z.B. „Wandlänge auf sechs Meter“) bleiben offen; simulierte voice.test ersetzen keine Sprachabnahme. Bezug N18/N19.
- C03: NOVIKOV Glass Flow, Werkzeugeigenschaften oben unter Toolbar, Bewegungsaktionen im Menü nahe Zeiger; N09/N53 erhalten diese Anordnung.
- C04: Polylinienabschluss per Doppelklick/Enter vorhanden, kein automatisches Schließen einer Fläche. Wandkettenabschluss N43 ist noch offen.
- F13_HILFLINIENSYSTEM.md (historische F13, Guide-F14): zentrale Engine statt Werkzeugduplikate; werkzeugfreies Hover, 400 ms, ungefüllter silbergrauer Ring mit 10,5 CSS-px Radius und mehrere Referenzen bleiben bestehen. Mittelpunkt-/Segmentschnittfang und präzise Maßeingabe bleiben offen, auch wenn N08 sie nicht einzeln nennt.
- Guide-Standardebenen: Außenwand, Innenwand, Dach, Decke, Fenster, Tür, Möblierung, Geländer, Gelände, 2D-Zeichnungen, Neutrale Ebene, Bemaßung. Neue Raum-/Text-Ebenen ergänzen diesen Bestand. Organisation > Ebenen und Menüleisten-Umschalter bleiben gefordert.
- Linienpalette, Stiftstärke und durchgezogen/gestrichelt/Abbruchlinie sowie voreinstellbare Linie/Polylinie bleiben erhalten; keine 3D-Linienerstellung daraus ableiten.
- Bildreferenzimport aus Guide-Etappe 7 bleibt geplant. Die aktuelle Skalierfreigabe gilt nur für echte 2D-Elemente und importierte PDFs; keine stillschweigende Freigabe für Rasterbilder. Ein späterer Bild-Skalierwunsch benötigt Klärung.
- Stage-1-Ablauf Wand/Fenster/Maße/Verschieben/Undo/Datei/IFC und frühere Decken-/Geschoss-/Öffnungsanforderungen bleiben Abhängigkeiten. Räume und WoFlV werden nicht vorgezogen.

## Offene Nutzerentscheidungen und technische Vorschläge

| Punkt             | Offen; keine angenommene Entscheidung                                                            | Vor Umsetzung nötig                       |
| ----------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| D / Strg+D        | Beide als Drehen genannt; Unterschied unbekannt, kein erfundenes Kopieren+Drehen                 | N54/N55                                   |
| Wandachsenwechsel | Entschieden 05.10.2026: Wandkörper bewegt sich relativ zur festen Zeichenachse.                          | N45/N42/N44                               |
| 3D-Export         | Format, Geometrie-/Material-/Metadatenumfang, Einheiten/Koordinaten                              | N02; IFC ersetzt diese Entscheidung nicht |
| Wandketten-Undo   | Ein Schritt pro Segment oder gesamte Kette; Verhalten bei abgebrochener Kette                    | N43                                       |
| Weitere Details   | Textskalierung/Stilgrößen, Pipettenfarbquelle, Schemafelder, Template-Vererbung, Pane-Persistenz | Jeweilige N25/N49/N52/N59/N60             |
| Bildkalibrierung  | Alter Bildwunsch bleibt, derzeit keine Skalierberechtigung                                       | Vor Erweiterung über N25 hinaus           |

ARCHITECTURE.md §29–30 übernimmt nur explizit markierte Architekturregeln. Die Typdiagramme, Ordnernamen und Pakete A–L des Entwurfs bleiben Planungsvorschläge. Insbesondere noch keine Wahl einer Boolean-/PDF-Bibliothek oder History-Neuimplementierung.

Für jede neue geprüfte Aktion gehören Ziel-/Parametervertrag, Validierung, Vorschau/Commit/Abbruch, Undo, Dateirundlauf und AI/Text/Voice-Adapter zur Abnahme. Scope/Container-ID bei Erzeugung, Ziel-ID bei Änderung und aktuelle Snapshot-/Revisionsidentität sind verpflichtend. Dokumentaktionen verwenden denselben kontrollierten Weg; keine separate AI-Modelllogik. N25 wird als verpflichtender Application-Guard spezifiziert, aber in diesem reinen Dokumentationsauftrag nicht programmiert.

## Einziger aktiver Folgeauftrag

Siehe den vollständigen Auftrag am Anfang von [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md): gemeinsame Fang-Kandidatenerzeugung und Rangfolge ohne rekursive Gesamtabfragen. Alle anderen Einträge dieser Matrix sind Abhängigkeiten/Backlog, keine parallel freigegebenen Implementierungsaufträge.


### Ergänzung zu N45 – Nutzerwunsch 03.10.2026

Die derzeit zentrierte Wandachse soll bei ausgewählter Wand sichtbar und später verschiebbar sein. Dies ergänzt N45, kein zusätzlicher paralleler Auftrag. Vor Wandanschlüssen umsetzen. Entscheidung vom 05.10.2026: Die Zeichenachse bleibt fest; der Wandkörper bewegt sich relativ dazu. Die zentrierte Achse ist seit PR #108 bei Auswahl im Grundriss sichtbar; der numerische Körperversatz ist mit Schema 5 und gemeinsamer Application-Aktion implementiert. Die ausgewählte Achse ist auch in 3D sichtbar; interaktives Versatz-Ziehen bleibt offen.

### N44 – Nutzerentscheidungen und Offsetplanung 05.10.2026

Bewusst „Ecke verbinden“; Einzelwandbewegung löst die Verbindung automatisch.
Keine Anschlussimplementierung vorhanden. Neun Offsetbeispiele, atomare History
und offene Endkappen-/Eckgriff-/Öffnungsfragen: [Wand-Eckanschlussentwurf](docs/archiv/planung/WALL_CORNER_PLAN.md).

N44-Geometriegrundlage umgesetzt: domain/elements/wall/corner.ts mit 11 neuen Tests.
Bruttokonturen ohne Öffnungen, UI, persistente Relation oder IFC-Anbindung;
automatische Verbindung bleibt ausgeschlossen.

N44/Oeffnungsabhaengigkeit: geometrischer Fensterbefund gegen Eckkonturen umgesetzt
(corner-openings.ts), ohne Zulassungsregel fuer Beruehrung, neue Randabstaende oder
UI-Anbindung. Bestehende Fenster bleiben unveraendert.

N44-Geometrie: abgeleitete 3D-Eckkoerper mit voll enthaltenen rechteckigen
Fensteroeffnungen und korrektem Vereinigungsabzug implementiert (corner-solid.ts).
Keine produktive Verbindung, Renderer- oder IFC-Anbindung; Kontaktregeln bleiben
offen. Bestehende nicht verbundene Waende unveraendert.

N44/IFC: isolierter Export eines expliziten temporaeren Wandpaars aus denselben
fachlichen Profilen umgesetzt; zwoelf Faelle unabhaengig mit IfcOpenShell geprueft.
Noch keine produktiven Verbindungen, keine neue Modellkopie und kein neuer
normaler UI-Export. Archicad-Abnahme: docs/CORNER_IFC_ACCEPTANCE.md.

N44-Abnahme 05.10.2026: Nutzer bestaetigt den Archicad-Import des expliziten
Eckmodells einschliesslich Fenster und rechtwinkligem Anschluss als korrekt.
Persistente Verbindung und offene Endkappen-/Beruehrungsregeln bleiben separat.

## Ergaenzungen aus Nutzerfreigabe 05.10.2026

- Schraffuren: erweiterte Hintergrundfarbe; Kontur als waehlbare Linie mit eigener
  Linienfarbe. Linienarten ausdruecklich erst spaeter. Gemeinsame Eigenschaften-
  und Appearance-Aktionen verwenden; UI, Projektdatei und Auswahl abstimmen.
  Die genaue Bedeutung/Bedienung der erweiterten Hintergrundfarbe bleibt vor
  Umsetzung zu konkretisieren; vorhandene Fuellfarbe/Deckkraft weiterverwenden.
- On-Demand-Menue fuer geschlossene Polygone und kuenftige Kreise: Offset zum
  Vergroessern/Verkleinern derselben Form. Spaeter auch eine Kopie per Hotkey;
  kein konkreter Hotkey entschieden. Abstandsoffset versus einheitlicher
  Skalierungsfaktor ist vor Implementierung ausdruecklich zu unterscheiden.
  Konkave Konturen, Kollaps und Selbstueberschneidungen ueber gemeinsame Geometrie
  behandeln. Keine Ausweitung der Skalierung auf BIM-/3D-Bauteile.

Einordnung: kleine Folgeetappen im Bereich 2D-Darstellung und Konturbearbeitung
nach der laufenden Wandanschlussvorschau; keine Umsetzung dieser Wuensche in
PR zur Anschlussvorschau, keine Verdraengung aelterer Anforderungen.

## Korrektur Wandachsen und Anschluesse — 05.10.2026

Nutzer ersetzt die bisherige Menuepflicht: Achsen zusammenfuehren soll automatisch
Wandkoerper verbinden. Spaeter fortlaufende Wandkette wie eine Polylinie zeichnen.
Neue Wandachsen standardmaessig auf einer Kante, wahlweise mittig oder innerhalb
der Wandbreite; keine neuen Aussenachsen. Ausgewaehlte Achse helltuerkis sichtbar
und als Bewegungsreferenz nutzbar. Bestehende Koerperversatzentscheidung bleibt:
Koerper bewegt sich relativ zur festen Zeichenachse. Vorschau-Namen muessen den
Navigatornamen entsprechen, keine unverstaendlichen ID-Listen.
Achsenbedienung ist umgesetzt; automatische Anschluesse/Ketten bleiben naechste
Etappen. Historische Aussenachsen werden nicht stillschweigend umpositioniert.

Fortschritt 05.10.2026: automatische rechtwinklige Achsendverbindungen gleicher
Hoehe/Staerke sind im normalen Modell integriert, mit Speichern/Undo/IFC.
Nutzer bestaetigt: Fenster duerfen den Anschlussabschluss nicht beruehren;
Einzelwand wegbewegen loest und erzeugt wieder gerade Enden. Noch keine T-Knoten
oder beliebigen Winkel. Wandketten folgen; Undo soll ausdruecklich die gesamte
Kette rueckgaengig machen. Siehe docs/archiv/planung/AUTOMATIC_WALL_CONNECTIONS.md.

### Umsetzung 06.10.2026: Wandkette

Fortlaufende rechtwinklige Wandabschnitte bilden einen gemeinsamen Entwurf.
Undo/Redo betrifft die gesamte abgeschlossene Kette (Nutzerentscheidung).
Rasterengine und Winkel-/Laengeneingabe bleiben gemeinsam. Enter im Canvas
oder Doppelklick schliesst ab; Escape verwirft. Bestehende Anschlussgrenzen
bleiben. Schraffur-Hintergrund/Konturfarbe folgt als begrenzter Schritt;
Linienarten und Offset bleiben fuer spaeter vorgemerkt.


### Umsetzung 06.10.2026: Schraffur-Hintergrund und Konturfarbe

Separater Hintergrund und sichtbare Kontur mit eigener Farbe sind in den
Werkzeugeigenschaften umgesetzt, einschliesslich Dateimigration und Undo/Redo.
Kontur ist Teil der Schraffurdarstellung, keine doppelte Liniengeometrie.
Linienarten bleiben fuer spaeter. Offset fuer geschlossene Polygone/Kreise und
spaeterer Kopie-Hotkey bleiben erhalten; naechster Teil beginnt mit konvexen
2D-Polygonen. Kein Skalieren von BIM-Bauteilen als Ersatz fuer Offset.


### Umsetzung 06.10.2026: Offset

On-Demand-Offset fuer einfache konvexe Schraffuren und geschlossene Polylinien
ist umgesetzt, mit gemeinsamem Fang-/Hilfseingabepfad und Undo/Redo. Alle Seiten
werden parallel versetzt, nicht skaliert. Konkave Formen, Kreise und spaeterer
Kopie-Hotkey bleiben erhaltene offene Anforderungen. BIM bleibt ausgeschlossen.
