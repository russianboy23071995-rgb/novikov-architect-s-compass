# NOVIKOV CAD – zentraler Masterplan

## Status auf einen Blick (10.11.2026)

Diese Kopfzeilen werden nach jedem Auftrag **ersetzt, nicht verlängert**. Der Verlauf steht
einzeilig in `docs/STATUSPROTOKOLL.md`, ältere Stände in `docs/archiv/MASTERPLAN_VERLAUF.md`.

- **Phase:** Fachbefehle auf der Befehlsschicht (Nutzerentscheidung 11.11.2026). Automatische Bemaßung mit Kubatur, gespeicherter Wandauswahl und Hinweis auf veraltete Ketten (PR734–PR743), Wandknoten mit Füllstück (PR740, PR745–PR748) erledigt. MCP Teil 1 und 2 erledigt (PR744, PR749, docs/MCP.md): Eine KI liest Befehle und Modell, zeigt Vorschauen und schlägt Befehle zum Übernehmen vor; ausgeführt wird nur nach dem Klick des Nutzers. Der Anschluss ist standardmäßig aus.
- **Letzter Meilenstein:** WoFlV-Schnittstelle WS3 (PR760, Schema 75), WS5 mit WS8 (PR761) und WS6 (PR762): Abzugsart an der Schraffur, Exportdatei .woflv.json und Knopf in beiden Raumlisten
- **Aktiver Einzelauftrag:** WoFlV-Schnittstelle: die CAD schreibt eine Datei .woflv.json mit Form der Räume und Art der Abzüge für die Raumkarten des WoFlV-Programms (Nutzerauftrag 04.12.2026, docs/WOFLV_SCHNITTSTELLE.md, WS1–WS9). WS1 Teilflächen mit Lage und Form (PR758), WS2 mit WS4 Abzüge mit Buchstaben, Art und Fläche (PR759), WS3 Abzugsart an der Schraffur, Schema 75 (PR760), WS5 mit WS8 Exportdatei .woflv.json als reine Funktion (PR761) und WS6 Knopf „Für WoFlV exportieren (.json)“ (PR762) erledigt. Vorher erledigt: Raumliste R1–R6 (PR751–757, docs/RAUMLISTE.md).
- **Nächster Auftrag:** Nutzer testet die .woflv.json mit seinem WoFlV-Programm; WS9 (Beispieldatei, JSON Schema, Prüfskript) und WS7 (Bedienfelder Aufmaß). Offen daneben: PR-B4 und Phase 4, Räume Wohnungen zuordnen, L55–L63. Archicad-Abnahmen sind aufgeschoben (Nutzer 14.11.2026: derzeit nicht möglich).
- **Blocker 1:** Release-Gates ohne Testumgebung: echte Quota, echte Mehr-Tab-Fälle, Lauf ≥ 2 h, Native-/GPU-/Prozessspeicher (AUD14-03/06/07).
- **Blocker 2 (zurückgestellt):** IFC-Fenster/-Türen ohne Maße in Archicad; Nutzerentscheidung: Maße mit echten Fenster-/Türbauteilen (docs/T_IFC_ACCEPTANCE.md).
- **Blocker 3:** Speicher-/Lade-Brücke aus `lib/bim/model.ts`; mit der Desktop-Entscheidung (10.11.2026) in Phase 1 als Datei-Port neu zu schneiden.

Geprüfte Code-Basis: 04.12.2026, main nach PR762. Gültiger Stand je Anforderung: `docs/STATUS_ANFORDERUNGEN.md`.

## 1. So wird dieser Plan benutzt

Lebende Steuerdateien (Verzeichnis und Leseroute: `docs/DOKU_INDEX.md`):

1. **NOVIKOV_MASTERPLAN.md** (diese Datei): Mission, verbindlicher Architekturvertrag, Engpässe, Fahrplan, offene Entscheidungen und genau ein aktiver Auftrag (§9).
2. **docs/STATUS_ANFORDERUNGEN.md:** gültiger Ist-Stand jeder Anforderungskennung (erledigt / teilweise / offen / Entscheidung offen).
3. **NOVIKOV_REQUIREMENTS_REGISTER.md:** Inhalt und Abnahme der Anforderungen mit unveränderten Altkennungen; nur die gesuchte Kennung lesen. Seine „Stand“-Zeilen sind älter; es gilt Nr. 2.
4. **ZWISCHENSTAND.md** und **AUFGABENLISTE.md:** Kurzübersicht und Aufgabenliste des Nutzers.

AGENTS.md bleibt die kurze Arbeitsanweisung. Frühere Leitfäden, Pläne und Statusprotokolle liegen in `docs/archiv/`; ihre damaligen Statusangaben und „nächsten Schritte“ sind keine Aufträge. Neue Anforderungen und Entscheidungen kommen hierher oder ins Register, nicht in einen weiteren Leitfaden.

Priorität bei Widersprüchen: ausdrücklich bestätigte neuere Nutzerentscheidung → aktueller zentraler Vertrag → zugeordneter Detailvertrag → historische Quelle. Eine Vorschlagsfreigabe ist keine automatische Zustimmung zu darin ausdrücklich offenen Produktentscheidungen. Ein Merge belegt verfügbaren Code, nicht die vollständige fachliche Abnahme aller Langfristziele.

## 2. Mission und wichtigstes Ziel

**NOVIKOV CAD soll ein leistungsstarkes, langfristig skalierbares CAD/BIM-System werden, das komplexe Architekturentwürfe durch Sprache, Text und weitere Eingaben autonom entwickeln kann.** Dies ist das größte und wichtigste strategische Produktziel.

Die AI soll Grundstücksgeometrie/-größe, Lage, Brutto-Gebäudeblöcke und Zielgrößen, Geschosse/Höhen, Räume/Nutzungen/Nachbarschaften sowie belegbare Bebauungsplan-Unterlagen zusammenführen. Sie plant einen mehrschrittigen Entwurfsauftrag, erstellt editierbare Varianten, prüft sie, verbessert sie und verarbeitet Änderungswünsche. Sie muss nicht auf einen Klick für jede Wand warten.

Das Ergebnis ist ein weiter bearbeitbares BIM-Modell. Ein generiertes Bild, eine PDF oder eine plausibel klingende Antwort ersetzt dieses Modell nicht. Quellen, Annahmen, Konflikte und nicht prüfbare Aussagen bleiben sichtbar. Die CAD-Fachlogik berechnet Geometrie und Mengen; die AI interpretiert und orchestriert. Die Vision ist noch nicht implementiert.

