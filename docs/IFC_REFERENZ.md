# IFC als Referenz (L22)

Eine fremde IFC-Datei, z. B. aus Archicad, wird als **Referenz** gezeigt: halbtransparent im 3D, im Grundriss als Schnittkontur. Sie ist nicht bearbeitbar und wird nicht in eigene Bauteile umgewandelt (das wäre ein eigener Auftrag).

**Bibliothek:** [web-ifc](https://github.com/ThatOpen/engine_web-ifc) 0.0.78 (Lizenz MPL-2.0), mit Zustimmung vom 07.11.2026 installiert. Sie liest IFC2x3 und IFC4 und rechnet die Geometrie der Bauteile, Öffnungen ausgeschnitten. Das npm-Paket ist 25 MB groß, weil es Fassungen für Node, Browser und mehrere Threads enthält; in die App kommen davon nur der Browser-Code und eine WebAssembly-Datei (1,6 MB), geladen erst beim ersten IFC.

## I0 – Leser

`src/interop/ifc-import/read.ts`, `readIfc(api, bytes)`:

- **Format:** IFC im Textformat (`ISO-10303-21`). IFC-ZIP und ifcXML werden mit Hinweis abgelehnt. Höchstens 256 MiB.
- **Einheit:** aus `IfcUnitAssignment` (SI-Einheit mit Vorsatz wie Millimeter oder umgerechnete Einheit wie Fuß); web-ifc rechnet die Geometrie damit in Meter um.
- **Geschosse:** Name und Höhe (`Elevation`) jedes `IfcBuildingStorey`, in Metern.
- **Zuordnung:** Ein Bauteil gehört zu dem Geschoss, das es enthält (`IfcRelContainedInSpatialStructure`). Teile einer Baugruppe, Treppe oder Vorhangfassade (`IfcRelAggregates`) folgen ihrem Ganzen, beliebig tief. Bauteile ohne Geschoss bleiben ohne Zuordnung.
- **Weit entfernte Koordinaten:** Liegt das Modell z. B. 500 km östlich, verschiebt web-ifc es nahe an den Nullpunkt; die Verschiebung bleibt als `origin` erhalten (in vollen 64-Bit-Zahlen). So bleiben die Punkte in 32-Bit-Zahlen auf den Millimeter genau.
- **Achsen:** wie im Modell: x Ost, y Nord, z oben. web-ifc arbeitet intern mit y oben; das wird beim Lesen zurückgedreht.
- **Grenze:** höchstens 2 000 000 Dreiecke. Ein größeres Modell wird abgelehnt, nicht stillschweigend gekürzt.

## I1 – Geometrie

- **Teile:** je Bauteil und Farbe ein Teil mit GUID, IFC-Klasse (z. B. `IfcWall`), Geschoss, Farbe, Deckkraft (aus der Oberflächenfarbe der Datei, Transparenz 0,5 → Deckkraft 0,5), Punkten und Dreiecken. Ein Fenster hat so z. B. ein Teil für den Rahmen und eins für das Glas.
- **Übersicht:** Anzahl der Bauteile je IFC-Klasse und der Dreiecke.
- **Grundrissschnitt** (`src/interop/ifc-import/section.ts`): `sectionSegments(teil, höhe)` schneidet die Dreiecke mit der waagerechten Ebene, `joinSegments` verbindet die Stücke zu Linienzügen; geschlossene wiederholen ihren Anfangspunkt. Ein Punkt genau auf der Ebene zählt als oben, so entstehen keine doppelten Linien.

Tests: `src/interop/ifc-import/read.test.ts` mit einer von Hand geschriebenen IFC4 (`fixture.ts`: Millimeter, Grundstück 500 km östlich und 5600 km nördlich, zwei Geschosse, rote halbtransparente Wand im EG, Baugruppe mit Stab im OG): Einheit, Koordinaten auf den Millimeter, Geschosse, Baugruppe, Farbe, Deckkraft, GUID; Schnitt der Wand als geschlossenes Rechteck mit 0,8 m²; die eigene IFC-Ausgabe (Wand 8 m mit zwei Fenstern) kommt mit Maßen zurück, auf Brüstungshöhe + 0,5 m ist die Wand an beiden Öffnungen durchtrennt; Ablehnungen.

## Stand

I0 und I1 fertig. Offen: I2 (Referenz im Modell, 3D, Grundriss), I3 (Werkzeug, Einstellungen, Browser-Abnahme). Eine echte Archicad-Datei liegt noch nicht vor; „IFC als Referenz“ gilt erst als erfüllt, wenn eine solche fremde Datei funktioniert.
