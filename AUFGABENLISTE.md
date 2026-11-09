# NOVIKOV CAD – Aufgabenliste

Deine Arbeitsliste: Was ist offen, was wünschst du dir? **Du darfst diese Datei frei bearbeiten:** Punkte ergänzen, umformulieren, Priorität setzen, streichen. Ich lese sie, bevor ich dir einen nächsten Auftrag vorschlage, und hake Punkte ab, wenn sie gemergt sind.

So benutzt du sie:

- **Neuer Wunsch:** unten unter „Deine Wünsche“ eine Zeile nach der Vorlage anlegen. Ein Satz reicht. Details klären wir in der Änderungskarte.
- **Priorität:** in der Spalte „Prio“ `hoch`, `mittel` oder `später` eintragen (leer = noch nicht bewertet).
- **Auftrag geben:** z. B. „Nimm L07 aus der Aufgabenliste“. Vor jeder Umsetzung bekommst du wie gewohnt eine Änderungskarte.
- **Status:** `offen` · `Karte vorgelegt` · `in Arbeit` · `erledigt (PRnnn)` · `zurückgestellt` · `gestoppt`.

Verbindlich für die Umsetzung bleiben Masterplan und Register. Ein Wunsch aus dieser Liste wird beim Auftrag dort eingetragen.

**Stand:** 09.11.2026 · main nach PR710

## Deine Wünsche

| ID  | Wunsch                                                                                                                    | Prio | Status                                                  | Notiz                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------- | ---------------------------------------------- |
| W05 | Navigator, Werkzeugeigenschaften, Werkzeugkasten gläsern über durchgehender Zeichenfläche                                 |      | erledigt (PR524)                                        | docs/GLAS_PALETTEN.md                          |
| W04 | Wanddarstellung: Schnittfarbe wählbar (grau/schwarz/weiß/eigene) unter View; Bauzustand Bestand/Neubau/Abbruch            |      | erledigt (PR520–521), Archicad-Prüfung IFC-Status offen | docs/SCHNITTDARSTELLUNG.md, docs/BAUZUSTAND.md |
| W03 | On-Demand-Menü und Eingabefenster kleiner, Position merken; Eingabe ohne Knöpfe; Piktogramme folgen                       |      | erledigt (PR519), Piktogramme offen                     | docs/HILFSFENSTER.md                           |
| W02 | Jedes Werkzeug mit eigenem Einstellungsfenster; Doppelklick auf Werkzeug oder Element öffnet es                           |      | erledigt (PR517–518)                                    | docs/EINSTELLUNGSFENSTER.md                    |
| W01 | Polygon-Regeln 1–7 (Ecken bewegen/löschen, Schließen am Startpunkt, Decke als Kontur, Fangpunkt-Namen, Standardgeschosse) |      | erledigt (PR495–498)                                    | docs/POLYGON_REGELN.md                         |

## Bauteile und Fachmodell