Weitere Produktziele: zuverlässige manuelle Modellierung in 2D/3D, präziser Fang, gemeinsame Eigenschaften und Bearbeitung, Mehrgeschossigkeit und vollständige Gebäudebauteile, modellgebundene Zeichnungen/Abbilder/Layouts, nachvollziehbare Auswertungen, interoperabler Austausch, große reale Projekte, sichere lokale Dateien, Windows und macOS. Deutsch als erste Bedienoberfläche, Modelllängen in Metern. Browser oder installierbare Desktopanwendung bleibt offen.

## 3. Verbindlicher Architekturvertrag

### A01 – Ein autoritatives Projektmodell

Wände, Öffnungen, Linien, Schraffuren, Räume und spätere Bauteile existieren fachlich einmal. Grundriss, 3D, Navigator, Eigenschaften, Auswahl, Mengen, AI-Kontext, Projektdateien und IFC lesen denselben gültigen Modellstand. Beziehungen verweisen auf stabile projektweite IDs. Kein zweites editierbares Modell pro Bildschirmfenster, Abbild, Renderer, Export oder AI-Agent. Abgeleitete Arbeitskopien für Vorschau sind unveränderlich gebunden, verwerfbar und keine eigenständige Wahrheit.

### A02 – Zuständigkeiten und Abhängigkeiten

| Schicht | Verantwortung | Grenze |
| --- | --- | --- |
| Core | IDs, technische Verträge, spätere Transaktionen/Abhängigkeiten | Kein React, IFC, Bauteil- oder Sprachwissen |
| Geometry | Punkte, Vektoren, Segmente, Polygone, Projektion, Schnitt, Transformation, Toleranzen, spätere Solids | Keine Wand-/Raumklassen, UI oder Dateiformate |
| Domain | Fachmodell, Bauteile, Beziehungen, Geschosse, Höhen, Ebenen, Ansichts-/Dokumentdefinitionen und Invarianten | Keine React-, Renderer-, IFC- oder Dienstanbieterobjekte |
| Application | Actions/Queries, Auswahl, Bearbeitungssitzungen, Kontextprüfung, Vorschau, Veröffentlichung, History und Fähigkeiten | Keine zweite Fachgeometrie pro Eingabekanal |
| Constraints | Gemeinsamer Fang, Referenzen, Hilfslinien, Richtung und präzise Eingabe | Wiederverwendung allgemeiner Geometrie; Modellquellen über Adapter |
| Rendering | Projektion, SVG/WebGL, Picking, Anzeige- und GPU-Caches | Darstellungsdaten bleiben ableitbar und wegwerfbar |
| Interop/Plattformadapter | Import/Export, Persistenz, lokale Speicherorte, Dialoge, OS, Bibliotheksablage | Domain importiert keine Austausch- oder Plattformimplementierung |
| AI/Text/Voice | Absichten/Transkripte, strukturierte Parameter, Planung und Werkzeuge | Ruft Application auf, verändert kein JSON/React-State/Mesh direkt |
| UI/App | Bedienung, Darstellung, flüchtiger Zustand, Routing/Bootstrap | Keine permanente Fachlogik in CadWorkspace oder Komponenten |

Richtung: UI/AI → Application → Domain → Geometry/Core. Rendering und Interop verwenden Domain/Geometry; Domain hängt nicht von ihnen ab. Constraints verwenden Geometry und geeignete lesende Quelladapter. `src/lib/bim` ist Übergangsstruktur. Keine große Neuschreibung, kein Ordnerumbau auf Vorrat, keine leeren Frameworks; funktionierende vertikale Abläufe schrittweise erhalten.

### A03 – Gemeinsame Actions, Queries und Auswahl

Maus, Eigenschaften, Direct Edit, Hotkeys, Text, Sprache und spätere AI verwenden dieselben typisierten validierten Aktionen. Relevante Fachfähigkeiten beschreiben Namen, Parameter/Einheiten, stabile Ziel- und Host-/Container-IDs, Projekt/Geschoss/Ansicht/Arbeitsebene, Voraussetzungen, Wirkungen, Fehler und Unterstützungsumfang. Rein visuelle Buttons benötigen keinen künstlichen AI-Endpunkt.

Auswahl ist Application-Kontext, keine Eigenschaft einer einzelnen Ansicht. Treffer auf Renderprimitiven werden auf echte Modell-IDs und zulässige Features zurückgeführt. Zielkontext wird gebunden; geänderte Auswahl, Revision, Sichtbarkeit oder gelöschte Ziele invalidieren Vorschauen und Sprachsitzungen. Keine Auswahl nach Listenposition oder stilles Ausweichen auf ein nahegelegenes Element. Erzeugung braucht expliziten Host/Container, nicht eine ID eines noch nicht existierenden Elements.

### A04 – Bearbeitung, Vorschau und History

Gemeinsamer ToolInteraction-/InteractionInput-Lebenszyklus: beginnen, Ursprung/Kontext binden, Parameter sammeln, Vorschau prüfen, bestätigen oder abbrechen. Fachadapter liefern Regeln, keine eigenen Kopien von Maussteuerung, Formular/Tab, Snap oder History. Jede Bewegung pinnt den gewählten Modellpunkt sofort als Konstruktionsursprung; keine Hover-Wartezeit. Explizite Achsen/Hosts bleiben maßgeblich, auch bei abgeschaltetem Snap. Numerische Ziele verdrängen Maus-Snap-Intent.

Vorbereitete Bearbeitung bindet einen gültigen unveränderlichen Ausgangsstand einmal. Während Bewegung werden betroffene Elemente UND fachlich nötige stationäre Nachbarn aktualisiert; unveränderte Anzeige bleibt wiederverwendbar. Insbesondere eine stehenbleibende Wand kann nach Lösen eines Anschlusses eine neue Kontur benötigen. Beim Übernehmen vollständige fachliche Prüfung, aktuelle Kontextkontrolle, atomare Veröffentlichung und genau ein sinnvoller Undo-Schritt. Keine History pro Mausbewegung, keine ungeprüfte Veröffentlichung eines Vorschaucaches. **Ergänzung (Nutzerentscheidung 24.10.2026, Option B):** Das Prüfergebnis eines unveränderten, eingefrorenen Geschosses eines eigenen Snapshots darf wiederverwendet werden, wenn sein Abhängigkeitsschlüssel (eigene/nächste Höhenlage, alle übrigen Projektwerte per Identität) gleich ist; das Ergebnis muss dem der vollen Prüfung exakt entsprechen. Projektweite Prüfungen laufen immer vollständig; Laden, Speichern und Recovery prüfen voll. Jede neue Regel, die weitere Daten liest, erweitert den Schlüssel und die Gegenprüfung (benchmarks/storey-validation-reuse.test.ts).

