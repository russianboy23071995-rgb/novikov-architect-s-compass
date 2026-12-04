# PDF als Unterlage (L23 Teil 2)

Eine PDF-Seite wird zur Bildunterlage: Das Werkzeug **Bildunterlage** nimmt neben PNG und JPEG auch PDF an. Die Seite wird mit pdf.js in ein Rasterbild umgerechnet und danach genau wie ein Scan behandelt (Deckkraft, Graustufen, Sperren, Kalibrieren, Ausrichten, Layouts: siehe `docs/BILDUNTERLAGE.md`).

## Abhängigkeit

`pdfjs-dist` 6.4.299 (Apache-2.0, Mozilla), mit Zustimmung installiert. Seine optionale Abhängigkeit `@napi-rs/canvas` 1.1.0 (MIT) kam beim Installieren mit; sie läuft nur unter Node.js und bleibt auf Wunsch, damit Tests eine PDF-Seite auch ohne Browser rendern können (P3). Im Browser braucht die App sie nicht.

pdf.js lädt erst, wenn eine PDF gewählt wird (eigener Teil im Build, rund 430 kB, dazu der Worker mit 1,3 MB). Wer keine PDF öffnet, lädt nichts davon.

## P1 – Seite rastern, Größe aus dem Papier

- **Erkennung:** Dateityp `application/pdf` oder Endung `.pdf`; der Inhalt muss mit `%PDF-` beginnen (bis 1024 Byte Vorlauf erlaubt). Höchstens 64 MiB.
- **Rastern:** erste Seite mit 200 dpi auf weißem Grund, Drehung der Seite (`/Rotate`) eingerechnet. Ein großes Blatt wird auf höchstens 16 Millionen Pixel verkleinert (A0 bei 200 dpi wären 62 Millionen), danach gespeichert wie ein Scan: PNG, bei mehr als 10 MiB JPEG.
- **Größe:** Eine PDF kennt ihr Papierformat. Nach der Wahl stellt das Werkzeug auf „Maßstab (Papiergröße der PDF)“; das dpi-Feld entfällt. Breite der Unterlage = Papierbreite × Maßstab, z. B. A3 quer (420 mm) bei 1:100 = 42 m, unabhängig davon, wie fein gerastert wurde. „Breite in Metern“ bleibt wählbar.
- **Anzeige:** In der Werkzeugleiste steht z. B. „PDF Seite 1 von 2 · Papier 420 × 297 mm (A3 quer) · 42,00 × 29,69 m“. ISO-Formate A0–A4 werden auf 2 mm genau erkannt.

Code: `src/interop/images/pdf.ts` (`isPdf`, `pdfRenderScale`, `paperMm`, `paperName`, `importPdfPage`), `storeRaster` in `src/interop/images/import.ts` (gemeinsam mit dem Bildimport), `underlayMetresPerPixel(…, paperWidthMm)` in `src/application/references/underlay-size.ts`, `useImageImport.ts`, `UnderlayToolFields.tsx`. Test: `src/interop/images/pdf.test.ts`.

**Browser-Abnahme:** eine selbst erzeugte A3-quer-PDF mit zwei Seiten, darauf ein Rechteck 100 × 50 mm bei 50/50 mm. Nach der Wahl: „Seite 1 von 2 · 420 × 297 mm (A3 quer) · 42,00 × 29,69 m“. Platziert: Unterlage 42 m breit, 3307 × 2338 px, das Rechteck 10,0 m lang und 5,0 m vom Rand. Keine Fehler in der Konsole.

## P2 – Seitenwahl, Auflösung, Schriften und Decoder