| ID  | Aufgabe                                                                                                          | Prio | Status                                                                                                                                                                               | Bezug              |
| --- | ---------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ |
| L01 | Mehrgeschossige Wände (z. B. EG bis 3. OG, Fensterfronten über Geschosse), gestapelte Wände wirken als eine Wand |      | erledigt: M1–M6 (PR677–681), docs/MEHRGESCHOSS.md; Stützen und Treppen über Geschosse später | Vision 27.10., A08 |
| L02 | Gast-Anzeige: Wände anderer Geschosse im Grundriss zeigen, wenn sie die Schnittebene (≈ 1 m) durchdringen        |      | erledigt: Gastwände im Grundriss mit Fang und Doppelklick (PR678–680), docs/MEHRGESCHOSS.md | Vision 27.10., A08 |
| L03 | Decken als echtes Bauteil (heute nur angenommene Rohdecke 0,20 m)                                                |      | A+B+C1+Umriss erledigt (PR486–494), Archicad abgenommen 29.10.; C3 Variante A erledigt (PR499), Materialvorrang später                                                               | §6 Abschnitt 2     |
| L04 | Dächer, inklusive Wände an Dachflächen trimmen (auch über zwei Geschosse)                                        |      | einflächiges Dach erledigt (PR502–506); Trimmen erledigt (PR515–516, Archicad bestätigt); Archicad: sauber, aber als Objekt nicht bearbeitbar; Walm/Trimmen/Gauben später (N62, V09) | §6, §8 Dachtrimmen |
| L05 | Stützen                                                                                                          |      | erledigt (PR525–527), Archicad-Prüfung offen                                                                                                                                         | §6 Abschnitt 2     |
| L06 | Treppen                                                                                                          |      | TR1 (PR534), TR2 (PR535), TR3 (PR536) erledigt; Wendeltreppe später                                                                                                                  | §6 Abschnitt 2     |
| L07 | Schichtaufbau von Wänden (Mauerwerk, Dämmung, Putz …)                                                            |      | erledigt: SA1–SA4 (PR567–570), docs/WANDAUFBAU.md; Archicad-Prüfung ifc-abnahme/SA4-Wandaufbau.ifc offen; Verschneidung nach Vorrang, 3D, Decken/Dächer später                       | §6 Abschnitt 2     |
| L08 | Räume (Raumflächen, Raumstempel)                                                                                 |      | erledigt: R1–R4 (PR507–512) inkl. Tab-Auswahl; Archicad bestätigt; offen: WoFlV (N35)                                                                                                | §6 Abschnitt 2/4   |
| L09 | Ungleiche Wandquerschnitte an Anschlüssen                                                                        |      | erledigt: U1 Fußhöhen an Ecke/T (PR574), U2 T-Stoß nach Vorrang im Grundriss (PR575); ungleiche Stärke/Höhe schon PR465/468; Vorrang in 3D/IFC und an Ecken später                                                                                                                                                                                | §6, §8             |
| L10 | Geschoss ohne oberes Geschoss bzw. Einfügen zwischen gebundenen Geschossen (zurzeit gesperrt, Fachentscheidung)  |      | erledigt durch PR490 (Bindung ans eigene Geschoss)                                                                                                                                   | §9                 |
| L40 | Werkzeug Deckendurchbruch (Öffnung in Decken, z. B. für Treppen und Schächte) |      | erledigt (PR605, Symbol nach Vorlage und runder Durchbruch PR606), docs/DECKENDURCHBRUCH.md; Luftraum im Geschoss darüber offen | N48 |
| L41 | Werkzeug Dachflächenfenster (Fenster in Dachflächen) |      | erledigt: D1 Modell, Loch im Dach, 3D, IFC (PR631), D2 Werkzeug, Grundriss (PR632), D3 Verschieben, Fang, Pipette, Schnitt (PR633), Strichelung und Laibung nach Velux (PR634); offen: Drehen, Eindeckrahmen | docs/DACHFLAECHENFENSTER.md |
| L42 | Werkzeug Geländer |      | erledigt: G1 Modell, 3D, IFC (PR628), G2 Werkzeug, Grundriss (PR629), G3 Verschieben, Fang, Pipette, Schnitt (PR630); offen: Punkte einzeln bearbeiten | docs/GELAENDER.md |
| L43 | Werkzeug Gelände (Geländemodell) |      | erledigt: G1 Modell, 3D (PR657), G2 Werkzeug, Höhenlinien (PR658), G3 Schnitt, IFC (PR659), Griffe (PR660); offen: Baugrube | docs/GELAENDE.md |
| L44 | Objektbibliothek (Möbel, Sanitär, eigene Objekte platzieren) |      | erledigt: O1 Element, Katalog, 3D, IFC (PR635), M1 Werkzeug und Katalogfenster (PR639), M2a Bauregeln, Esstisch, Material (PR640), M2b Sofa (PR641), M3 Pkw, Fernseher, Suche (PR642), M4 weitere Möbel (PR654), M5 Küche und Sanitär (PR655); zurückgestellt: O3 eigene Objekte | docs/OBJEKTBIBLIOTHEK.md |

## Pläne und Dokumentation

| ID  | Aufgabe                               | Prio | Status                                                                                                                                      | Bezug          |
| --- | ------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| L11 | Schnitte und Ansichten aus dem Modell |      | Schnitt SC1–SC5 erledigt (PR537–541); Ansichten A1 erledigt (PR550: Werkzeug, vier Ansichten, Ordner); Bemaßung im Schnitt, Abbild offen    | §6 Abschnitt 3 |
| L12 | Texte und assoziative Bemaßung        |      | Maßkette mit Bearbeiten und Darstellung (PR528–529, 533), Text T1–T2 mit Eingabefeld (PR530–532) erledigt; freie Schriften, AI-Ketten offen | §6 Abschnitt 3 |
| L13 | Planlayout mit Plankopf, Papiergrößen |      | erster Teil erledigt: LA1–LA4 (PR576–579) leere Layouts, Masterlayouts, Ordner, Fenster, Tab; Plankopfplaner erledigt: PK1–PK3 (PR580–582), docs/PLANKOPF.md; Abbilder für Schnitte/Ansichten erledigt: AB1–AB2 (PR583–584), docs/ABBILDER.md; Layout-Zeichnen LZ1–LZ2 (PR586–587), Nacharbeiten PR585; Plankopf im Masterlayout PK4 (PR591), automatische Texte AT1–AT3 (PR592–594); Werkzeug Zeichnung erledigt: ZW1–ZW5 (PR595–596, PR600, PR602–603), docs/ZEICHNUNG.md; eigene Kamera je Ansicht KA1 (PR597); PDF-Export PDF1 (PR598), docs/PDF_EXPORT.md; Zoom und Leisten UI1 (PR599); Scrollbalken UI2 (PR601); docs/LAYOUTS.md                                                                                                                                       | §6 Abschnitt 3 |
| L14 | Maßhaltiger PDF-Export und Druck      |      | erledigt: PDF (PR661–663): Stiftstärken in mm, Bilder, mehrere Blätter, Drucken; echter Papierdruck noch ungeprüft | §6 Abschnitt 3 |