Snapshot-History bleibt vorerst bestehen. Delta-/Change-Set-History erst bei gemessenem Bedarf; History ist kein Backup. Wandkette als ein Modell-Undo-Schritt. Ansichtsmaßstab außerhalb Modell-Undo; Ebenensichtbarkeit verwendet ihre vorhandene getrennte History; Musterbibliothek eigene History mit neuen monotonen Revisionen. Diese bewusst verschiedenen Vorgänge dürfen nicht still vereinheitlicht werden. Keine eigene Abbild-History; konkrete Dokumentanlage/-löschung muss fachlich zugeordnet sein.

#### Verbindliches Abnahmegate für neue Bewegungsadapter (Nutzerentscheidung 15.10.2026)

Ein geprüfter Fix gilt als gemeinsame Vorgabe für alle folgenden Werkzeuge: Grundriss und
3D, Einzel-/Mehrfachauswahl und künftige Decken, Dächer, Treppen. Gemeinsamer Fang allein
verhindert keine Engpässe, wenn ein Adapter daneben das ganze Modell prüft oder ableitet.

- Einmalige Vorbereitung pro Bearbeitung auf geprüfter unveränderlicher Basis; Kamera,
  Zoom und Pointer dürfen diese Modellbasis nicht unnötig neu vorbereiten.
- Gemeinsame Fang-/Referenzpipeline mit stabiler Quellen-ID und fachlichen Abhängigkeiten;
  lokale Kandidaten plus aktive Hilfsreferenzen. Keine neue Fangengine pro Elementtyp.
- Application-Adapter liefert eine abgeleitete GeometryPreview mit vollständiger betroffener
  Menge einschließlich stationärer Nachbarn. Renderer komponiert sie gemeinsam; fachliche
  Typauswahl gehört in Application. `prepareDirectEditPreview` ist der Einstieg für die
  bisher migrierte direkte Bearbeitung; Auswahlbewegung verwendet ihren bestehenden
  vorbereiteten Pfad und denselben GeometryPreview-Vertrag.
- Keine zusätzliche Gesamtprojekt-Validierung, Payload-Serialisierung, globale Paarbildung
  oder GPU-Neuanlage pro Pointerbewegung einführen. Verbleibende globale Komposition,
  große Anschlussgruppen und Legacy-Fallbacks ausdrücklich messen und kennzeichnen.
- Platzieren prüft den vollständigen aktuellen Modell-/Auswahlkontext und Fachzustand;
  atomare Veröffentlichung, genau ein Undo-Schritt; Abbruch veröffentlicht nichts.
- Vor Adapterfreigabe: Geometrie-/Auswahlkonturvergleich gegen die vollständige Aktion,
  Anschlüsse und gelöste Nachbarn, Fenster, fremde Endpunkte soweit betroffen, Grenzwerte,
  stale Kontext, Abbruch und Undo. Zusätzlich repräsentative Größenmessung: Vorbereitung,
  erster und warme Schritte getrennt; Aufruf-/Arbeitsmenge sowie verbleibende Kosten nennen.
  Bei Renderingänderung visueller Nachweis. Bestehende Äquivalenztests bleiben Regressionen.

Dies ist eine verbindliche Entwicklungs-/Reviewregel, keine Behauptung, alle Altpfade seien
bereits migriert oder eine Typenschnittstelle könne Laufzeitkomplexität allein garantieren.
Ein neuer Adapter ohne diese Nachweise ist nicht abgeschlossen. Keine leeren Zukunftsklassen.

### A05 – Geometrie, Fang und 3D

Einheiten, Achsen, numerische Verträglichkeit und toleranzabhängige Grenzen zentral halten. Allgemeine Geometrie getrennt von Host-/Öffnungs-/Anschlussregeln. Ungültige, entartete oder mehrdeutige Fälle explizit melden; Koordinaten nicht heimlich zurechtrücken.

Fang bewertet Cursorentfernung in CSS-Pixeln und liefert Modellkoordinaten. Lokale Quellensuche, deterministische Priorität, zeitgebundene Referenzen und gemeinsame Inferenz statt globaler Paarvergleiche pro Pointerereignis. Sichtbarkeit vor Kandidaten-/Schnittpunktbildung anwenden. Dichtebereiche begrenzen und explizite Referenzauswahl anbieten; keine hunderte automatisch erzeugten Referenzlinien. Aktuelle 600-ms-Hover-Implementierung ist kein allgemeines ergonomisches Optimum; ältere 400-ms-Angaben sind historisch. Darstellungsring und Suchradius sind verschiedene Größen.

3D-Darstellung, Picking, Ebeneninverse, sichtbare Referenzen und Vorschau verwenden denselben gültigen Projektions-/Kamerastand. CSS-Pixel für Eingabe, DPR für Auflösung. Navigation bestätigt niemals zugleich eine Modellaktion. Nicht invertierbare Arbeitsebene blockiert Zielübernahme, erlaubt aber Navigation. Sichtbare Fußpunkte sind echte Ursprünge; Wand-ID oder Bildschirmanker ersetzen sie nicht. Gegenwärtige XY-Ebene z=0 ist keine freie räumliche Modellierung. Mesh-Auswahlumrandung bleibt verdeckungsrichtig; keine still aktivierte X-Ray-Auswahl.

### A06 – Striktes Skalierverbot und Maßstab

**BIM-/3D-Elemente werden niemals proportional skaliert**, auch nicht im Grundriss oder Abbild. Wände/Fenster/Türen/Decken/Dächer dürfen nur durch passende Fachparameter-/Geometrieaktionen geändert werden. Proportionale Skalierung ist echten 2D-Elementen und zugelassenen PDF-/PNG-/JPEG-Referenzen vorbehalten. Jede Application-Aktion prüft alle Ziele vor Vorschau und Commit; gemischte oder unaufgelöste Auswahl wird vollständig abgewiesen. UI-Ausblenden allein reicht nicht.

Arbeitsmaßstab unten neben Zoom, Anfang 1:100. Semantischer Ansichtskontext besitzt 1:S; Bildschirmfenster besitzen unabhängige Kameras. Zwei Fenster derselben Arbeitsansicht teilen S. Zwei verschiedene Abbilder besitzen unabhängiges S. Modell-/Papiermaß ist eine Größenreferenz von Annotationen/Mustern, niemals der Messwert selbst. Text-, Bemaßungs- und Zahlenwerkzeuge müssen passende Größenoptionen Modellmaß/Papiermaß anbieten.

Intern alle Längen in Metern, Papiergrößen in der UI in mm. `paperMetres = paperMillimetres / 1000`; Papierdarstellung im Modell: `modelMetres = paperMetres * S`; Bildschirm: `CSS-Pixel = modelMetres * Kamera-Pixel-pro-Meter`. Modellgröße bleibt unabhängig von S. Zoom ist kein Ausgabemaßstab. Konturen, BIM-Maße, Fangpunkte, gemessene Zahlen und IFC bleiben unverändert. Fehlendes/ungültiges S ist ein Fehler, kein 1:1- oder Zoom-Fallback. Papier-/Modellmusterwechsel erhält die sichtbare Größe. Perspektivische 3D hat keinen globalen maßhaltigen 1:S-Wert. Layout darf nicht unbeabsichtigt doppelt skalieren.

