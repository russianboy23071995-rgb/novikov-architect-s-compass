# PDF als 2D-Linien (PV1–PV4)

Stand: 04.12.2026. **Datei → Importieren → PDF…** zerlegt eine PDF-Seite in 2D-Linien und Texte auf einer eigenen Ebene „PDF: Dateiname S. n“. Wofür: Die Innenecken der Wände lassen sich mit dem Fang exakt treffen, ein Raum wird mit dem Raumwerkzeug von Innenecke zu Innenecke nachgezeichnet.

Daneben bleibt die PDF als **Bildunterlage** (Werkzeug Bildunterlage, `docs/PDF_UNTERLAGE.md`), etwa für Scans. Eine gescannte PDF enthält keine Linien, nur ein Bild; der Import sagt das und bietet „Als Bildunterlage einfügen“ an.

Keine neue Abhängigkeit: pdf.js ist seit der PDF-Unterlage im Programm. Hinzugekommen ist nur das Auslesen der Zeichenbefehle (`getOperatorList`) und der Texte (`getTextContent`).

## PV1 – Leser

`src/interop/pdf-vectors/extract.ts` (`extractPdfVectors`, `readPdfPageVectors`, `pdfPointMetres`). Die Seite kommt im Format eines gelesenen DXF heraus (`DxfContent`), die Übernahme ins Modell ist die des DXF-Imports.

| PDF                                          | Übernahme                                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Linien, Polylinien, Rechtecke (`m l re h`)   | Linie oder Polylinie; geschlossene bleiben geschlossen                                                |
| Kurven (kubisch, quadratisch)                | Polylinie, Stücke weichen höchstens 0,05 pt (≈ 0,02 mm auf dem Papier) von der Kurve ab, höchstens 64 |
| gezeichnete Linie (`S`, `B` …)               | Farbe, Strichstärke in mm auf dem Papier, gestrichelt                                                 |
| nur gefüllte Fläche (`f`, `f*`), z. B. Wände | ihr **Umriss** als geschlossene Linie, 0,1 mm, Farbe der Füllung; Ebene im Import „Flächen“           |
| Text                                         | Text mit Höhe und Drehung, unten links ausgerichtet                                                   |
| Bilder, Verläufe                             | übergangen und gezählt                                                                                |
| weiße Linien und Flächen                     | übergangen (sie decken ab, sind keine Kanten)                                                         |
| dieselbe Linie mehrfach gezeichnet           | einmal; liegt eine gezeichnete Linie auf dem Umriss einer Füllung, bleibt die Linie mit ihrer Farbe   |
| Linien ganz außerhalb der Seite              | übergangen                                                                                            |

- **Lage:** Verschiebungen und Drehungen im Inhalt (`cm`, `q`/`Q`, Formulare) und die Drehung der Seite (`/Rotate`) sind eingerechnet. Ursprung ist die **obere linke Ecke der Seite**, y zeigt nach oben.
- **Maßstab:** Meter je PDF-Punkt = 0,0254 / 72 × Maßstabszahl. Bei 1:100 werden 10 mm auf dem Papier 1 m im Modell.
- **Genauigkeit:** pdf.js liefert die Punkte als 32-Bit-Zahlen; auf einem A0-Blatt bei 1:100 sind das unter 0,01 mm im Modell. Die eigentliche Grenze ist die Datei: Ein CAD-Programm schreibt die Koordinaten meist mit drei Nachkommastellen eines Punkts (0,035 mm bei 1:100).
- **Clipping** wird nicht ausgewertet: Was ein Plan außerhalb eines Ausschnittfensters noch enthält, kommt mit (auf der eigenen Ebene leicht zu löschen).

Tests: `src/interop/pdf-vectors/extract.test.ts`. Eine Plan-PDF wird mit dem PDF-Export des Programms geschrieben und mit pdf.js unter Node gelesen: gefüllte Wand mit Innenumriss, rote Raumlinie (doppelt gezeichnet), gestrichelte Achse, Kreis aus Béziers, weiße Maske, Text. Bei 1:100 werden die 90 × 50 mm des Innenumrisses 9,0000 × 5,0000 m (auf 0,1 mm). Dazu Drehung, gesicherte Zustände, Formulare und eine um 90° gedrehte Seite.

## PV2 – Datei → Importieren → PDF…

Der Eintrag steht im Menü Datei unter Importieren, vor DXF und IFC. Danach zeigt die Werkzeugleiste:

- **Seite** (bei mehrseitigen PDFs),
- **Maßstab des Plans** 1 : … (Vorschläge 50, 100, 200, 500; jede Zahl ist möglich; gilt mit Enter oder beim Verlassen des Felds),
- **zusätzlich als Bildunterlage**: Die Seite wird außerdem gerastert (200 dpi) und halbtransparent und gesperrt unter die Linien gelegt, auf derselben Ebene. So lassen sich Linien und Original vergleichen; Ausblenden der Ebene blendet beides aus.
- die Übersicht, z. B. „grundriss-eg.pdf · Seite 1 · Papier 420 × 297 mm (A3 quer) · 42,00 × 29,70 m · 4 Linien (davon 2 Flächenumrisse) · 3 Texte · übergangen: doppelt gezeichnet 2“.