## Auswertung

| ID  | Aufgabe                                                        | Prio | Status                                                                                                                             | Bezug          |
| --- | -------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| L15 | Wohnflächenberechnung nach WoFlV mit nachvollziehbarem Bericht |      | erledigt: W1–W5 (PR664–668), docs/WOHNFLAECHE.md; unabhängige Fachprüfung offen | §6 Abschnitt 4 |
| L16 | Mengen- und Bauteillisten                                      |      | erledigt: ML1–ML3 (PR572–573), docs/MENGEN.md; Wandmengen über die Achse, Abrechnungsregeln (VOB/DIN 277) und Mengen im IFC später | §6 Abschnitt 4 |

## AI (Hauptziel)

| ID  | Aufgabe                                                                     | Prio | Status | Bezug          |
| --- | --------------------------------------------------------------------------- | ---- | ------ | -------------- |
| L17 | Modell per Text/Sprache befragen („Wie viele Fenster hat das OG?“)          |      | erledigt (PR700, docs/MODELLFRAGEN.md); offen: frei formulierte Fragen über eine Cloud-AI (eigene Freigabe)  | §6 Abschnitt 5 |
| L18 | Erste kontrollierte Änderungen durch die AI (mit Vorschau, Übernahme, Undo) |      | erledigt (PR701, docs/MODELLAENDERUNGEN.md); offen: frei formulierte Änderungen über eine Cloud-AI und automatische Übernahme (eigene Freigabe)  | §6 Abschnitt 5 |
| L19 | Bebauungsplan-Pilot: Festsetzungen aus Unterlagen mit Quelle auslesen       |      | offen  | §6 Abschnitt 5 |
| L20 | Autonomer Entwurf: Grundstück + Raumprogramm → zwei editierbare Varianten   |      | offen  | §6 Abschnitt 6 |

## Austausch (IFC, PDF, DXF)

| ID  | Aufgabe                                                            | Prio | Status                                                                                                                                                                                     | Bezug               |
| --- | ------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| L21 | Fenster/Türen im IFC mit Maßen, damit Archicad Breite/Höhe erkennt |      | Fenster-/Türelemente mit Körper und Laibung im IFC (FT4, PR547), in Archicad dargestellt; Glas durchsichtig (G1, PR548); Beschriftung Breite/Höhe zeigt in Archicad weiter 0,00 (G2 offen) | T_IFC_ACCEPTANCE.md |
| L22 | IFC-Import bzw. IFC als Referenz                                   |      | erledigt (PR693–699): IFC-Import über Datei → Importieren als eigene Bauteile (Wände mit Außen/Innen, Fenster, Türen mit Anschlag, Decken, Freie Bauteile), mit Archicad-Datei geprüft; docs/IFC_IMPORT.md, docs/FREIES_BAUTEIL.md; offen: geneigte Dächer als eigene Dächer, Türaufschläge vom Nutzer gegen Archicad zu vergleichen                                                                                                                                                                                      | §6 Abschnitt 7      |
| L23 | PDF- und Bild-Unterlagen als Referenz, DXF/DWG                     |      | teilweise: Bildunterlage erledigt (Teil 1, B1–B6, PR682–686), docs/BILDUNTERLAGE.md; PDF als Unterlage erledigt (Teil 2, P0–P3, PR687–688, docs/PDF_UNTERLAGE.md); DXF-Import erledigt (Teil 3, D0–D3, PR689–690, docs/DXF_IMPORT.md); DWG nicht lesbar ohne Fremdbibliothek (nur als DXF) | §6 Abschnitt 7      |

## Bedienung