### A07 – Ansichten, Abbilder und Layouts

Nutzerkorrektur 10.10.2026: Ein Abbild zeigt das gesamte Modell; gespeicherte Position/Zoom sind nur die Startansicht. Zuschnitt erfolgt später im Layoutbuch. Linien und Schraffuren aus Abbildern gehören zur gemeinsamen Geschosszeichnung; unabhängige Ebenenfilter bleiben erhalten.

ModelView definiert eine Modellableitung (Geschoss/Schnitt/Ansicht/3D). DrawingDocument heißt in der UI **Abbild**, referenziert eine ModelView und besitzt Maßstab, Bereich, Filter/Stil und dokumentbezogene Ergänzungen. Kein kopiertes Geschoss. Änderungen des BIM aktualisieren die Ableitung. Fehlende/fremde/veraltete Quellreferenzen sind Fehler; kein Arbeitsgrundriss-Fallback.

Abbild übernimmt bei Anlage einmal die aktuelle Ebenensichtbarkeit, danach unabhängig. Arbeits-BIM-Sichtbarkeit ist kein darübergelegter Filter. Navigator-Tabs **Gebäudestruktur** und **Abbilder**. Keine eigene Abbild-Undo-/Redo-Oberfläche; vorhandenen Ebenenumschalter kontextbezogen wiederverwenden. PR-238-Bedienergänzungen gehören erst nach überprüfter Übernahme zum bestätigten Code.

Annotation-Scope explizit: Geschoss, ModelView, DrawingDocument oder Layout mit stabiler Besitzer-ID. Bemaßungsreferenzen können Modellfeatures referenzieren; Löschung/Topologieänderung zeigt ungelöste Referenz an. Bestehende geschossbezogene Linien behalten ihren Scope. Layout/MasterLayout enthalten Papierkomposition, Format und Plankopf; Platzierung referenziert das Abbild. Bildschirmfenster und Papierplatzierung sind unterschiedliche Konzepte. Keine stille Kaskadenlöschung abhängiger Dokumente/Annotationen/Layouts. Kontextresolver in Application löst Quelle, Maßstab, Filter und Fähigkeiten einmal auf; Renderer rekonstruiert sie nicht.

### A08 – Ebenen, Materialien und Höhen

Organisations-Layer mit stabiler ID ist nicht eine Materialschicht (AssemblyLayer). Alle Elemente besitzen passende Ebenenzuordnung; mehrere Elemente dürfen dieselbe Ebene verwenden. Standardbestand erhalten: Außenwand, Innenwand, Dach, Decke, Fenster, Tür, Möblierung, Geländer, Gelände, 2D-Zeichnungen, Neutrale Ebene, Bemaßung; Raum/Text später ergänzen. Belegte Ebene nur mit definierter Neuzuordnung löschen.

Gemeinsame Eligibility-Policy für Anzeige, Auswahl und Fang. Fensteranzeige verlangt sichtbares Fenster UND sichtbaren Host. Ausblenden verändert keine reale Wandöffnung oder vollständigen IFC-Export. Verdeckter Bearbeitungsgegenstand invalidiert die Sitzung.

Feste Höhen und an Geschosse gebundene Unter-/Oberbezüge mit Offsets unterscheiden. Altdateien mit festen Wandhöhen erhalten nicht heimlich eine Geschossbindung. Höhe wird aus ihrer Quelle abgeleitet, nicht redundant editierbar gespeichert. Änderung von Geschoss-/Host-/Dachregeln prüft alle abhängigen Öffnungen und Bauteile atomar. Fachliches Dachtrimmen und bloße Schnittdarstellung getrennt behandeln.

**Geschossübergreifende Einflüsse (Nutzerentscheidung 27.10.2026):** Wände können über mehrere Geschosse reichen (z. B. EG bis 3. OG für Fensterfronten), gestapelte Wände bilden am Übergang optisch eine Wand, Decken liegen dazwischen, Wände werden an Dachflächen getrimmt (ein Giebel kann zwei Geschosse umfassen), und der Grundriss eines Geschosses (horizontaler Schnitt ≈ 1 m über Geschossboden) zeigt Wände anderer Geschosse, die die Schnittebene durchdringen, als „Gast“. Verbindlich für alle abgeleiteten Daten und Zwischenspeicher: Geschossübergreifende Einflüsse auf einen Bauteilkörper (Dachtrimmung, Stoß zur Wand darüber/darunter, Deckenanschluss) werden als ausdrückliche Eingaben des Bauteils aufgelöst und sind Teil jedes Wiederverwendungsschlüssels – wie heute die gebundene Wandhöhe (`resolveBoundWallHeights`). Kein Zwischenspeicher darf annehmen, dass ein Geschoss nur von sich selbst abhängt (betrifft Geschossteile, Picking je Geschoss, Bewegungsecken, Fangquellen, wandweisen Neuaufbau; docs/plans/WALLWISE_REBUILD_CHANGE_MAP.md Abschnitt 2a). Gast-Anzeige ist eine eigene geschossübergreifende Grundriss-/Fang-/Auswahlabfrage nach Höhenbereich, heute nicht umgesetzt.

### A09 – Bibliotheken, Assets und Portabilität

Linienarten und Schraffurmuster bleiben getrennte Bibliotheken. Schraffurdefinition und Anwendung getrennt: wiederholte Linien sind abgeleitete Anzeige, keine einzelnen gespeicherten Modelllinien. Globale Schraffur-ID/Revision, portable eingebettete Definition einmal pro Projekt; neuere Bibliothek aktualisiert Anwendungen, fehlende/ältere bewahrt Darstellung, gleicher Revisionsstand mit anderem Inhalt zeigt Konflikt. Bibliotheks-Undo publiziert neue Revision; Projekt-Undo dreht globale Aktualisierung nicht zurück. Geschlossene Dateien werden nicht heimlich geändert. Mehrtab-Benachrichtigung ist kein Nachweis atomarer konkurrierender Schreibtransaktionen.

Linienarten derzeit eigene Anwendungssnapshots mit Modellwiederholungslänge; Löschen/Ändern des Katalogs erhält vorhandene Linien. Inventar maximal zehn Arten. Stiftsets: lokale globale Bibliothek, portable Projektwerte; spätere Änderung eines Stifts ändert bestehende Elementfarben nicht automatisch. Farbe und Musterwinkel an Anwendungen, keine unbeabsichtigte Konturskalierung/-drehung.

