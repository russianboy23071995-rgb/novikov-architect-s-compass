# IFC-Import als eigene Bauteile (L22 Teil 2)

Nutzerentscheidung vom 08.11.2026: Bild und PDF bleiben Unterlagen im Werkzeug Bildunterlage. **IFC und DXF** kommen über **Datei → Importieren**, und was dabei hereinkommt, ist danach eigenes Modell: auswählen, bearbeiten, löschen, bemaßen, in Grundriss, Schnitt, 3D und auf Layouts wie selbst gezeichnet. Die IFC-Referenz aus Teil 1 (`docs/IFC_REFERENZ.md`) gibt es im Werkzeug nicht mehr; Projekte, die eine enthalten, laden weiter und können sie entfernen.

Stufen (Änderungskarte vom 08.11.2026): F0 Menü, K0 Geschosse, K1 Wände (PR696), K2 Fenster und Türen, K3 Decken (PR697), K4 Freies Bauteil, K5 Importfenster (PR698). Damit ist der Import fertig.

## F0 – Menü

- **Datei → Importieren → DXF…** wählt eine DXF und setzt sie wie bisher (`docs/DXF_IMPORT.md`, D2) als eigene Linien und Texte. Das Werkzeug Bildunterlage nimmt nur noch PNG, JPEG und PDF.
- **Datei → Importieren → IFC…** liest die Datei (web-ifc, `docs/IFC_REFERENZ.md`, I0) und öffnet das Fenster **IFC importieren** (`src/components/cad/IfcImportWindow.tsx`):
  - **Geschosse:** je IFC-Geschoss das Ziel, z. B. „UG (−3,00 m) → UG (−3,00 m) · neu“, „EG (0,00 m) → Erdgeschoss (0,00 m) · vorhanden“.
  - **Bauteile:** wie viele Wände eigene Wände werden, welche nicht (mit Grund), und welche Bauteilarten erst in späteren Stufen übernommen werden (z. B. „IfcWindow 17“).
  - **Koordinaten der IFC behalten:** Ein: Dateikoordinaten werden Modellkoordinaten. Aus: die linke untere Ecke der Wände auf den Nullpunkt. Vorgewählt ist „behalten“, wenn der Nullpunkt der Datei höchstens 1 km entfernt liegt. Höhen bleiben immer wie in der Datei.
  - **Übernehmen** legt alles in **einem** Schritt an (ein Rückgängig nimmt Wände und neue Geschosse zurück) und meldet z. B. „IFC übernommen: 69 Wände · neue Geschosse: UG · 32 Ecken, 46 T-Anschlüsse · 4 Anschlüsse nicht möglich.“

## K0 – Geschosse

`mapIfcStoreys` in `src/application/walls/ifc-walls.ts`:

- Ein IFC-Geschoss auf gleicher Höhe (±5 cm) wie ein eigenes wird diesem zugeordnet.
- Liegt es unter dem untersten eigenen, entsteht darunter ein neues Geschoss mit dem IFC-Namen (bei Namensgleichheit mit „(2)“) und der passenden Höhe.
- Liegt es über dem obersten und passt zu dessen Geschosshöhe (oder diese ist unbekannt), entsteht darüber ein neues.
- Sonst (zwischen zwei Geschossen, oder über dem obersten mit anderem Abstand) gehen seine Bauteile auf das eigene Geschoss darunter; das Fenster zeigt „nächstes darunter“.
- Bauteile ohne Geschoss in der Datei gehen auf das höchste Geschoss, dessen Fußboden höchstens 30 cm über ihrem Fuß liegt.

## K1 – Wände

