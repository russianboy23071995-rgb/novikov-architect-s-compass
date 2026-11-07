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

## Grenzen (Stand P1)

- Nur die erste Seite und fest 200 dpi; Seitenwahl mit Vorschau und 150/200/300 dpi folgen in P2.
- Die Höhe wird auf ganze Pixel abgerundet (A3: 29,693 statt 29,700 m, 0,02 %). Die Breite ist exakt.
- Schriften, die nicht in der PDF eingebettet sind, ersetzt der Browser durch eigene; die Standardschriften von pdf.js sind noch nicht eingebunden. Bilder in JPEG 2000 oder JBIG2 (manche Scan-PDFs) brauchen die WebAssembly-Decoder von pdf.js, die ebenfalls noch nicht eingebunden sind. Beides ist für P2 vorgesehen.
- Vektoren der PDF werden nicht zu Linien im Modell, die Seite bleibt ein Bild. DXF/DWG ist ein eigener offener Punkt.