Logische Bild-Asset-ID und unveränderlicher Payload getrennt denken. Nur intern nach vollständiger Prüfung ausgestellte Identitätshandles gestatten Payload-Prüfreuse; Hash, ID, Object.freeze oder deserialisierter Inhalt allein schafft kein Vertrauen. Geometrie-/Referenz-/Eingangsprüfungen bleiben erhalten. Verknüpfte Bilder und portable eingebettete Assets sind ausdrücklich gewünscht; fehlende/verschobene Dateien, Austausch, relative Pfade, Projektumzug, Zugriffsrechte und Offline-Verhalten gehören zur Abnahme. Kein Produktionsnachweis für extern verknüpfte Bilder vorhanden.

### A10 – Dateisicherheit, Plattformen und Security

Windows und macOS berücksichtigen. Browser/Desktop, Mindestversionen, Packaging, eigene Dateiendung und Lizenztechnik offen. Filesystem, Speicher, Dialoge, Tastatur Ctrl/Command und Dienste hinter austauschbaren Adaptern. Kein Sprach-/Renderer-/Datenbankwechsel ohne belegten Bedarf.

Projektformat strikt versionieren. Alte Eingänge vor Migration validieren, danach aktuelles Schema/IDs/Referenzen/Geometrie prüfen. Keine Reparatur oder Migration mitten in Runtime-Aktionen. Neue unbekannte Formate nicht destruktiv überschreiben; Original vor Migration erhalten. Hover, Menüs und flüchtige Guides gehören nicht ins Projektformat.

**Dateisicherheit und Recovery sind P0.** Konsistenten Snapshot sichern, temporär schreiben, Integrität prüfen und Ziel atomar ersetzen, soweit der Plattformadapter es garantiert. Stromausfall-Persistenz gesondert bewerten. Letzten gültigen Stand, getrennte Autosaves, versionierte Backups, verständliche Wiederherstellung, konkurrierende Schreibzugriffe und Netz-/Sync-Ordner behandeln. Browserdownload ist kein bestätigter Datenträgerschreibvorgang. Datenverlust oder unerkannt falsche Maße blockieren externe Freigabe.

Importe/Archive/Parser/Plugins als unvertrauenswürdig behandeln: Größen-, Pfad-, Schema-, Entpack- und Ressourcenlimits. Keine privaten Signaturschlüssel/Tokens in Client, Repo oder Logs. Release-/Updateintegrität, Wiederherstellung bei Updatefehlern, Schwachstellenprozess, Sicherheitskontakt und Supportzeitraum vor externem Release konkretisieren.

### A11 – Kontrollierte autonome AI

Maschinenlesbarer Fähigkeitskatalog und strukturierte Queries; stabile IDs, Einheiten, Revision, Rechte und Scope. AI kann viele Schritte innerhalb eines gestarteten Auftrags planen und iterieren. Vor Übernahme verständliche Gesamtvorschau/Modell-Diff, Wirkung/Annahmen/offene Punkte; atomare oder klar begrenzte Transaktionen, Abbruch und Rücknahme. Umfang automatischer Übernahme ist eine spätere ausdrückliche Einstellung. Externer Versand und Veröffentlichung bleiben separate Aktionen.

B-Plan/OCR/Planzeichen und Textfestsetzungen als extrahierte Aussagen führen: Dokument, Seite/Region, Version, Geltungsbereich, Georeferenz-/Skalenbezug, Unsicherheit. Nutzerangabe, extrahierte Festsetzung, CAD-Berechnung und Annahme unterscheidbar. Fehlende/widersprüchliche Quellen klären. Keine erfundene Rechtskonformität, Genauigkeit oder Konfidenz. Änderung von Grundstück/Quelle/Raumprogramm invalidiert abhängige Prüfergebnisse. Unlösbares Raum-/Regelprogramm meldet Konflikte.

Provider/Spracherkennung/Dokumentanalyse austauschbar, keine Geheimnisse oder Anbieterlogik im Kernel. Lokale CAD-Nutzung bleibt von optionaler Cloud-AI getrennt. Datenübermittlung explizit beschreiben und berechtigen. Eigenes AI-Training ist keine Startvoraussetzung. Varianten sind modellgebundene geprüfte Entwurfsstände mit eindeutigen Zuständigkeiten, keine unkontrollierten parallelen Schreiber.

### A12 – UI, Arbeitsweise und Abnahme

NOVIKOV Glass Flow. Werkzeugeigenschaften fest unter Haupttoolbar: gleiche validierte Felder für Werkzeugdefaults und Auswahl. Häufige gemeinsame passende Felder zuerst; keine Pflichtbreite/-höhe für jeden Typ. Navigator für Struktur/Auswahl. On-Demand-Menü nahe Zeiger, beweglich, kompatible Actions; letzte passende Aktion nur vorwählen, keine automatische Mutation.

CAD-Fenster verwenden FloatingPanel: beweglich, nicht modal, kein ausgegrauter Hintergrund, Randbegrenzung, Keyboard/Escape. Inhalte liefern eigene Validierung. Doppelter Rechtsklick nur in 2D aktiviert Werkzeug und übernimmt deklarierte Erstellungswerte inklusive Ebene; niemals IDs, Geometrie oder Beziehungen. Neue Elemente werden erst mit einer normalen Erzeugungsaktion angelegt.

Pro Auftrag Eigentümer, Modellquelle, Action/Query, Geometrieservice, Kontext, Undo, Darstellung, Persistenz/Migration, Exportwirkung und Abnahme bestimmen. Passende deterministische Tests, Typprüfung, Lint, Build und konkreter Bedienversuch. Mikrofonerkennung, Bediengefühl, schwere reale Daten, Ausdruckmaß und externe Austauschprogramme brauchen eigene praktische Nachweise. Nur tatsächlich ausgeführte Prüfungen behaupten. Fortschritt, Grenzen und genau einen nächsten Auftrag dokumentieren.

## 4. Bestätigter Entwicklungsstand (Kurzfassung)

Je Anforderung: `docs/STATUS_ANFORDERUNGEN.md` (Abgleich 10.11.2026: 194 Kennungen, 69 erledigt, 70 teilweise, 51 offen, 4 Entscheidung offen). Verlauf je PR: `docs/STATUSPROTOKOLL.md`; das frühere ausführliche Statusprotokoll dieses Abschnitts (bis PR719) steht unverändert in `docs/archiv/MASTERPLAN_VERLAUF.md`.