Ein Klick setzt die **obere linke Ecke des Blatts**, mit Fang. Der Import ist ein Rückgängig-Schritt. Eine Seite ohne Linien (Scan oder leer) bleibt gewählt, der Hinweis lautet „Seite 2 enthält keine Linien, nur ein Bild (Scan) oder nichts. Andere Seite wählen oder als Bildunterlage einfügen.“, daneben der Knopf **Als Bildunterlage einfügen**.

Grenzen wie beim DXF-Import: ab 20 000 Linien eine Warnung, über 100 000 wird die Seite abgelehnt.

Code: `useDxfImport.ts` (`beginPdf`, `choosePdfPage`), `PdfVectorFields` in `UnderlayToolFields.tsx`, `vectors` in `src/interop/images/pdf-browser.ts`, Menü in `TopToolbar.tsx`, Eingabe in `CadWorkspace.tsx`.

## PV3 – Import kalibrieren und ausrichten

Ist eine Linie oder ein Text einer **PDF- oder DXF-Import-Ebene** gewählt, hat ihr On-Demand-Menü:

- **Import kalibrieren:** zwei Punkte anklicken, die echte Länge eingeben (Zahl = Meter, wie bei der Bildunterlage). Alle Linien, Texte und Unterlagen der Ebene im Arbeitsgeschoss werden um den ersten Punkt skaliert. Für Pläne mit unbekanntem oder falschem Maßstab („nicht maßstäblich gedruckt“). Meldung z. B. „‚PDF: grundriss-eg.pdf S. 1‘ kalibriert: Faktor 1,005“.
- **Import an Linie ausrichten:** zwei Punkte auf einer Wand; die Ebene dreht um den ersten Punkt, bis die Wand waagerecht oder senkrecht liegt.

Eigene Elemente auf anderen Ebenen bleiben unverändert, auch ein schon gezeichneter Raum.

Code: `src/application/references/import-layer.ts` (`importLayerOf`, `previewLayerCalibration`, `previewLayerAlignment`), `useReferenceCalibration.ts`, `ReferenceCalibrationControls.tsx`. Tests: `src/application/references/import-layer.test.ts`.

## PV4 – Browser-Abnahme

Selbst erzeugte Plan-PDF, A3 quer, 1:100, zwei Seiten (Seite 2 leer): Außenwand 30 cm und Innenwand 11,5 cm als gefüllte Flächen, Außenumriss als Linie (doppelt gezeichnet), Türbogen gestrichelt, Texte „Wohnen“, „Schlafen“ und Planüberschrift.

- Über Datei → Importieren → PDF…: Übersicht wie oben, „4 Linien (davon 2 Flächenumrisse) · 3 Texte · übergangen: doppelt gezeichnet 2“. Gesetzt: Außenumriss 10,0000 × 8,0000 m, Innenumriss 9,4000 × 7,4000 m.
- **Raum nachgezeichnet:** Raumwerkzeug, Vieleck, jeweils etwa 10 cm neben die Innenecken geklickt. Der Fang setzt die Ecken exakt: 5,6425 × 7,4000 m, Grundfläche 41,75 m² (gerechnet 41,7546 m²). Bei der Übersichtszoomstufe liegen beide Kanten der 11,5-cm-Wand nur 2 Pixel auseinander; dort zuerst hineinzoomen, sonst fängt man die falsche Wandseite.
- Import kalibrieren: Außenbreite gemessen („Im Import jetzt: 10,00 m“), 10,05 eingegeben: Faktor 1,005, Umriss 36,18 m statt 36,00 m; der gezeichnete Raum bleibt.
- Seite 2: Hinweis und „Als Bildunterlage einfügen“, die Seitenwahl bleibt. Zurück auf Seite 1 mit „zusätzlich als Bildunterlage“: Bild (42,00 m breit, 50 %) und Linien deckungsgleich.
- Rückgängig entfernt alles wieder. In der Konsole stand einmal „document is not defined“ (ohne Herkunft, während des Hot-Reloads beim Umbau); gezielt nachgestellt (Lesen, Rastern, Schließen, PDF mit Text) trat sie nicht wieder auf.

## Grenzen

- Scans haben keine Linien; für sie bleibt die Bildunterlage. Linien aus Pixeln zu erkennen ist nicht Teil dieses Imports.
- Text, den ein Programm als Umrisse geschrieben hat, kommt als viele kleine Linien statt als Text.
- Wände kommen als 2D-Linien, nicht als Wandbauteile.
- Schraffurmuster einer Füllung (Musterfüllung) kommen nur als Umriss der Fläche, nicht als Musterlinien.
- Clipping-Pfade werden nicht ausgewertet (siehe PV1).