| ID  | Aufgabe                                                                  | Prio | Status                        | Bezug        |
| --- | ------------------------------------------------------------------------ | ---- | ----------------------------- | ------------ |
| L24 | First-Person-Ansicht (durchs Gebäude gehen)                              |      | offen                         | Register     |
| L25 | Live-Schnitt in 3D                                                       |      | offen                         | Register     |
| L26 | Perspektivische Kamera                                                   |      | offen                         | §8           |
| L27 | Kontextaktionen und Tastenkürzel (u. a. D vs. Strg+D, Kopieren/Spiegeln) |      | teilweise: K1, K2 (PR513–514), B1 Tastenkürzel-Fenster, Strg+E, Kopie bewegen (PR636), B2 Drehen (PR637), B3 Spiegeln (PR638), B4 Prüfung gegen die Objekte (PR643) | §8, Register, docs/TASTENKUERZEL.md |
| L28 | Einstellungsübersicht (was gilt für Benutzer/Projekt/Ansicht)            |      | offen                         | §8           |
| L29 | Wandbewegung x/y/Achse abgleichen                                        |      | zurückgestellt seit 24.10.    | §9           |
| L45 | Funktion „Filter“ (kein Werkzeug): alles auswählen nach Eigenschaft, z. B. Farbe blau, Ebene Innenwand oder Linienart |      | Stufe 1 erledigt (PR604), docs/FILTER.md; Farbe für Wände/Bauteile über Material offen | |
| L47 | Eigenschaftenleiste nach Häufigkeit sortieren (gemeinsame Einstellungen vorn) | | erledigt (PR707, docs/EIGENSCHAFTENLEISTE.md) | EIGENSCHAFTENLEISTE.md |
| L48 | Oberfläche Milchglas (Variante B): Look, Tabs, Kontextmenü; Menüleiste, Dock, Navigator folgen | | erledigt (PR708, PR709, PR710; docs/OBERFLAECHE_MILCHGLAS.md) | OBERFLAECHE_MILCHGLAS.md |

## Leistung

| ID  | Aufgabe                                           | Prio | Status                | Bezug                          |
| --- | ------------------------------------------------- | ---- | --------------------- | ------------------------------ |
| L30 | Bewegungsstart beim Stressmodell x (noch ≈ 1,5 s) |      | offen                 | MOVE_START_ORIGIN.md           |
| L31 | Fangindex-Rest und große Anschlussgruppen         |      | offen                 | AUD14-04/05                    |
| L32 | Wandweiser 3D-Neuaufbau (Stufe B1/B2)             |      | zurückgestellt 28.10. | WALLWISE_REBUILD_CHANGE_MAP.md |
| L46 | Große Modelle (Abschlussarbeit des Nutzers, 361 MB IFC) | | erledigt (PR702–706, docs/GROSSE_MODELLE.md): Schnitte ohne Absturz, Import im Hintergrund, Lesegrenzen 512 MiB, Grundriss und 3D flüssig, Kleinteile gebündelt; offen: kurzes Stocken nach jeder 3D-Drehung (Index im Raum), Auflösen von Bündeln | GROSSE_MODELLE.md |

## Sicherheit, Daten und Veröffentlichung

| ID  | Aufgabe                                                                                   | Prio | Status                  | Bezug          |
| --- | ----------------------------------------------------------------------------------------- | ---- | ----------------------- | -------------- |
| L33 | Speicher-/Lade-Brücke in `lib/bim/model.ts` (wo liegt die Grenze zum Dateiformat?)        |      | wartet auf Entscheidung | §9             |
| L34 | Prüfungen ohne Testumgebung: voller Speicher, mehrere Tabs, Dauerlauf ≥ 2 h, GPU-Speicher |      | offen (Umgebung fehlt)  | AUD14-03/06/07 |
| L35 | Browser oder Desktop-App, unterstützte Systeme, Dateiendung                               |      | offen (Entscheidung)    | §8             |
| L36 | Public Beta: Lizenz, Konto, Homepage, Datenschutz, SBOM                                   |      | offen (Entscheidung)    | §7             |

## Wartbarkeit

| ID  | Aufgabe                                                                                                                                                                                                                          | Prio   | Status           | Bezug                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------- | --------------------------- |
| L37 | `CadWorkspace.tsx` (≈ 1850 Zeilen) und `BimSolidView.tsx` schrittweise entlasten                                                                                                                                                 | später | offen            | §9 P2                       |
| L38 | Sechs Lint-Warnungen in `components/ui`                                                                                                                                                                                          |        | erledigt (PR571) | §9 P2                       |
| L39 | Arbeitsweise (Commit-Identität, Selbst-Merge bei grüner CI, Windows-Hinweise) in AGENTS.md festhalten und .claude/launch.json ins Repository aufnehmen – damit nach Windows-Neuinstallation nahtlos weitergearbeitet werden kann |        | erledigt (PR492) | Nutzerfrage Neuinstallation |