Vorhanden auf main (PR719): ein autoritatives Mehrgeschossmodell (Schema 70) mit Wänden inkl. Schichtaufbau und Bauzustand, Fenstern/Türen als Bauteile, Decken, Deckendurchbrüchen, Dächern mit Trimmen, Räumen mit Höhen und Wohnflächenbericht, Stützen, Treppen, Geländern, Gelände, Objektbibliothek, freien Bauteilen, Dachflächenfenstern; Linien, Schraffuren, Maßketten, Texte; Abbilder, Schnitte, Ansichten, Layouts mit Plankopf und maßhaltigem PDF; IFC-Export und -Referenzimport, DXF-/PDF-/Bildunterlagen; lokale Modellfragen und modellweite Änderungen per Text; Oberfläche „Milchglas“ (Variante 2); 3D weiß mit Kontur. 1 805 automatische Tests, Architektur-Gate in CI, Schulabnahme 50/50.

## 5. Engpässe und Skalierungsrisiken (Architekturanalyse 10.11.2026)

Belegt durch Code-Prüfung (Datei:Zeile in der Analyse vom 10.11.2026); keine neue Messung. Ältere Fassung: Archiv.

1. **Dateisicherheit (P0):** „Speichern“ ist nur ein Browser-Download (fester Dateiname, kein Zurückschreiben, keine Warnung beim Schließen). Wiederherstellung hält je Projekt-ID nur zwei Stände im Abstand von Sekunden. Öffnen einer Datei kann einen neueren Wiederherstellungsstand gleicher ID überschreiben. Zweiter Tab stoppt die Sicherung; Neuversuch überschreibt den anderen Tab. Kein dauerhafter Speicher angefordert, Speicher voll stoppt still. Sichere Umgebung (HTTPS/localhost) nötig.
2. **Zeigerbewegung:** Zeichnen/Bearbeiten setzt Zustand in CadWorkspace; der ganze Arbeitsbereich und die Grundrissszene des Geschosses werden je Bewegung neu aufgebaut (BimPlan nicht gegen Neuzeichnen geschützt).
3. **Nicht vorbereitete Vorschauen** (Wand bewegen/Achse/X/Y, Raum, Dach; Wandzeichnen mit Fangkandidat) prüfen je Bewegung das Projekt und leiten in 3D das Gebäude ab.
4. **Wandkonturen O(Wände²)** je Geschoss, sobald Türen existieren (Öffnungsliste je Wand neu gebaut), mehrfach je Commit wegen verschiedener Cache-Schlüssel.
5. **3D:** ~0,2 s nach jedem Drehen (Verdeckungsgitter für den Fang je Kamerapose; vorhandener BVH ungenutzt). Je Commit O(Flächen) über das ganze Gebäude; Vollupload bei geänderter Ausdehnung.
6. **Historie/Autosicherung:** Speicherzählung je Commit über alle Schritte; Autosicherung O(Projekt) (374 ms bei 20 000 Elementen); Öffnen großer Dateien im Hauptthread.
7. **Grundriss ohne Ausschnittbegrenzung:** jedes Element im DOM, jeder Zoomschritt zeichnet alles neu.
8. **KI-Anschluss:** ~10 von 84 Aktionen per Text erreichbar, keine Erzeugung; kein genutzter Aktionskatalog, keine Fehlercodes, keine Modellversion; keine Mehrschritt-Transaktion; modellweite Änderungen überspringen fehlerhafte Elemente statt atomar abzulehnen.
9. **Struktur:** CadWorkspace 5 884 Zeilen, 136 Hooks, 193 Abhängigkeiten, Werkzeug-Erzeugung und Regelketten je Bauteilart in der Oberfläche; ~55 Stellen bestimmen den nächsten Modellstand; 135 Laufzeitaufrufe Oberfläche → Domain, 33 → Interop. Das Architektur-Gate erkennt Oberfläche → Domain nicht.
10. **Abhängigkeiten/Grenzen:** web-ifc 0.0.78, nitro Beta (Server-Teil für ein Desktop-Programm zu prüfen), 8 ungenutzte Vorlagenpakete; Datei 128 MiB, Bild 10 MiB Base64, IFC 512 MiB/6 Mio. Dreiecke, DXF 200 000, Historie 100/256 MiB; Format Version 70 mit Migrationskette in einer Datei.

## 6. Fahrplan – Gesamtkarte (Nutzerfreigabe 10.11.2026)

Priorität ist Reihenfolge, keine parallele Umsetzung; je Phase begrenzte Einzelaufträge mit Änderungskarte und Freigabe. Ein belegter Datenverlust zieht vor. Frühere Fahrplantabelle (Abschnitte 0–7): Archiv; ihre Inhalte sind in die Phasen übernommen.

| Phase | Inhalt | Anteil | Bezug |
| --- | --- | --- | --- |
| 0 Doku | Ist-Stand aller Anforderungen, Verzeichnis, Archiv, schlanker Masterplan/Register, Leseroute | 10 % | diese Pflege |
| 1 Dateisicherheit (P0) | Warnung beim Schließen, Dateiname mit Projektname, Rückfrage bei vorhandener Wiederherstellung gleicher ID, gestaffelte Sicherungen, Tab-Sperre, dauerhafter Speicher, Hinweis bei vollem Speicher, Neuversuch; Desktop-Datei-Port vorbereiten | 20 % | §5.1, R26-01/02, RC07, AUD14-06 |
| 2 Leistung, schnelle Gewinne | Öffnungsliste linear, Zeigerzustand aus CadWorkspace, Grundriss gegen Neuzeichnen schützen, 3D-Verdeckung über BVH, Historienzählung | 15 % | §5.2–5.6, AUD14-03/04/05 |
| 3 Gemeinsame Befehlsschicht | Ein Befehlsweg für Maus/Eigenschaften/Text/Sprache mit Katalog, Fehlercodes, Modellversion; modellweite Änderungen atomar; „Wand/Raum anlegen“ per Befehl | 25 % | §5.8, A03/A11, AI01–AI35 |
| 4 Struktur | Werkzeuglogik aus CadWorkspace in Application (mit Phase 3), Gate für Oberfläche → Domain, ungenutzte Pakete, CI um Prettier und Prüfsumme | 20 % | §5.9/5.10 |
| 5 Später | Grundriss nur sichtbarer Ausschnitt, Autosicherung/Öffnen im Hintergrund, restliche Vorschauen vorbereitet | 10 % | §5.3/5.6/5.7 |

Fachliche Erweiterungen (Bauteile, Dokumentation, Auswertung, Austausch) bleiben im Register und in der Aufgabenliste; sie werden zwischen den Phasen nur auf ausdrücklichen Nutzerwunsch eingeschoben.

## 7. Produktentscheidungen aus den neuen Anlagen

Kostenlose **Public Beta** ist beschlossen, Termin/Laufzeit/Preis/Folgemodell ausdrücklich offen; sechs Monate war eine frühere Überlegung, keine aktuell festgelegte Laufzeit. Kein automatischer Zahlungseintritt. Nach Lizenzablauf unterstützte Projekte weiterhin öffnen, exportieren und drucken, auch ohne Lizenzserver; Bearbeitungsrechte getrennt. Kein Verschlüsseln/Löschen/Verändern der Projekte wegen Ablauf. Laufende Arbeit sicher erhalten.