- **Lesen** (`src/geometry/solids/mesh-wall.ts`, `src/interop/ifc-import/walls.ts`): Alle Teile einer `IfcWall` zusammen; das kleinste Rechteck um ihren Grundriss gibt Achse (Mitte), Länge und Dicke, die Höhen geben Fuß und Oberkante. Öffnungen spielen keine Rolle. Füllt der Grundriss weniger als 85 % des Rechtecks (runde oder vieleckige Wand) oder liegt die Dicke außerhalb 2 cm–2 m, wird die Wand nicht übernommen und gezählt.
- **Eigene Wand:** Achse, Dicke, Höhe = Oberkante − Fuß, Z-Versatz = Fuß − Geschosshöhe (Archicad: −0,15 m bei Rohdecke), Achse in Wandmitte, Ebene = Standard-Wandebene des Projekts, feste Höhe. Wände unter 5 cm Länge entfallen.
- **Anschlüsse** wie beim Zeichnen: Treffen sich zwei Achsen nahe beider Enden (höchstens eine Wanddicke entfernt), gehen beide Enden auf den Schnittpunkt (Ecke). Liegt ein Ende nahe der Mitte einer anderen Wand, geht es auf deren Achse (T-Anschluss). Ecken nur, wo genau zwei Enden zusammenkommen. Was die Prüfung des Projekts ablehnt (z. B. zu spitze Gehrung), wird einzeln weggelassen und gezählt; die Wände bleiben.
- Koordinaten auf 1 µm gerundet, damit zusammengeführte Enden exakt gleich sind.

## K2 – Fenster und Türen

- **Lesen** (`src/interop/ifc-import/read.ts`, `readOpenings`): je `IfcWindow`/`IfcDoor` die Gesamtbreite und -höhe (`OverallWidth`, `OverallHeight`, in Metern) und die Wand über Öffnung → Element (`IfcRelFillsElement`) und Wand → Öffnung (`IfcRelVoidsElement`). Fehlt die Breite, gilt die größere Grundrissausdehnung des Elements.
- **Lage:** Mitte der Elementgeometrie, auf die Achse der eigenen Wand projiziert; Fuß = Unterkante der Elementgeometrie.
- **Eigenes Fenster:** Breite, Höhe, Brüstung über Wandfuß, Lage in der Wand, Standard-Fensterebene, Fensterelement mit Rahmen und Glas (Werkseinstellung des Fensterwerkzeugs). **Eigene Tür:** Breite, Höhe, Unterkante über Geschoss, Standard-Türebene, Türelement mit Zarge und Blatt; Anschlag „Anfang, links“ (Drehrichtung und Anschlagseite aus der Datei werden noch nicht gelesen).
- **Passend gemacht:** Breite höchstens Wandlänge − 4 cm, Lage mindestens 2 cm vom Wandende, Höhe so, dass oben 2 cm Wand bleiben. Fenster und Türen ohne übernommene Wand (z. B. in einer runden Wand) entfallen und werden gezählt.

## K3 – Decken

- **Lesen** (`src/geometry/solids/mesh-slab.ts`): `IfcSlab` und `IfcRoof`, auch wenn ihre Geometrie in Teilen liegt (`IfcRelAggregates`, z. B. Schichten). Die Oberseite (Dreiecke waagerecht auf der obersten Höhe) gibt den Umriss, die Höhen geben Oberkante und Stärke. Ohne waagerechte Oberseite (geneigte Dachfläche) wird nichts übernommen und gezählt („geneigt“); Löcher werden gezählt, nicht übernommen (eigene Decken haben noch keine Löcher).
- **Eigene Decke:** Umriss, Stärke, Oberkante über dem Geschoss, dessen Fußboden der Oberkante am nächsten liegt (höchstens 0,5 m), sonst über dem Geschoss aus der Datei; Standard-Deckenebene.
- Geneigte Dächer werden **nicht** in eigene Dächer umgewandelt (zu unsicher); sie folgen mit dem Freien Bauteil (K4).

Zweiter Prüfschritt: Fenster, Türen und Decken kommen nach den Wänden; was das Projekt ablehnt, fällt einzeln weg und wird in der Meldung gezählt.

Noch nicht: Treppen, Bauteilteile, Wandschichten und Materialien aus der Datei, Außen-/Innenwand-Ebene aus der Datei, Tür-Drehrichtung.

