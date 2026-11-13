# Gemeinsame Befehlsschicht (Phase 3, L52)

Ziel: Text, Sprache, die Eigenschaften, die Maus und später eine KI ändern das Modell auf
**einem** Weg mit denselben Regeln: Befehl aus dem Katalog → Prüfung → Vorschau → ausdrückliches
Übernehmen als **ein** Rückgängig-Schritt.

Nutzerentscheidung 10.11.2026: „Go, mit Knopf“. Modellweite Änderungen werden ganz oder gar nicht
übernommen; zusätzlich gibt es einen ausdrücklichen Knopf „Nur die passenden übernehmen“ (PR-B2).

## Stand

| PR    | Inhalt                                                                       | Stand     |
| ----- | ---------------------------------------------------------------------------- | --------- |
| PR-B1 | Katalog, Fehlercodes, Modell-Stand, Ausführer                                | PR731     |
| PR-B2 | Modellweite Änderungen ganz oder gar nicht, Knopf „Nur die passenden“        | PR732     |
| PR-B3 | Befehlszeile und Sprache über den Ausführer (schlank, ohne Anlegen per Text) | dieser PR |
| PR-B4 | Eigenschaften und Maus (Wand, Raum) über den Ausführer; Katalog als Doku     | später    |

PR-B1 ändert für die Nutzerin oder den Nutzer noch nichts Sichtbares: Die Schicht ist gebaut und
getestet, angeschlossen wird sie in PR-B3 und PR-B4.

Nutzerentscheidung 11.11.2026: Wand und Raum per Text anzulegen bringt wenig („das kann ich mit
drei Klicks selbst“). PR-B3 wird deshalb schlank, ohne die Grammatik „Wand von … nach …“. Als
Nächstes kommen Fachbefehle mit echtem Nutzen: zuerst die automatische Bemaßung, danach
NOVIKOV als Werkzeug für KIs über MCP (Teil 1 erledigt, docs/MCP.md). PR-B4 folgt später.

## PR-B3: Befehlszeile und Sprache über den Ausführer

- **Auswahlbefehle:** Diese Sätze laufen über den Katalog (`catalogResult` in
  `src/application/commands/run.ts`). Die Sätze und ihre Zusammenfassungen bleiben gleich;
  Regelverstöße kommen als `CommandError` mit Code.

  | Satz                                              | Befehl             |
  | ------------------------------------------------- | ------------------ |
  | Wandhöhe / Wandstärke auf …                       | `wall.update`      |
  | Fensterbreite / Fensterhöhe / Brüstungshöhe auf … | `window.update`    |
  | Türbreite / Türhöhe auf …                         | `door.update`      |
  | Deckenstärke auf …                                | `slab.update`      |
  | Auswahl löschen                                   | `selection.delete` |
  | Auswahl um … bei … Grad verschieben               | `selection.move`   |

- **Noch auf dem alten Weg** (kein Katalogbefehl, kommt in Phase 4): Wandlänge, Fenster und Tür
  zentrieren, Türanschlag, Aufschlag, DIN-Richtung, Z-Versatz der Tür, Deckenversatz,
  Deckendurchbruch, Offset, Kalibrieren.
- **Modellweite Änderungen:** Jedes Element läuft über den Update-Befehl seiner Art. Nicht
  passende Elemente tragen ihren Fehlercode (`skipped[].code`). Ganz oder gar nicht bleibt.
- **Brüstung 0 m:** Im Katalog darf die Brüstung jetzt null sein (bodentiefe Fenster), wie
  bisher im Text.
- **Türen:** Passt eine Tür nicht in die Wand, nennt die Meldung die Tür statt des Fensters.
- **Modell-Stand in der Oberfläche:**
  - Der Arbeitsbereich gibt `modelRevision` an die Befehlsleiste.
  - Die Leiste merkt sich den Stand, auf dem eine Vorschau geprüft wurde, auch bei
    Spracheingaben.
  - Beim Übernehmen lehnt der Arbeitsbereich einen anderen Stand mit `VERALTET` ab.
  - Das ist die Grundlage für MCP: Dort kommen Vorschau und Übernehmen aus einem anderen
    Programm.
