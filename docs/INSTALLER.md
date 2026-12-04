# Installationsfenster und Programmsymbol (IN1)

Stand: 04.12.2026, Nutzerauftrag vom selben Tag („Eigenes Programmsymbol“, „Deutsch und Begrüßungsbild“).

## Programmsymbol

Das Symbol greift das „N“ des Favicons auf: ein helles N mit überstehenden Konstruktionslinien auf einer dunkelblauen Kachel mit feinem Raster, oben rechts ein kleiner goldener Stern (der Stern der Statusleiste, `docs/EASTER_EGG.md`). Für 16, 24 und 32 px ist es ohne Raster und Konstruktionslinien und mit kräftigeren Strichen gezeichnet, damit es klein lesbar bleibt.

Es gilt für das Programm (`NOVIKOV CAD.exe`), die Verknüpfungen, den Installer, die Deinstallation, das Fenster und die Taskleiste. Auf dem Mac gilt es für die App (`icon.png`, 512 px).

## Installer (Windows, NSIS)

- **Deutsch:** alle Seiten, Knöpfe und Meldungen. Fenstertitel „Installation von NOVIKOV CAD“.
- **Willkommensseite** mit Begrüßungsbild links (164 × 314 px): Symbol, „NOVIKOV · CAD · BIM“ und unten ein Stück Sternenhimmel mit Milchstraße. Der Text sagt, dass nur für das eigene Benutzerkonto installiert wird, keine Administratorrechte nötig sind und eine vorhandene Version ersetzt wird, während die Projekte bleiben.
- **Kopfbild** oben rechts auf den folgenden Seiten (150 × 57 px): „NOVIKOV CAD · BIM“ und das Symbol.
- Ablauf wie bisher: Willkommen → Installationsoption (für mich / für alle) → Zielverzeichnis → Installieren → Fertig. Dasselbe Begrüßungsbild hat auch die Deinstallation.

## Dateien

| Datei                                   | Inhalt                                                    |
| --------------------------------------- | --------------------------------------------------------- |
| `desktop/build/icon.ico`                | Symbol in 16, 24, 32, 48, 64, 128 und 256 px (PNG im ICO) |
| `desktop/build/icon.png`                | Symbol 512 px (Mac, Fenster)                              |
| `desktop/build/installerSidebar.bmp`    | Begrüßungsbild, 24-Bit-BMP, wie NSIS es verlangt          |
| `desktop/build/installerHeader.bmp`     | Kopfbild, 24-Bit-BMP                                      |
| `desktop/build/*.png` (Sidebar, Header) | dieselben Bilder als PNG zum Ansehen                      |
| `desktop/build/installer.nsh`           | Willkommensseite und ihr Text                             |
| `scripts/installer-art.cjs`             | zeichnet alle Bilder neu                                  |

Neu zeichnen (z. B. nach einer Änderung am Motiv):

```
node_modules/electron/dist/electron.exe scripts/installer-art.cjs
```

Das Skript zeichnet die Bilder als SVG und rastert sie mit Electron. Dafür ist keine neue Abhängigkeit nötig. Ohne Grafikkarte kann Electron kein durchsichtiges Fenster zeichnen. Deshalb wird jedes Bild einmal auf Schwarz und einmal auf Weiß gezeichnet, und die Transparenz ergibt sich aus der Differenz.

`electron-builder.yml`: `directories.buildResources: ../desktop/build`, `win.icon`, `mac.icon`, im Block `nsis` die Sprache 1031 mit `installerLanguages: [de_DE]` und die Bilder. Wichtig: Mit `multiLanguageInstaller: false` fällt electron-builder auf Englisch zurück. Deshalb steht dort eine Liste mit nur Deutsch. `scripts/desktop.mjs` kopiert `icon.png` neben `main.js`, `desktop/main.ts` nimmt es als Fenstersymbol.

## Abnahme (04.12.2026)

- Installer gebaut (`release/NOVIKOV-CAD-Setup-0.1.0.exe`), Starttest des Programms bestanden.
- Installer gestartet und die ersten drei Seiten aufgenommen: Willkommen mit Begrüßungsbild, Installationsoption („Nur für mich“ vorgewählt), Zielverzeichnis. Alles auf Deutsch, Kopfbild und Symbol in der Titelleiste. Danach abgebrochen, ohne zu installieren.
- Die Seiten „Installieren“ und „Fertig“ sowie die Deinstallation sind nicht aufgenommen.

## Grenzen

- Der Installer ist weiter **nicht signiert**. Windows SmartScreen zeigt beim ersten Start „Der Computer wurde durch Windows geschützt“ und „Unbekannter Herausgeber“. Abhilfe ist ein Code-Signing-Zertifikat, das ist ein eigener Schritt.
- Die Installationsoption meldet „Neuinstallation“ auch dann, wenn schon eine Version installiert ist. Die vorhandene Installation wird trotzdem ersetzt, das ist der Text von electron-builder.