Tests: `src/geometry/solids/mesh-wall.test.ts` (Rechteck auch gedreht, Nord-Süd-Richtung, runde und zu dicke Grundrisse, Ecke und T-Anschluss), `src/application/walls/ifc-walls.test.ts` (Geschosse: gleiche Höhe, UG neu, „nächstes darunter“; Wände mit Fuß, Höhe, Ecke, T-Anschluss, zu kurze Wand, Speichern und Laden; die Fixture-IFC durch Leser und Wandlesen, mit und ohne Koordinaten; Fenster mit Brüstung und Lage, Tür am Wandende passend gemacht, Fenster ohne Wand gezählt, Decke auf dem Geschoss ihrer Oberkante; eigener IFC-Export mit Wand, Fensterelement und Decke kommt als eigene Bauteile zurück), `src/geometry/solids/mesh-slab.test.ts` (Rechteck, L-Form, Loch gezählt, geneigt), `src/interop/ifc-import/read.test.ts`.

## Nacharbeiten (PR699)

- **N1 Türanschlag** (`read.ts`, `doorLeaf` in `ifc-walls.ts`): Der Anschlag kommt aus der Tür selbst oder aus ihrem Türtyp (`OperationType`, z. B. `SINGLE_SWING_LEFT`), die Ausrichtung aus der Lage der Tür (Kette der `IfcLocalPlacement`). Nach IFC öffnet das Blatt zur lokalen +y-Seite; „links“ heißt Bänder links in Blickrichtung +y, also auf der lokalen −x-Seite. Daraus: Anschlag am Wandanfang oder -ende, Aufschlag links oder rechts der Wand. Zweiflügelige Türen (`DOUBLE_…`) werden mit Standardanschlag einflügelig übernommen und in der Meldung gezählt; ohne Angabe bleibt „Anfang, links“.
- **N2 Außen-/Innenwand:** `IsExternal` aus den Eigenschaftssätzen der Wand. Es wird nur genutzt, wenn die Wände der Datei beide Werte haben; sonst entscheidet die Lage: Eine Wand ist Außenwand, wenn von einem Punkt knapp neben ihr ein Strahl in einer von 16 Richtungen ohne Wand ins Freie führt (`outerWalls`). Archicad schrieb in der Datei des Nutzers bei allen 72 Wänden „IsExternal = wahr“; dort gilt also die Lage. Offene Seiten (Bereiche ohne schließende Wand) zählen als außen.
- **N3 Zahlen:** Die Wandlänge in der Eigenschaftsleiste wird auf Millimeter gerundet gezeigt („4.337“ statt „4.336701000000005“); wird sie unverändert bestätigt, bleibt die Achse unberührt. Gilt für alle Wände.

## K4 – Freies Bauteil

Alles, was nicht Wand, Fenster, Tür oder Decke wird, kommt als **Freies Bauteil** (`docs/FREIES_BAUTEIL.md`): ein fester Körper, auswählbar, verschieb-, dreh- und löschbar, in Grundriss, Schnitt, 3D und IFC-Export. Teile eines Ganzen (z. B. die Fliesen einer Treppe) bilden mit ihm ein Freies Bauteil. Auch was sich nicht umwandeln lässt (runde Wand, geneigte Decke, Fenster ohne übernommene Wand), wird auf Wunsch ein Freies Bauteil. Lage: Grundrissmitte des Körpers, Fuß an seiner Unterkante, Geschoss aus der Datei; Ebene „Freie Bauteile“.

## K5 – Importfenster

Das Fenster zeigt, was eigene Bauteile werden („72 Wände, 17 Fenster, 16 Türen, 0 Decken, 2 Freie Bauteile“), und je übrige IFC-Klasse einen Schalter „IfcStair (1) als Freies Bauteil“; dazu „Nicht umwandelbare (n) als Freies Bauteil“, wenn es solche gibt. Abgewählte Klassen werden nicht übernommen. Die Meldung nach dem Übernehmen nennt alle Arten.