- **Prüfung:**
  - `src/application/commands/text-routing.test.ts`: Für jeden umgestellten Satz ist das
    Ergebnis gleich dem Katalogbefehl, mit der alten Zusammenfassung. Dazu Fehlercodes und
    Türmeldung, Löschen und Verschieben, und dass die Sätze ohne Katalogbefehl unverändert
    arbeiten.
  - Insgesamt 1844 Tests.
- **Abnahme im Browser (11.11.2026):**
  - „Wandhöhe auf 2,5 m“ mit Vorschau „wall-1 · Wandhöhe: 2,8 → 2,5 m“ übernommen, die
    Eigenschaften zeigen 2,5.
  - „Fensterbreite auf 9 m“: mit Auswahl „Änderung nicht möglich: Das Fenster muss
    vollständig in die Wand passen.“, ohne Auswahl als modellweite Änderung mit derselben Regel.
  - „Brüstungshöhe auf 0 m“ übernommen, Rückgängig stellt 0,9 m wieder her.
  - Keine Konsolenfehler.

## PR-B2: Modellweite Änderungen ganz oder gar nicht

- `previewModelChange` (docs/MODELLAENDERUNGEN.md) meldet mit `complete`, ob alle genannten Elemente passen.
- `applyModelChange(…, scope)`:
  - `"all"` (Standard): Passt ein Element nicht, Fehlercode `PASST_NICHT` mit den ersten Gründen; nichts ändert sich.
  - `"fitting"`: nur nach der ausdrücklichen Wahl „Nur die passenden übernehmen (n von m)“ in der Befehlsleiste.
- Die Befehlsleiste zeigt bei unvollständiger Vorschau statt „Übernehmen“ nur diesen Knopf, die nicht passenden Elemente aufgeklappt mit Grund.
- Sprache löst nie ein Übernehmen aus.

## Bausteine

- `src/application/commands/catalog.ts` – der Katalog. Jeder Befehl hat:
  - einen festen Namen (`wall.create`, `window.update` …), einen deutschen Titel und eine
    Beschreibung,
  - Parameter mit Art (Länge, Koordinate, Bauteil, Geschoss, Elementliste, Text), Einheit (m),
    Pflicht oder Standardwert und Grenzen,
  - Ziel (Bauteilart oder Auswahl) und Wirkung (anlegen, ändern, löschen, verschieben),
  - die Fehlercodes, die er geben kann, und ein Beispiel.
  - `describeCommands()` gibt den Katalog als reine Daten (JSON) aus, Grundlage für A11 und die KI.
- `src/application/commands/errors.ts` – Fehlercodes mit deutscher Bedeutung:

  | Code                | Bedeutung                                                                    |
  | ------------------- | ---------------------------------------------------------------------------- |
  | `BEFEHL_UNBEKANNT`  | Den Befehl gibt es nicht.                                                    |
  | `PARAMETER_FEHLT`   | Ein nötiger Wert fehlt.                                                      |
  | `WERT_UNGUELTIG`    | Keine Zahl, außerhalb der Grenzen, unbekannter Name, falsche Art.            |
  | `ZIEL_FEHLT`        | Bauteil oder Geschoss gibt es nicht (mehr).                                  |
  | `AUSWAHL_UNGUELTIG` | Auswahl leer, ausgeblendet oder nicht aktuell.                               |
  | `GESCHOSS_OFFEN`    | Geschosshöhe noch nicht festgelegt.                                          |
  | `PASST_NICHT`       | Das Ergebnis verletzt eine Modellregel (z. B. Fenster breiter als die Wand). |
  | `VERALTET`          | Das Modell hat sich seit der Vorschau geändert.                              |

  Der Fehler nennt, wo möglich, den betroffenen Parameter. Die Meldung ist immer die konkrete
  Regel, nie ein allgemeiner Text.

- `src/application/commands/run.ts` – der Ausführer:
  - `runCommand(stand, anfrage, kontext)` prüft Stand und Parameter gegen den Katalog, führt die
    vorhandene geprüfte Aktion aus und gibt die vollständige Vorschau zurück. Das Modell bleibt
    unverändert.
  - `applyCommand(stand, vorschau)` gibt das Ergebnis nur für genau das Modell und den Stand
    zurück, für die es vorbereitet wurde. Eine fremde Vorschau wird nie übernommen, sondern mit
    denselben Ids erneut geprüft und ausgeführt.
