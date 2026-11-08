# IFC als Referenz (L22)

> **Seit 08.11.2026 nicht mehr im Werkzeug Bildunterlage.** IFC kommt über Datei → Importieren als eigene Bauteile (`docs/IFC_IMPORT.md`). Projekte mit einer IFC-Referenz laden weiter; die Liste im Werkzeugfenster kann sie entfernen. Leser und Grundrissschnitt unten werden weiter genutzt.

Eine fremde IFC-Datei, z. B. aus Archicad, wird als **Referenz** gezeigt: halbtransparent im 3D, im Grundriss als Schnittkontur. Sie ist nicht bearbeitbar und wird nicht in eigene Bauteile umgewandelt (das wäre ein eigener Auftrag).

**Bibliothek:** [web-ifc](https://github.com/ThatOpen/engine_web-ifc) 0.0.78 (Lizenz MPL-2.0), mit Zustimmung vom 07.11.2026 installiert. Sie liest IFC2x3 und IFC4 und rechnet die Geometrie der Bauteile, Öffnungen ausgeschnitten. Das npm-Paket ist 25 MB groß, weil es Fassungen für Node, Browser und mehrere Threads enthält; in die App kommen davon nur der Browser-Code und eine WebAssembly-Datei (1,6 MB), geladen erst beim ersten IFC.

## I0 – Leser

`src/interop/ifc-import/read.ts`, `readIfc(api, bytes)`:

- **Format:** IFC im Textformat (`ISO-10303-21`). IFC-ZIP und ifcXML werden mit Hinweis abgelehnt. Höchstens 512 MiB (bis 08.11.2026: 256 MiB, docs/GROSSE_MODELLE.md, S6).
- **Einheit:** aus `IfcUnitAssignment` (SI-Einheit mit Vorsatz wie Millimeter oder umgerechnete Einheit wie Fuß); web-ifc rechnet die Geometrie damit in Meter um.
- **Geschosse:** Name und Höhe (`Elevation`) jedes `IfcBuildingStorey`, in Metern.
- **Zuordnung:** Ein Bauteil gehört zu dem Geschoss, das es enthält (`IfcRelContainedInSpatialStructure`), auch über einen Raum: Archicad legt mit „Space containment: On“ Bauteile in den Raum (`IfcSpace`), der Raum gehört zum Geschoss (seit 08.11.2026, gefunden an der ersten Archicad-Datei). Teile einer Baugruppe, Treppe oder Vorhangfassade (`IfcRelAggregates`) folgen ihrem Ganzen, beliebig tief. Bauteile ohne Geschoss bleiben ohne Zuordnung; ein Kreis von Verweisen in einer kaputten Datei beendet die Suche.
- **Weit entfernte Koordinaten:** Liegt das Modell z. B. 500 km östlich, verschiebt web-ifc es nahe an den Nullpunkt; die Verschiebung bleibt als `origin` erhalten (in vollen 64-Bit-Zahlen). So bleiben die Punkte in 32-Bit-Zahlen auf den Millimeter genau.
- **Achsen:** wie im Modell: x Ost, y Nord, z oben. web-ifc arbeitet intern mit y oben; das wird beim Lesen zurückgedreht.
- **Grenze:** höchstens 2 000 000 Dreiecke. Ein größeres Modell wird abgelehnt, nicht stillschweigend gekürzt.

## I1 – Geometrie

- **Teile:** je Bauteil und Farbe ein Teil mit GUID, IFC-Klasse (z. B. `IfcWall`), Geschoss, Farbe, Deckkraft (aus der Oberflächenfarbe der Datei, Transparenz 0,5 → Deckkraft 0,5), Punkten und Dreiecken. Ein Fenster hat so z. B. ein Teil für den Rahmen und eins für das Glas.
- **Übersicht:** Anzahl der Bauteile je IFC-Klasse und der Dreiecke.
- **Grundrissschnitt** (`src/geometry/solids/mesh-section.ts`): `sectionSegments(teil, höhe)` schneidet die Dreiecke mit der waagerechten Ebene, `joinSegments` verbindet die Stücke zu Linienzügen; geschlossene wiederholen ihren Anfangspunkt. Ein Punkt genau auf der Ebene zählt als oben, so entstehen keine doppelten Linien.

Tests: `src/interop/ifc-import/read.test.ts` mit einer von Hand geschriebenen IFC4 (`fixture.ts`: Millimeter, Grundstück 500 km östlich und 5600 km nördlich, zwei Geschosse, rote halbtransparente Wand im EG, Baugruppe mit Stab im OG): Einheit, Koordinaten auf den Millimeter, Geschosse, Baugruppe, Farbe, Deckkraft, GUID; Schnitt der Wand als geschlossenes Rechteck mit 0,8 m²; die eigene IFC-Ausgabe (Wand 8 m mit zwei Fenstern) kommt mit Maßen zurück, auf Brüstungshöhe + 0,5 m ist die Wand an beiden Öffnungen durchtrennt; Ablehnungen.

## I2 – Referenz im Modell

**Format 69** (`src/domain/elements/ifc-reference/model.ts`): neues Projektfeld `ifcReferences` (höchstens 100). Eine Referenz hat Name, IFC-Schema, eigene Ebene, `origin` (Nullpunkt der Punkte in Dateikoordinaten), `placement` (Modellpunkt dieses Nullpunkts), Deckkraft, die Geschosse der Datei und die Dreiecke.

- **Dreiecke:** einmal gespeichert als Base64 von 32-Bit-Zahlen (Punkte als Float32, Dreiecke als Uint32) mit Teilen (GUID, IFC-Klasse, Geschoss, Farbe, Deckkraft, Bereich der Dreiecke). Beim Laden einmal geprüft (jeder Index zeigt auf einen Punkt, alle Punkte endlich) und eingefroren; danach teilen Bearbeiten, Rückgängig und Speichern diese Daten, statt sie zu kopieren oder neu zu prüfen.
- **Grenzen:** höchstens 1 000 000 Dreiecke je Referenz (im 3D rund 96 MB Zeichendaten). Der Leser nimmt bis 2 000 000 an, damit man durch Abwählen von Bauteilarten unter die Grenze kommt. Die Daten zählen zur Dateigröße (128 MiB) und zum Speicher des Rückgängig-Verlaufs, dort jede Referenz nur einmal.
- **Ebene:** „IFC: Dateiname“, bei Namensgleichheit mit „(2)“ usw.; wie jede neue Ebene in den Abbildern ausgeblendet. Ein- und Ausblenden über die Ebene wirkt in Grundriss und 3D.
- **Ältere Dateien** (Format 68 und davor) laden ohne Referenzen.
- **Aktionen** (`src/application/references/ifc-import.ts`): `ifcMeshOf` (Teile der gewählten Bauteilarten zu einem Netz), `importIfcReference`, `updateIfcReference` (Deckkraft 5–100 %, Lage), `removeIfcReference` (die Ebene bleibt, wie nach jedem Import).

**3D** (`src/rendering/viewport/ifc-reference-solid.ts`, `solid-renderer.ts`): Die Dreiecke liegen in einem eigenen Zeichenpuffer, der erst mit der ersten Referenz entsteht und nur hochgeladen wird, wenn sich eine Referenz ändert. Licht wie bei den eigenen Bauteilen. Die Farbe ist zur Hälfte die der Datei, zur Hälfte das Violett des Grundrissschnitts: Viele IFC ohne Farbangabe kommen weiß an und wären auf weißem Grund unsichtbar; so hebt sich die Referenz auch vom eigenen Modell ab. Deckkraft = Deckkraft des Teils × Deckkraft der Referenz (neu 50 %); unter 100 % ohne Tiefenschreiben, wie Glas. Der Bildausschnitt bezieht die Referenz ein.

**Grundriss** (`src/rendering/viewport/ifc-reference-plan.ts`): Schnitt aller Teile auf Schnitthöhe des Arbeitsgeschosses (Geschosshöhe + 1 m, wie bei Dächern), violett (`#7c3aed`), dünne Linie, nicht anklickbar. Der Schnitt wird je Referenz und Höhe einmal gerechnet; Verschieben und Zoomen rechnen nichts neu.

## I3 – Werkzeug

Das Werkzeug **Bildunterlage** nimmt auch `.ifc` an („Bild, PDF, DXF oder IFC wählen…“). web-ifc und seine WebAssembly-Datei laden erst bei der ersten IFC (`src/interop/ifc-import/browser.ts`, ein Thread, weil die Mehr-Thread-Fassung eine besondere Server-Einstellung bräuchte). Nach dem Lesen zeigt die Werkzeugleiste (`IfcToolFields`):

- **Bauteilarten** mit Anzahl, z. B. „IfcWall (80)“, einzeln abwählbar; die Dreieckszahl rechnet sich mit. Über 1 000 000 Dreiecken erscheint ein Hinweis, die Übernahme wird abgelehnt.
- **Koordinaten der IFC behalten:** Aus: Ein Klick setzt die obere linke Ecke der IFC. Ein: Die Dateikoordinaten werden Modellkoordinaten, der Klick übernimmt nur. Die Höhen bleiben in beiden Fällen wie in der Datei.
- **Übersicht:** Dateiname, IFC-Schema, Anzahl Geschosse, Größe in Metern, Dreiecke; liegt der Nullpunkt der Datei weit weg, z. B. „Nullpunkt der Datei 5.622 km entfernt“.
- **Vorschau beim Zielen:** der Umriss der IFC als Rahmen im Grundriss.
- Die Übernahme ist ein Schritt; die Meldung nennt Bauteile, Dreiecke und Ebene.

Im Fenster des Werkzeugs (Doppelklick) gibt es den Abschnitt **IFC-Referenzen** (`IfcReferenceList`): je Referenz Name, Bauteile, Dreiecke, Deckkraft (25/50/75/100 %) und „Entfernen“, beides rückgängig zu machen.

Tests: `src/application/references/ifc-import.test.ts` (ein Netz aus gewählten Teilen, Bereiche und Grenzen; neue Ebene, in Abbildern ausgeblendet, Speichern und Laden mit genauer Dateigröße, zweiter Import mit freiem Ebenennamen; Deckkraft, Lage, Teilen statt Kopieren, Entfernen; ein Index außerhalb der Punkte wird beim Laden abgelehnt; Format 68 lädt), `src/rendering/viewport/ifc-reference-solid.test.ts` (Punkte an der Lage, Licht, Tönung, Deckkraft; Grundrissschnitt als Wandumriss; ein Puffer mehr, einmal hochgeladen, mit dem Zeichner freigegeben).

## Browser-Abnahme (08.11.2026)

Dev-Server, Werkzeug Bildunterlage, Dateien im Browser erzeugt und über die Dateiauswahl gegeben:

- **Schulmodell** (`benchmarks/school-plan-fixture.ts`, von der App als IFC exportiert, 0,5 MB): web-ifc lädt, Übersicht „IFC4 · 5 Geschosse · 50,30 × 20,30 × 17,20 m · 4.320 Dreiecke“, Bauteilart „IfcWall (80)“. Rahmen beim Zielen, Klick übernimmt. Grundriss EG: 52 geschlossene Wandumrisse in Violett neben der eigenen Wand. 3D: alle fünf Geschosse durchscheinend violett mit ausgeschnittenen Fensteröffnungen, die eigene Wand davor deckend.
- Rückgängig entfernt die Referenz (3D zeichnet nur noch die eigene Wand), Wiederherstellen bringt sie zurück. Deckkraft 100 % macht sie deckend. „Entfernen“ leert die Liste, Rückgängig bringt sie zurück.
- **Fixture mit Millimetern und fernen Koordinaten** (`fixture.ts`): „2 Geschosse · 5,00 × 2,20 × 3,10 m · 24 Dreiecke · Nullpunkt der Datei 5.622 km entfernt“. IfcMember abgewählt → 12 Dreiecke; per Klick gesetzt: Wandumriss 4,00 × 0,20 m am Klickpunkt, Meldung „IFC übernommen: 1 Bauteil, 12 Dreiecke auf Ebene „IFC: fern.ifc““.
- **Geschosswechsel** ins 1. OG: Der Schulschnitt wechselt auf das OG, die nur 2,5 m hohe Wand der zweiten Datei verschwindet.
- **Ebenen:** „Alle Ebenen unsichtbar“ blendet beide Schnitte aus, „Ebenensichtbarkeit rückgängig“ bringt sie zurück.

Nicht geprüft: ein Modell nahe der Grenze von 1 000 000 Dreiecken im Browser.

## Fremddatei aus Archicad (08.11.2026)

Vom Nutzer aus Archicad exportiert: Einfamilienhaus, IFC4 ReferenceView, 6,4 MB, Nullpunkt „Survey Point and Project Origin“, „Space containment: On“, Geometrie als `IfcPolygonalFaceSet`.

- **Node:** in 0,23 s gelesen: Meter, 2 Geschosse (UG −3,00 m, EG 0,00 m), 13,27 × 19,63 × 6,00 m, 11.414 Dreiecke; 72 Wände, 17 Fenster, 16 Türen, 1 Treppenlauf, 30 Bauteilteile; Farben aus der Datei (z. B. Glas `#f0f7f3` mit Deckkraft 0,31).
- **Befund:** 12 Teile (8 Wände, 3 Türen, der Treppenlauf) hatten kein Geschoss, weil Archicad sie in Räume legt. Behoben (siehe I0, Zuordnung); danach alle Teile UG oder EG. Die Test-Fixture hat dafür eine Stütze in einem Raum des EG.
- **Browser:** über das Werkzeug Bildunterlage in rund 2 s gelesen (mit erstem Laden von web-ifc); Übersicht „IFC4 · 2 Geschosse · 13,27 × 19,63 × 6,00 m · 11.414 Dreiecke“, Bauteilarten IfcWall (72), IfcBuildingElementPart (30), IfcWindow (17), IfcDoor (16), IfcStairFlight (1). Gesetzt per Klick: Grundriss EG mit 129 Konturen (Wände mit Öffnungen, Treppe); 3D mit UG und EG, Fenstern, Türen und gewendelter Treppe.
- Die Datei ist nicht im Repository (Daten des Nutzers).

## Stand

L22 I0–I3 fertig. Nicht enthalten: Fangen an der Referenz, Anklicken einzelner Bauteile und ihrer Eigenschaften, Drehen beim Setzen, Höhenversatz, Anzeige auf Layouts und im PDF, IFC-ZIP und ifcXML, Umwandeln in eigene Bauteile. Mit einer echten Archicad-Datei geprüft (siehe oben); die Geschosse der IFC werden nicht mit den eigenen Geschossen abgeglichen, der Schnitt folgt allein der Höhe.