## Abnahme mit der Archicad-Datei (08.11.2026)

Einfamilienhaus des Nutzers (IFC4 ReferenceView, 6,4 MB), Dev-Server, Standardprojekt mit EG und 1. OG und einer Testwand:

- Datei → Importieren → IFC… (Datei über die Dateiauswahl gegeben): Fenster mit „UG (−3,00 m) → UG · neu“, „EG → Erdgeschoss · vorhanden“, „Wände: 72 werden eigene Wände“, noch nicht übernommen „IfcBuildingElementPart 30, IfcWindow 17, IfcDoor 16, IfcStairFlight 1“.
- Übernehmen: „69 Wände · neue Geschosse: UG · 32 Ecken, 46 T-Anschlüsse · 4 Anschlüsse nicht möglich“ (3 Wände unter 5 cm bzw. nach dem Anschließen ohne Länge). Navigator: UG, Erdgeschoss, 1. Obergeschoss.
- Grundriss EG: Wände als eigene Wände mit sauberen Ecken und T-Anschlüssen. Eine Wand ausgewählt: Länge 4,34 m, Dicke 0,24 m, Höhe 3 m, Z-Versatz −0,15 m. Entf löscht sie, Rückgängig bringt sie zurück.
- Ein Rückgängig nimmt den ganzen Import samt UG zurück. Neu übernommen ohne „Koordinaten behalten“: Haus am Nullpunkt.
- 3D: UG und EG als eigene Wände. Schnitt A-A quer durchs Haus: Wände in UG und EG geschnitten zwischen −3,00 und +3,00.
- Die Datei des Nutzers ist nicht im Repository.

**K2 im Browser (08.11.2026):** Fenster sagt „Werden eigene Bauteile: 72 Wände, 17 Fenster, 16 Türen, 0 Decken“, noch nicht übernommen „IfcBuildingElementPart 30, IfcStairFlight 1“ (die 30 Teile sind die Fliesen der Treppe). Übernommen: „69 Wände, 17 Fenster, 16 Türen, 0 Decken · neue Geschosse: UG · 32 Ecken, 47 T-Anschlüsse · 3 Anschlüsse nicht möglich“. Grundriss EG mit Türaufschlägen und Fenstern in den Wänden, 3D mit weißen Fensterrahmen und Holztüren; ein Fenster ausgewählt: Breite 1,51 m, Höhe 1,50 m, Brüstung 1,05 m. Decken hat Archicad in dieser Datei nicht exportiert; K3 ist mit dem eigenen IFC-Export geprüft (Test).

**K4+K5 im Browser:** Fenster mit „2 Freie Bauteile“, Schalter „IfcStairFlight (1)“ und „IfcStair (1)“; einen abgewählt → „1 Freie Bauteile“, wieder an → 2. Übernommen: „69 Wände, 17 Fenster, 16 Türen, 0 Decken, 2 Freie Bauteile · neue Geschosse: UG · 32 Ecken, 47 T-Anschlüsse · 3 Anschlüsse nicht möglich“. Treppe auswählen, löschen, bewegen und Schnitt siehe `docs/FREIES_BAUTEIL.md`.

**Nacharbeiten mit der Archicad-Datei:** Türtypen: 6 rechts, 7 links, 2 zweiflügelig, 1 ohne Angabe. Wände nach Lage: UG 21 Außen- und 19 Innenwände, EG 18 und 11. Wandlänge im Browser „4.337“, Ebene „Außenwand“.

Nicht geprüft: Tür-Drehrichtungen gegen das Original in Archicad (Sichtvergleich durch den Nutzer), sehr große Modelle (die Anschlüsse werden bei Ablehnung einzeln geprüft, höchstens 400 je Import einzeln, darüber entfallen abgelehnte Sätze ganz), Dateien mit Geschossen über dem obersten eigenen.