Lokale Projektbearbeitung und Speicherung bevorzugt. Lizenzadapter getrennt von CAD/Persistenz; Kontopflicht, Offline-Lizenz, Aktivierung, Gerätebindung/-wechsel, Offlinefrist, Abo/Dauerlizenz und Betriebseinstellung bleiben offen. Keine Projektinhalte zur Lizenzprüfung senden.

Optionale Nutzungsdiagnose und Crashberichte getrennt, standardmäßig deaktiviert, aktive Zustimmung und leichter Widerruf, ohne Nachteile für normale Nutzung. Daten vor Versand offenlegen und bereinigen; manuelle Fehlerberichte erlauben. „Anonym“ nicht ohne Nachweis verwenden.

Eigene Modelle/Schraffuren bevorzugen, Autor/Herkunft/Vorlagen/Fremdbestandteile/Erstellungsbedingungen dokumentieren. Selbst erstellt bedeutet keine pauschale Rechtefreiheit. Code-, Asset- und Fontrechte vor Distribution prüfen; eigene Software wird durch diesen Plan nicht automatisch Open Source.

SBOM aus tatsächlichen aufgelösten Dependencies UND ausgeliefertem Artefakt, nicht nur package.json. Stack bekannt: TypeScript/React/Vite, package.json/bun.lock, GitHub-CI. Generator/Schema/SPDX oder CycloneDX, Plattformpackaging und Artefaktablage noch auszuwählen. Keine tatsächliche Komponentenliste oder juristische Freigabe behauptet. SBOM ersetzt weder Assetrechte noch Sicherheitsbewertung.

Homepage soll Produkt, Beta, Unterstützungsumfang, Support/Sicherheit, Rechtehinweise sowie passende Anbieter-/Datenschutz-/Lizenz-/Vertragsinformationen abbilden. Anbieteridentität, Märkte/B2B/B2C, Zahlungs-/Hosting-/Supportdienste und Bedingungen vor Veröffentlichung klären. Verbraucher-, Barrierefreiheits-, CRA-, Haftungs-, Gewerbe-/Steuerfragen fachlich aktuell prüfen. In den Anlagen genannte Rechtsquellen/Termine sind übernommene Prüfhinweise, hier keine neu verifizierte Rechtsbewertung.

## 8. Offene Entscheidungen – rechtzeitig, nicht pauschal jetzt

| Entscheidung | Klären vor |
| --- | --- |
| Desktop-Rahmenwerk, Packaging/Dateiendung, unterstützte OS-Versionen (Auslieferung als **Desktop-Programm entschieden 10.11.2026**) | Datei-Port in Phase 1 und erster extern verteilter Build |
| Spracheingabe: Browser-Erkennung (Ton ggf. an Cloud-Dienst) behalten oder lokale Erkennung | Nächster Sprach-/KI-Pilot (Gespräch vereinbart 10.11.2026) |
| Kapazitätsziel/Referenzhardware und Gesamtpixel-/RAM-/GPUbudgets | Produktionsformat-/Limitänderung |
| Linked-/Embedded-Vertrag, portable Weitergabe, Pfade/Zugriff/Recovery | Bildverknüpfungsimplementation |
| Konten/Lizenzen/Geräte/Offlinefrist und kommerzielle Konditionen | Lizenzimplementation/Public-Beta-Bedingungen |
| D vs. Ctrl+D; zulässiges Kopieren/Spiegeln, 3D-Reihenfolge | Jeweiliger Action-/Shortcut-Pilot |
| Allgemeine Perspektive/Kameraparameter, freie 3D-Arbeitsebene | Jeweiliger Navigations-/3D-Pilot |
| Ungleiche Wandquerschnitte | Anschluss-Fachregel |
| Raumkennungen, virtuelle Grenzen, WoFlV-Profil/Rundung und Berichtsvorlage | Raum-/Wohnflächenauftrag |
| PAT/Schraffurimportformat/Rechte, andere Austauschprofile/3D-Format | Jeweiliger Import/Export |
| Settings-Besitzer: Benutzer/Projekt/Ansicht/Werkzeug, Pane-Persistenz | Einstellungsübersicht |
| AI-Anbieter/Datenfreigabe/Autonomieumfang/Fachregelprofil | Erster entsprechender AI-Pilot |

Entschieden 29.10.2026 (Nutzer, Dach-Auftrag N61): Dachtrimmen wird als geschossübergreifende Eingabe aufgelöst – die Wand hält einen Trimmverweis auf das Dach, der Schnitt wird jeweils aus dem aktuellen Dach abgeleitet (A08), „Trimmung aufheben“ entfernt den Verweis. Das erste Dach (N61) trimmt nicht; Umsetzung im eigenen Trimm-Auftrag (V09).

Entschiedene Punkte nicht erneut als offen behandeln: 2D-only Pickup einschließlich Ebene, Modell-/Papiermaß mit internen Metern, unabhängige Abbildfilter, BIM-Skalierverbot, fixe Zeichenachse bei Wandkörperoffset, Wandkette ein Undo, keine gesonderte gemeinsame Eckbewegung.

## 9. Pflegevertrag und Codex-Arbeitsauftrag

Jeder Eintrag hat stabile ID, Status (vorhanden im genannten Umfang / teilweise / geplant / Entscheidung offen / historische Evidenz), Quelle und Abnahmekriterium. Implementiert wird nur mit Codepfad und konkretem Nachweis. Eine erfüllte Teilfunktion löscht den Restwunsch nicht. Neue IDs ergänzen statt bestehende umzunummerieren; historische F-Kennungen immer mit Quelle qualifizieren.

Nach jeder Aufgabe Masterplan §4/§9 und betroffene Registereinträge aktualisieren: Commit/PR, Test-/Browserbeleg, Einschränkungen und nächster Einzelauftrag. Alte Entwicklungslogs sind optionale Evidenz, keine weitere Reihenfolgenquelle. Ein Feature-Detailvertrag darf keine eigene widersprüchliche Prioritätenliste mehr führen. Anforderungen nicht nur in PR-Kommentaren oder Chat belassen.

### Verbindlicher Änderungs-Gate für Codex (Nutzerentscheidung 21.10.2026)

Gilt **ab jetzt für jede Funktion, Aufgabe, Korrektur und Erweiterung**, auch für reine UI-Arbeit; Tiefe der Prüfung folgt dem Risiko. Eine Korrektur ohne Nutzerwunsch bekommt als Ziel das bisherige beobachtbare Verhalten. Sie wird nur umgesetzt, wenn sie den unten dokumentierten Vertrag einhält. Genau ein begrenzter Implementierungsschritt ist aktiv; unverbundene Fixes werden nicht in denselben PR gemischt. Ein P0-Befund zu Datenverlust/falschem Ergebnis zieht jederzeit vor.

