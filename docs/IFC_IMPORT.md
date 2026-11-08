# IFC-Import als eigene Bauteile (L22 Teil 2)

Nutzerentscheidung vom 08.11.2026: Bild und PDF bleiben Unterlagen im Werkzeug Bildunterlage. **IFC und DXF** kommen über **Datei → Importieren**, und was dabei hereinkommt, ist danach eigenes Modell: auswählen, bearbeiten, löschen, bemaßen, in Grundriss, Schnitt, 3D und auf Layouts wie selbst gezeichnet. Die IFC-Referenz aus Teil 1 (`docs/IFC_REFERENZ.md`) gibt es im Werkzeug nicht mehr; Projekte, die eine enthalten, laden weiter und können sie entfernen.

Stufen (Änderungskarte vom 08.11.2026): F0 Menü, K0 Geschosse, K1 Wände (dieser Stand); K2 Fenster und Türen, K3 Decken und Dach, K4 Freies Bauteil für alles andere, K5 Importfenster fertig (folgen).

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

Noch nicht: Fenster und Türen (die Wände sind vorerst geschlossen), Decken, Treppen, Bauteilteile, Wandschichten und Materialien aus der Datei, Außen-/Innenwand-Ebene aus der Datei.

Tests: `src/geometry/solids/mesh-wall.test.ts` (Rechteck auch gedreht, Nord-Süd-Richtung, runde und zu dicke Grundrisse, Ecke und T-Anschluss), `src/application/walls/ifc-walls.test.ts` (Geschosse: gleiche Höhe, UG neu, „nächstes darunter“; Wände mit Fuß, Höhe, Ecke, T-Anschluss, zu kurze Wand, Speichern und Laden; die Fixture-IFC durch Leser und Wandlesen, mit und ohne Koordinaten), `src/interop/ifc-import/read.test.ts`.

## Abnahme mit der Archicad-Datei (08.11.2026)

Einfamilienhaus des Nutzers (IFC4 ReferenceView, 6,4 MB), Dev-Server, Standardprojekt mit EG und 1. OG und einer Testwand:

- Datei → Importieren → IFC… (Datei über die Dateiauswahl gegeben): Fenster mit „UG (−3,00 m) → UG · neu“, „EG → Erdgeschoss · vorhanden“, „Wände: 72 werden eigene Wände“, noch nicht übernommen „IfcBuildingElementPart 30, IfcWindow 17, IfcDoor 16, IfcStairFlight 1“.
- Übernehmen: „69 Wände · neue Geschosse: UG · 32 Ecken, 46 T-Anschlüsse · 4 Anschlüsse nicht möglich“ (3 Wände unter 5 cm bzw. nach dem Anschließen ohne Länge). Navigator: UG, Erdgeschoss, 1. Obergeschoss.
- Grundriss EG: Wände als eigene Wände mit sauberen Ecken und T-Anschlüssen. Eine Wand ausgewählt: Länge 4,34 m, Dicke 0,24 m, Höhe 3 m, Z-Versatz −0,15 m. Entf löscht sie, Rückgängig bringt sie zurück.
- Ein Rückgängig nimmt den ganzen Import samt UG zurück. Neu übernommen ohne „Koordinaten behalten“: Haus am Nullpunkt.
- 3D: UG und EG als eigene Wände. Schnitt A-A quer durchs Haus: Wände in UG und EG geschnitten zwischen −3,00 und +3,00.
- Die Datei des Nutzers ist nicht im Repository.

Nicht geprüft: sehr große Modelle (die Anschlüsse werden bei Ablehnung einzeln geprüft, höchstens 400 je Import einzeln, darüber entfallen abgelehnte Sätze ganz), Dateien mit Geschossen über dem obersten eigenen.
