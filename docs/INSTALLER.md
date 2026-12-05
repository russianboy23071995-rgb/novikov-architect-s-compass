# Logo, Installer, Startbildschirm und Programmoberfläche (IN1, LG1–LG4, LO1–LO3)

Stand: 05.12.2026.

- IN1, 04.12.2026: Programmsymbol, deutscher Installer, Begrüßungsbild.
- LG1–LG4, Nutzerauftrag vom 05.12.2026: „Installer eigentlich nur ein Milchglaspanel, und sobald die Installation läuft, soll ein Architekturbild dargestellt werden und mein Logo N neben dem Ladebalken sichtbar“. Das Logo ist „mein schwarzes N auf weißem Hintergrund“. Dazu kommt ein Startbildschirm des Programms.
- LO1–LO3, Nutzerauftrag vom 05.12.2026: das N auch in der Programmoberfläche und im Favicon.

## LG1 – Logo und Programmsymbol

Das Logo ist ein schwarzes N mit einer grauen Maßleiste links. Die Leiste hat fünf Teilstriche: oben und unten lang, in der Mitte mittel, dazwischen kurz. Es ist nach dem Bild des Nutzers als Vektorgrafik nachgezeichnet: `desktop/build/logo.svg`. Die Maße sind vom Bild übernommen: N 274–482 × 186–449, Leiste bei x 221.

Das **Programmsymbol** ist eine weiße Kachel mit abgerundeten Ecken und feinem grauem Rand, darauf das Logo. Bis 48 px zeigt es nur das N ohne Maßleiste, weil die Leiste dort nicht mehr lesbar ist. Es gilt für das Programm (`NOVIKOV CAD.exe`), die Verknüpfungen, den Installer, die Deinstallation, das Fenster und die Taskleiste. Auf dem Mac gilt es für die App (`icon.png`, 512 px).

## LG2 – Installer (Windows, NSIS)

- **Milchglas:** Begrüßungsbild (164 × 314 px) und Kopfbild (150 × 57 px) sind helles Milchglas.
  - Hinter einem milchigen Schleier liegt die Architekturzeichnung stark verschwommen, dazu kommen ein feines Korn und ein weiches Licht.
  - Darauf stehen das N und „NOVIKOV · CAD · BIM“.
  - Die Seitenfarbe ist derselbe Glaston (`MUI_BGCOLOR F3F5F7`), damit Bild und Seite ineinander übergehen.
- **Während der Installation** zeigt die Fortschrittsseite oben groß eine Architekturzeichnung.
  - Die Zeichnung: ein Haus in Isometrie mit auskragendem Obergeschoss, Glasbändern, Terrasse, Schattenschraffur, Bäumen, Raster und Maßketten (18,00 und 6,45).
  - Darunter steht links das **N**, rechts daneben die Statuszeile und der **Ladebalken**.
  - Die Liste „Details anzeigen“ ist ausgeblendet.
- Die Zeichnung ist im Skript selbst gezeichnet. Es wurde kein Bild heruntergeladen.
- Texte und Ablauf sind wie bisher: Willkommen → Installationsoption → Zielverzeichnis → Installieren → Fertig, alles auf Deutsch.

Technik: `desktop/build/installer.nsh`. Das Makro `customPageAfterChangeDir` hängt die Funktion `novikovProgressShow` an die Fortschrittsseite. Die Funktion macht Folgendes:

- Sie misst die Seite.
- Sie wählt das Bild für 100, 150 oder 200 % Anzeigegröße.
- Sie legt zwei Bildfelder (STATIC mit SS_BITMAP) an und lädt die Bilder genau in deren Größe.
- Sie setzt Statuszeile (1006) und Ladebalken (1004) neben das N.

## LG3 – Startbildschirm

Beim Programmstart erscheint sofort ein kleines rahmenloses Fenster (340 × 260). Es zeigt das Logo, „NOVIKOV · CAD · BIM“ und einen schmalen laufenden Balken.

- Unter **Windows 11** (ab 22H2) ist es echtes Milchglas: Windows-Acrylic, darüber ein heller Schleier. Unter Windows 10 und auf dem Mac ist es weiß.
- Das Hauptfenster erscheint erst, wenn die Oberfläche gezeichnet und fertig geladen ist. Dann schließt sich der Startbildschirm. Er bleibt mindestens 0,9 s stehen, damit er nicht nur aufblitzt. Spätestens nach 20 s erscheint das Hauptfenster in jedem Fall.
- Die Seite des Startbildschirms ist in sich geschlossen:
  - Sie hat kein Skript (`javascript: false`) und lädt nichts nach (CSP `default-src 'none'`).
  - Das Logo ist eingebettet.
  - Ein Logo mit Skript oder Links wird abgelehnt.
- Fehlt `logo.svg`, startet das Programm wie bisher ohne Startbildschirm.

Code:

- `desktop/splash-page.ts` (`splashHtml`, `supportsAcrylic`, Tests in `desktop/splash-page.test.ts`)
- `desktop/main.ts` (`createSplash`, `createWindow` mit `reveal`)
- `scripts/desktop.mjs` kopiert `logo.svg` neben `main.js`.

## LO1–LO3 – Favicon und Programmleiste

