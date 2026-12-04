# NOVIKOV CAD – Zwischenstand

Kurze Übersicht für dich: Was gibt es, was kommt als Nächstes, was wartet auf dich? Wird nach jedem
Auftrag nachgezogen. Verbindlich bleiben der Masterplan (Kopf und §9) und
`docs/STATUS_ANFORDERUNGEN.md`. Den Verlauf jedes PRs findest du in `docs/STATUSPROTOKOLL.md`,
die frühere lange Fassung dieser Datei in `docs/archiv/ZWISCHENSTAND_BIS_PR720.md`.

**Stand:** 04.12.2026 · main nach PR762 · 1965 automatische Tests grün

## Gerade aktiv

- Aktiv: WoFlV-Schnittstelle (docs/WOFLV_SCHNITTSTELLE.md, Nutzerauftrag 04.12.2026). Die CAD soll neben der Excel-Datei eine Datei .woflv.json schreiben, aus der das WoFlV-Programm Raumkarten mit Skizze druckt. WS1 (PR758): Jede Teilfläche des Rechenwegs kennt ihre Form und ihre Ecken im Rahmen des Raums. WS2 mit WS4 (PR759): Jeder Abzug hat Buchstaben A, B, C, eine Art (Höhe, Stütze, Treppe, Raumanteil, Eingabe) und seine Teile mit Ecken. WS3 (PR760, Schema 75): Schraffuren tragen eine Abzugsart mit Bezeichnung und Vorgabefaktor, der Plan zeigt sie bei gewählter Schraffur. WS5 (PR761): Die Datei .woflv.json wird als reine Funktion gebaut, mit Wohn-/Nutzfläche je Raum (WS8); WS6 (PR762): Knopf „Für WoFlV exportieren (.json)“ in beiden Raumlisten. Davor erledigt: Raumliste mit Rechenweg, Excel-Export, vereinfachter Liste über Schraffuren (R1–R6, PR751–757). Archicad-Abnahmen sind aufgeschoben.

## Was das Programm heute kann (Kurzfassung)

- **Bauteile:** Wände (mit Schichtaufbau, Bauzustand, Trimmen an Dächern), Fenster und Türen als Bauteile, Decken mit Durchbrüchen, Dächer, Räume mit Höhen, Stützen, Treppen, Geländer, Gelände, Objektbibliothek, freie Bauteile, Dachflächenfenster.
- **Zeichnen und Pläne:** Linien, Schraffuren, Maßketten, Höhenkoten, Texte; Abbilder, Schnitte, Ansichten, Layoutbuch mit Plankopf, maßhaltiges PDF.
- **Auswertung:** Wohnfläche nach WoFlV mit Bericht, Bauteil- und Mengenliste.
- **Austausch:** IFC-Export (in Archicad geprüft), IFC-Import als Referenz oder Bauteile, DXF-, PDF- und Bildunterlagen.
- **Text und Sprache:** Fragen an das Modell und modellweite Änderungen mit Vorschau (lokal, ohne KI-Dienst).
- **Oberfläche:** Milchglas nach Variante 2, Elementmenü mit Symbolen, 3D weiß mit Kontur.

## Als Nächstes (Gesamtkarte vom 10.11.2026, Masterplan §6)

1. **Phase 1 Dateisicherheit:** Warnung beim Schließen, Dateiname mit Projektname, Rückfrage bei vorhandener Wiederherstellung, gestaffelte Sicherungen, Tab-Sperre, dauerhafter Speicher. Mit der Desktop-Entscheidung kommt danach echtes Speichern in die Datei.
2. **Phase 2 Leistung:** Mausbewegung ohne Neuaufbau des ganzen Arbeitsbereichs, Wandkonturen linear statt quadratisch, kein 3D-Stocken nach dem Drehen.
3. **Phase 3 Befehlsschicht:** ein gemeinsamer Weg für Maus, Eigenschaften, Text und Sprache; Wände und Räume per Befehl anlegen – Grundstein für den autonomen Entwurf.
4. **Phase 4 Struktur, Phase 5 später:** `CadWorkspace` entlasten, ungenutzte Pakete entfernen, Grundriss zeichnet nur den sichtbaren Ausschnitt.

## Wartet auf deine Entscheidung

- Desktop-Programm ist entschieden (10.11.2026); offen sind Rahmenwerk, unterstützte Systeme und Dateiendung (vor dem Datei-Port in Phase 1).
- Spracheingabe: Browser-Erkennung behalten (Ton kann an einen Cloud-Dienst gehen) oder lokale Erkennung – Gespräch vereinbart.
- Public Beta: Lizenz, Konto, Homepage, Datenschutz, SBOM.

## Bewusst zurückgestellt

- Bebauungsplan/PDF-Auswertung (L19) pausiert.
- Wandbewegung x/y/Achse abgleichen (seit 24.10.), wandweiser 3D-Neuaufbau (B1/B2).

## Vor einer Veröffentlichung noch zu prüfen (Testumgebung fehlt)

- Echter voller Speicher, mehrere Tabs gleichzeitig, Dauerlauf ≥ 2 Stunden, Grafikkarten- und Prozessspeicher.
