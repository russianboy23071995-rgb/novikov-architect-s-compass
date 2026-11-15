# NOVIKOV CAD – Zwischenstand

Kurze Übersicht für dich: Was gibt es, was kommt als Nächstes, was wartet auf dich? Wird nach jedem
Auftrag nachgezogen. Verbindlich bleiben der Masterplan (Kopf und §9) und
`docs/STATUS_ANFORDERUNGEN.md`. Den Verlauf jedes PRs findest du in `docs/STATUSPROTOKOLL.md`,
die frühere lange Fassung dieser Datei in `docs/archiv/ZWISCHENSTAND_BIS_PR720.md`.

**Stand:** 15.11.2026 · main nach PR757 · 1947 automatische Tests grün

## Gerade aktiv

- Aktiv: Raumliste mit Rechenweg und Excel-Export (docs/RAUMLISTE.md, Nutzerauftrag 14.11.2026). Das Programm zerlegt jeden Raum in Rechtecke und Dreiecke und führt Abzüge für Dachschrägen, Balkone und Terrassen (R1, PR751). Es schreibt daraus eine Excel-Datei im Aufbau des bisherigen Archicad-Exports, ohne Zusatzpaket (R2, PR753). Die Raumliste zeigt je Raum den Rechenweg, markiert Räume, die das WoFlV-Programm nicht lesen könnte, und exportiert die Datei über den Knopf „Excel für WoFlV exportieren“ (R3, PR754). Sie liegt im Navigator unter „Berechnungen“ und öffnet im Tab des Layoutbuchs (R4, PR755). Raumnummern vergibt nur noch das Programm (R5, PR756). Eine zweite, vereinfachte Raumliste zieht nur ab, was Schraffuren mit „Abziehen von Raumfläche“ überdecken (R6, PR757, Schema 74). Offen: Test mit dem WoFlV-Programm des Nutzers. Erledigt am 13.11.2026: Wandknoten mit Füllstück, Bemaßung anklicken und Hinweis „nicht mehr aktuell“, KI-Anschluss über MCP mit Verbindung zur Claude Desktop-App. Archicad-Abnahmen sind aufgeschoben.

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