**Vor dem ersten Code-Edit – kurze Änderungskarte im Auftrag oder PR:**
1. **Kundenwunsch und Abnahme:** Wer soll was tun können? Zwei konkrete normale/grenzwertige Szenarien, ausgeschlossene Fälle und betroffene Register-IDs. Unklare fachliche Entscheidungen mit dem Nutzer klären; die technische Platzierung trifft Codex anhand des Codes.
2. **Eigentümer und Datenquelle:** Welche Schicht besitzt die Regel und den veränderbaren Zustand? Stabile IDs, Geschoss/Host, Maßeinheit und Sichtbarkeits-/Maßstabskontext benennen. Nur ein autoritatives BIM-Modell; kein zweites editierbares Modell in React, SVG, WebGL, Datei- oder AI-Adaptern.
3. **Gemeinsamer Weg:** Welche typisierte Application-Aktion/Query verwenden Maus, Eigenschaften, Text, Sprache und später AI? Wie funktionieren vorbereitete Vorschau, Abbruch, endgültige Validierung, ein Undo-Schritt und veralteter Kontext? Neue Werkzeuge schließen an bestehende Snap-/ToolInteraction-Verträge an.
4. **Folgen:** Betroffene 2D/3D-Darstellung, Nachbarn/Abhängigkeiten, Datei-/Recovery-Migration, IFC/Export, Portabilität Windows/macOS und Leistung bei wachsendem Restmodell benennen. Nur relevante Wege testen; „nicht betroffen“ mit Begründung markieren.
5. **Abgrenzung:** Aktuellen main, offene PRs und konkrete Importpfade lesen; betroffene Module, geplante neue Abhängigkeiten und vorhandene Tests nennen. Keine neue Logik in einem Baustein, dessen Verantwortung sie nicht trägt.

**Verantwortungsvertrag (Zielrichtung; bestehende Übergänge als explizite Abbaukandidaten behandeln):**

| Baustein | Darf besitzen | Darf nicht besitzen |
| --- | --- | --- |
| `domain/`, `geometry/`, `constraints/` | Modellinvarianten, Maße und Fachgeometrie, Fangregeln | React, Renderer, Datei-/Browseradapter oder Application-Orchestrierung |
| `application/` | Geprüfte Aktionen/Queries, Auswahlkontext, Vorschau/Commit/Undo und Port-Verträge | Eigenes Rendering oder speicherspezifische Browsertechnik als Fachregel |
| `rendering/`, `components/` | Abgeleitete Anzeige, Pointer-/Formulareingabe, flüchtigen Ansichtsstatus | Autoritative Bauteilregeln, zweite Projektkopie oder werkzeugeigene History |
| `interop/` | Format-, Recovery-, IFC- und Plattformadapter | Eigenmächtige Modellmutation; nur nötige Application-Port-Verträge importieren |
| `lib/bim/` | Vorhandene Übergangsbausteine bis zur gezielten Migration | Neue generische CAD-Subsysteme oder zusätzliche Gegenabhängigkeiten |

**Nach jedem begrenzten Schritt – Abschlusskarte vor Merge:** Geänderte Module/Importpfeile und tatsächliche Verantwortung gegen die Änderungskarte prüfen; neue Laufzeitzyklen, Schicht-Rückgriffe und Modellkopien ausschließen. Ergebnis der passenden Tests, Typecheck/Lint/Build, gegebenenfalls Produktbrowser, Export-Dateivergleich, Recovery und Laufzeitmessung mit Basis/Commit nennen. Ein Szenario mit Nachbarn, ungültiger Eingabe, Abbruch und Undo prüfen, sofern das Werkzeug sie berührt. Fehlende Native-/Langsession-Gates offen lassen. Nur wenn Ziel, Code, Prüfbeleg und Dokumentationsstatus übereinstimmen, den PR abschließen; sonst denselben Auftrag korrigieren, nicht ein neues Feature beginnen.

**Dauerhafte Sicherung (PR402/403 in main):** npm run check:architecture prüft in CI exakte Schichtgrenzen und Laufzeitzyklen. 104 bestehende Grenzabweichungen bleiben mit Eigentümer/Abbauziel dokumentiert. Der contour/offset-Zyklus und seine zwei Ausnahmen sind entfernt. Neue verbotene Pfeile, Zyklen und veraltete Ausnahmen lassen das Gate scheitern. Keine automatische Ausnahmen-Erweiterung; fachliche Browserabnahme bleibt zusätzlich erforderlich.

### Aktiver Auftrag (10.11.2026)

**Genau ein aktiver Einzelauftrag:** WoFlV-Schnittstelle .woflv.json (docs/WOFLV_SCHNITTSTELLE.md; WS1 mit PR758, WS2 und WS4 mit PR759, WS3 mit PR760, WS5 und WS8 mit PR761, WS6 mit PR762 erledigt, WS7 und WS9 offen). Archicad-Abnahmen sind aufgeschoben.

**Pflege nach jedem Auftrag (ersetzt die frühere Kettenpflege):**
1. Kopf „Status auf einen Blick“ **ersetzen** (Meilenstein = letzte drei PRs, aktiver und nächster Auftrag).
2. Eine Zeile oben in `docs/STATUSPROTOKOLL.md` (Datum, PR, Merge, Kurzinhalt, Tests).
3. Betroffene Zeilen in `docs/STATUS_ANFORDERUNGEN.md`; das Register nur bei neuem Inhalt oder neuer Entscheidung.
4. `ZWISCHENSTAND.md` und `AUFGABENLISTE.md` (Stand, Erledigtes abhaken).

Früherer Inhalt dieses Abschnitts (Qualitätsabgleich 20.10., Zielabgleich 17.10., Stufen 1–4, AUD14-Folge, Startprompt): Archiv `docs/archiv/MASTERPLAN_VERLAUF.md`; der AUD14-Stand steht in `docs/STATUS_ANFORDERUNGEN.md`.

## 10. Verwaltung und persönliche Ablage

GitHub bleibt die technische Quelle. Für kommende Arbeitsaufträge genügen diese zwei Dateien plus fokussierte Code-/Test-/Diagnoselesung. GitHub Issues/Projects können später IDs, Prioritäten und Status abbilden; kein weiterer Plugin-Anschluss ist dafür Voraussetzung. Ein zusätzliches Notion-/Linear-System ist optional, würde aber eine klar geregelte Synchronisierung benötigen. Die PDF ist ein datierter Fahrplan für die persönliche Ablage und keine dritte laufend gepflegte Quelle.