- **Modell-Stand** (`modelRevision` in `src/application/history/project-history.ts`): eine
  eindeutige Nummer je Modellzustand dieser Sitzung.
  - Jeder neue Zustand bekommt eine höhere Nummer als alle davor, auch nach Rückgängig: Eine
    Nummer wird nie für einen anderen Zustand wiederverwendet.
  - Rückgängig und Wiederholen führen zur Nummer des Zustands zurück, den sie wiederherstellen.
    Eine Vorschau für genau diesen Zustand passt dann wieder.
  - Ansichtseinstellungen (Arbeitsgeschoss, Ebenen-Sichtbarkeit) behalten die Nummer.
  - Die Nummer liegt neben den Momentaufnahmen, nicht in der Projektdatei und nicht im
    Verlaufsobjekt. So bleibt „Rückgängig und dann Wiederholen“ genau derselbe Verlauf.

## Befehle in PR-B1

| Befehl             | Wirkung                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `wall.create`      | Wand von Punkt zu Punkt, Achse mittig, Standard 36 cm × 2,80 m wie das Wandwerkzeug; Ecken und T-Anschlüsse entstehen wie beim Zeichnen. |
| `room.create`      | Raum in dem von Wänden umschlossenen Bereich um einen Punkt, nächste freie R-Nummer.                                                     |
| `wall.update`      | Stärke, Höhe                                                                                                                             |
| `window.update`    | Breite, Höhe, Brüstung                                                                                                                   |
| `door.update`      | Breite, Höhe                                                                                                                             |
| `slab.update`      | Stärke                                                                                                                                   |
| `column.update`    | Breite und Tiefe (rechteckig), Durchmesser (rund), Höhe                                                                                  |
| `selection.delete` | Löschen wie Taste Entf: Öffnungen gehen mit ihrer Wand, Durchbrüche mit ihrer Decke                                                      |
| `selection.move`   | Verschieben um einen Vektor; Fenster und Türen folgen ihrer Wand                                                                         |

Seit PR-M1 (docs/AUTO_BEMASSUNG.md) gibt es dazu den ersten Fachbefehl:

- `dimension.auto` – „Gebäude bemaßen“: bemaßt das Gebäude oder ein Geschoss automatisch und
  ersetzt die früher automatisch erzeugten Maßketten. Ohne Wandlisten gilt die im Geschoss
  gespeicherte Wandauswahl; `hull: "reset"` verwirft sie (docs/AUTO_BEMASSUNG.md, PR-D1).
- Sätze, die einen Katalogbefehl nennen, übersetzt `commandFromText`
  (`src/application/commands/text.ts`). Die Befehlsleiste zeigt dafür eine eigene Vorschau mit
  „Übernehmen“; der Arbeitsbereich übernimmt über `applyCommand`.
- Ein Befehl kann Hinweise mitgeben (`notes`), zum Beispiel was ausgelassen wurde.

Ein Geschoss kann bei `wall.create` und `room.create` genannt werden; Änderungen finden das
Geschoss ihres Bauteils selbst. Das Arbeitsgeschoss der Nutzerin oder des Nutzers bleibt in jedem
Fall erhalten.

## Prüfung

- `src/application/commands/run.test.ts`:
  - Vollständigkeit des Katalogs: Beschreibung, Einheiten, bekannte Fehlercodes, gültige Beispiele,
    JSON ohne Verlust.
  - Jeder Befehl mit Erfolg und typischem Fehlercode.
  - Parameterprüfung, Modell-Stand (neue Zustände, Rückgängig/Wiederholen, Ansicht), veraltete
    Vorschau, nicht selbst erzeugte Vorschau.
- Alle 1840 Tests grün, darunter die Verlaufsvergleiche der vorbereiteten Wandbearbeitung.
- Prüfsumme der Geometrie unverändert (`e42aa36e…`).
- Abnahme im Browser: Rückgängig und Wiederholen arbeiten unverändert. Die neuen Befehle selbst
  sind erst ab PR-B3 in der Oberfläche erreichbar.

## Grenzen

- Die übrigen rund 70 Aktionen kommen in Phase 4 dazu.
- Freie Sprache mit einer Cloud-KI ist nicht enthalten; dafür braucht es eine Freigabe zum
  Datenversand.