- **Favicon:** Es ist dieselbe weiße Kachel mit dem N wie das kleine Programmsymbol. `public/favicon.svg` bleibt in jeder Größe scharf. `public/favicon.png` (32 px) ist der Ersatz für Browser ohne SVG-Favicon. Beide zeichnet `scripts/installer-art.cjs`, eingebunden sind sie in `src/routes/__root.tsx`.
- **Programmleiste:** Vor dem Wort „NOVIKOV“ oben links steht das schwarze N, 14 px hoch. Die Maßleiste fehlt dort, weil sie bei dieser Größe nicht lesbar ist. Code: `src/components/cad/BrandMark.tsx`, die Form steht in `src/components/cad/brand-mark.ts`.
- **Absicherung:** `brand-mark.test.ts` prüft, dass das N der Leiste und des Favicons genau das N aus `desktop/build/logo.svg` ist.
- **Abnahme (05.12.2026):** im Browser geprüft. Das N steht 14 × 14 px vor „NOVIKOV“, `/favicon.svg` wird als `image/svg+xml` geliefert. Fotos: `6-Programmleiste-mit-N.png` und `7-Favicon.png` im Abnahmeordner.

## Dateien

| Datei                                         | Inhalt                                                    |
| --------------------------------------------- | --------------------------------------------------------- |
| `desktop/build/logo.svg`                      | das Logo (Quelle für alle Bilder und den Startbildschirm) |
| `desktop/build/icon.ico`                      | Symbol in 16, 24, 32, 48, 64, 128 und 256 px (PNG im ICO) |
| `desktop/build/icon.png`                      | Symbol 512 px (Mac, Fenster)                              |
| `desktop/build/installerSidebar.bmp`          | Begrüßungsbild (Milchglas), 24-Bit-BMP                    |
| `desktop/build/installerHeader.bmp`           | Kopfbild (Milchglas), 24-Bit-BMP                          |
| `desktop/build/installerArchitecture*.bmp`    | Architekturzeichnung der Fortschrittsseite, 1×, 1,5×, 2×  |
| `desktop/build/installerLogo*.bmp`            | das N neben dem Ladebalken, 1×, 1,5×, 2×                  |
| `desktop/build/*.png` (Sidebar, Header, Arch) | dieselben Bilder als PNG zum Ansehen                      |
| `public/favicon.svg`, `public/favicon.png`    | Favicon (Kachel mit N), aus `installer-art.cjs`           |
| `desktop/build/installer.nsh`                 | Seitenfarbe, Willkommensseite, Fortschrittsseite          |
| `scripts/installer-art.cjs`                   | zeichnet alle Bilder neu                                  |

Neu zeichnen (z. B. nach einer Änderung am Logo):

```
node_modules/electron/dist/electron.exe scripts/installer-art.cjs
```

Das Skript zeichnet die Bilder als SVG und rastert sie mit Electron. Dafür ist keine neue Abhängigkeit nötig. Ohne Grafikkarte kann Electron kein durchsichtiges Fenster zeichnen. Deshalb wird jedes Bild einmal auf Schwarz und einmal auf Weiß gezeichnet, und die Transparenz ergibt sich aus der Differenz.

`electron-builder.yml`:

- `directories.buildResources: ../desktop/build`, `win.icon`, `mac.icon`
- im Block `nsis` die Sprache 1031 mit `installerLanguages: [de_DE]` und die Bilder

Wichtig: Mit `multiLanguageInstaller: false` fällt electron-builder auf Englisch zurück. Deshalb steht dort eine Liste mit nur Deutsch.

## Abnahme (05.12.2026)

- Installer gebaut (`release/NOVIKOV-CAD-Setup-0.1.0.exe`), Starttest des Programms bestanden.
- **Echter Installer:** Willkommen und Zielverzeichnis aufgenommen, danach vor dem Installieren beendet. Zu sehen waren das Milchglas-Begrüßungsbild mit N, das Kopfbild mit N und das Symbol in der Titelleiste.
- **Fortschrittsseite:** aufgenommen mit einem Vorschau-Installer.
  - Er nutzt dasselbe `installer.nsh` und dieselben Bilder, installiert aber nichts.
  - Zu sehen waren die Architekturzeichnung über die ganze Breite, das N links und daneben Statuszeile und Ladebalken.
  - Den echten Installer habe ich nicht durchlaufen lassen, damit die vorhandene Installation des Nutzers unberührt bleibt.
- **Startbildschirm:** aus dem gebauten Programm aufgenommen, mit einem eigenen Testprofil. Er erscheint nach etwa 0,24 s, das Hauptfenster nach etwa 1,2 s. Windows 11 zeigt das Acrylic-Milchglas.
- Nicht aufgenommen: die Seite „Fertig“, die Deinstallation, Windows 10 und der Mac.

## Grenzen

- **Der Installer kann kein echtes Milchglas.** NSIS kann den Desktop hinter dem Fenster nicht durchscheinen lassen. Das Glas ist ein gezeichnetes Bild. Echtes Milchglas hat nur der Startbildschirm.
- **Fenstergröße und Grundform des Installers** bleiben, wie NSIS sie vorgibt. Der Ladebalken hat die Windows-Farbe (grün).
- **Der Installer ist weiter nicht signiert.** Windows SmartScreen zeigt beim ersten Start „Der Computer wurde durch Windows geschützt“ und „Unbekannter Herausgeber“. Abhilfe ist ein Code-Signing-Zertifikat, das ist ein eigener Schritt.
- Die Installationsoption meldet „Neuinstallation“ auch dann, wenn schon eine Version installiert ist. Die vorhandene Installation wird trotzdem ersetzt, das ist der Text von electron-builder.