- **Seitenwahl:** Bei mehrseitigen PDFs zeigt die Werkzeugleiste ein Feld „Seite“ und eine Leiste mit Vorschaubildern der ersten 24 Seiten (je höchstens 96 px, nacheinander gerendert, damit Seite 1 sofort steht). Ein Klick auf eine Vorschau oder eine Seitenzahl rastert diese Seite; Papiergröße und Maße passen sich an. Die PDF bleibt dafür geöffnet, bis die Unterlage gesetzt oder abgebrochen ist.
- **Auflösung:** Auswahl „Rasterung“ mit 150, 200 (Standard) und 300 dpi. Die Größe im Plan bleibt dabei gleich, weil sie aus dem Papier kommt; nur die Schärfe ändert sich. Auch 300 dpi bleibt in den 16 Millionen Pixeln (A3 hoch: 3363 × 4756 statt 3508 × 4961 px).
- **Schriften:** Nicht eingebettete Standardschriften (Helvetica, Times, Courier, Symbol, ZapfDingbats) kommen aus dem Paket `pdfjs-dist/standard_fonts` (Liberation und Foxit, freie Lizenzen), nicht vom System. Dieselbe PDF sieht damit auf jedem Rechner gleich aus.
- **Decoder:** JPEG 2000 (OpenJPEG) und JBIG2, wie sie in Scan-PDFs vorkommen, laden als WebAssembly aus `pdfjs-dist/wasm`. Die JavaScript-Ersatzdecoder des Pakets sind nicht eingebunden (pdf.js lädt sie nur über eine Ordner-URL); ohne WebAssembly bleiben solche Bilder leer.
- Alle Hilfsdateien werden beim Build als eigene Dateien mitgeliefert und erst geladen, wenn pdf.js sie braucht. Nichts kommt aus dem Netz.

Code: `src/interop/images/pdf-browser.ts` (`openPdfFile`, `BundledData`), `rasterizePdfPage`, `pdfPageInfo` und `thumbnailScale` in `src/interop/images/pdf.ts`, `choosePdf` in `useImageImport.ts`, `UnderlayToolFields.tsx`.

**Browser-Abnahme:** dreiseitige PDF (A3 quer, A3 hoch, A4 hoch) mit Text in nicht eingebetteter Helvetica. Drei Vorschauen erscheinen; Seite 2 gewählt: „Seite 2 von 3 · 297 × 420 mm (A3 hoch) · 29,70 × 42,01 m“. Mit 300 dpi gesetzt: 3363 × 4756 px, 29,7 m breit. Der Text „Seite 2 Helvetica“ ist in der Unterlage lesbar; geladen wurde `LiberationSans-Regular.ttf` aus dem Paket.

## P3 – Rundlauf

`src/interop/images/pdf-roundtrip.test.ts` schreibt mit dem PDF-Export der App (`writePdf`) eine dreiseitige PDF, öffnet sie mit pdf.js unter Node und rastert sie mit `@napi-rs/canvas` über dieselbe Funktion `rasterizePdfPage` wie im Browser. Geprüft:

- A3 quer bei 200 dpi: 3307 px breit, als „A3 quer“ erkannt; ein 100-mm-Strich ab 50 mm misst bei 1:100 auf der Unterlage 10 m ab 5 m, auf zwei Pixel (2 cm) genau.
- A4 hoch bei 150 dpi und 1:50: ein 50-mm-Strich misst 2,5 m.
- A0 bei 300 dpi (140 Millionen Pixel) wird innerhalb der 16 Millionen gerastert.
- Eine Seite, die es nicht gibt, meldet „Seite 4 gibt es nicht“.

Die Speicherung als PNG/JPEG (`storeRaster`) braucht den Browser-Canvas und ist im Browser abgenommen.

## Grenzen

- Die Höhe wird auf ganze Pixel abgerundet (A3: 29,693 statt 29,700 m, 0,02 %). Die Breite ist exakt.
- Vorschauen gibt es für die ersten 24 Seiten; spätere Seiten wählt man über die Seitenzahl.
- Farbprofile (ICC) rechnet pdf.js ohne das qcms-Modul nicht um; Farben können leicht abweichen. Für eine Nachzeichen-Unterlage unerheblich.
- Die JPEG-2000- und JBIG2-Decoder sind eingebunden, aber mangels Beispieldatei nicht mit einem echten Scan geprüft.
- Als Unterlage bleibt die Seite ein Bild. Linien im Modell macht „Datei → Importieren → PDF…“ (docs/PDF_VEKTORIMPORT.md).
