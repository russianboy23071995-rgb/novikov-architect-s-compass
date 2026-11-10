# 3D-Darstellung: weiß mit Kontur (10.11.2026)

Nutzerwunsch: Das Standardmaterial in 3D ist weiß und hat eine schwarze Kontur. Wo Wände bündig aneinanderstoßen, verschwindet die Kontur, damit die Bauteile als ein Körper lesbar sind.

| Teil | Inhalt                                                       | Stand    |
| ---- | ------------------------------------------------------------ | -------- |
| K1   | weißes Standardmaterial, helleres Licht                      | erledigt |
| K2   | Kontur bei Knick, Tiefensprung und Umriss; keine Fuge bündig | erledigt |
| K3   | Kontur beim Ziehen ohne Mehrarbeit                           | erledigt |

## K1 Standardmaterial

- Wände, Decken und Dächer ohne eigene Farbe sind weiß (`STANDARD_WHITE` in `solid-buffer.ts`, 0,97).
- Das Dach ist jetzt ebenfalls weiß. Die frühere warmgraue Dachfarbe (ROOF_ELEMENT.md, D2) entfällt, die Kontur trennt das Dach von den Wänden.
- Das Licht ist heller: Abgewandte Flächen werden hellgrau (Faktor 0,74 bis 1,0 statt 0,5 bis 1,0). Die Form liest man an der Kontur, nicht an dunklen Schattenseiten.
- Unverändert:
  - Glas bleibt bläulich und durchscheinend.
  - Fensterrahmen bleiben weiß.
  - Das Türblatt bleibt hellholzfarben.
  - Objekte mit eigener Farbe behalten sie.
  - Die Auswahl bleibt blau.

## K2 Kontur

Die Kontur entsteht im Bild, nicht in der Geometrie (`solid-edges.ts`):

1. Ein zweiter Durchgang zeichnet das undurchsichtige Modell in eine eigene Textur. Statt Farben schreibt er die Flächennormale, berechnet aus den Bildschirmableitungen der Weltposition. Dazu kommt eine Tiefentextur.
2. Ein Bildschirmdurchgang vergleicht jeden Bildpunkt mit seinen vier Nachbarn. Eine Linie entsteht, wenn
   - die Normalen um mehr als etwa 20° abweichen (Knick),
   - die Tiefe aus der Ebene springt, um mehr als 3 cm (Stufe; eine Ebene hat auf dem Bild lineare Tiefe, ihre zweite Differenz ist null), oder
   - ein Nachbar leerer Hintergrund ist (Umriss).
3. Die Linie hat die Zeichnungstinte (fast Schwarz). Sie liegt über Modell und Glas, unter der Auswahlkontur.

Warum im Bild und nicht als Kantenliste:

- Bündige Flächen benachbarter Bauteile haben dieselbe Normale und eine durchgehende Tiefe. Die Fuge verschwindet deshalb bei jedem Anschluss: L, T, mehrere Wandabschnitte in einer Flucht, Decke bündig mit der Wand.
- Eine Kantenliste müsste dafür Überlappungen auf jeder Kante abgleichen. An Stumpfstößen läge außerdem eine verdeckte Stirnfläche, deren Kanten durchscheinen würden.
- Die Kosten hängen nur von der Bildgröße ab, nicht von der Zahl der Anschlüsse.

Voraussetzung sind `OES_standard_derivatives` und `WEBGL_depth_texture` (WebGL 1, in allen Desktop-Browsern vorhanden). Fehlen sie, wird das Modell wie bisher gezeichnet, nur ohne Kontur.

Grenzen:

- Die Linie ist etwa 1–2 Bildpunkte breit. Dicker geht mit diesem Verfahren nur über einen breiteren Nachbarvergleich, das ist nicht eingebaut.
- Die Konturtextur ist nicht kantengeglättet. Schräge Linien sind leicht gestuft.
- Glasscheiben haben keine eigene Kontur, die Rahmen schon.
- IFC-Referenzmodelle bekommen die Kontur mit, wenn sie im 3D-Modell liegen. Sie sind in den Normalen- und den Tiefendurchgang einbezogen.
- Bei sehr großen Modellausdehnungen (Tiefenradius in Kilometern) gilt als kleinste Stufe der Darstellungsvorrang-Schritt statt 3 cm.

## K3 Beim Ziehen

Die Kontur wird in jedem Bild neu aus dem Bild selbst bestimmt. Bewegte Bauteile brauchen deshalb keine eigene Kantenberechnung. Die Fuge zu einem bündigen Nachbarn verschwindet auch während des Ziehens, sobald die Flächen bündig liegen.

## Nachweis

- **Tests:** 1805, neu `solid-edges.test.ts`:
  - ohne Erweiterungen keine Kontur
  - Normalendurchgang in eigenes Ziel, ein Bildschirmdreieck
  - Stufengrenze in Tiefeneinheiten mit Untergrenze
  - Texturen nur bei neuer Größe
  - Aufräumen
- **Angepasst:** In `working-storey-solid.test.ts` hat das Dach jetzt die Wandfarbe. In `solid-resource.test.ts` gelten der neue Farbton und das neue Licht.
- **Browser (Dev-Server, Schulmodell s, 3D-Ansicht):**
  - Die Fassade aus mehreren Wandabschnitten zeigt keine Fugen.
  - Die Wandkrone der Außenwand läuft an den T-Anschlüssen der Innenwände ohne Linie durch.
  - Die Innenwände zeigen ihre Kanten, die Fensterleibungen und Rahmen ihre Knicke.
  - Die doppelte Linie zwischen den Geschossen ist echt: Das Schulmodell hat keine Decken, die Wände enden 30 cm unter dem nächsten Geschoss.
  - Beide Erweiterungen sind vorhanden, keine WebGL-Fehler, keine Konsolenfehler.
- **school-acceptance (Schulmodell s, frisch, mit Kontur):**
  - 50 von 50 Schritten bestanden, keine Konsolenfehler, Datei und IFC nach der Wiederherstellung gleich.
  - Die 3D-Schritte laufen wie vor der Änderung: 2D → 3D 3014 ms (vorher 3009), Szene fertig 1007 ms (vorher 1011), Tür in 3D ziehen 16 264 ms (vorher 16 288).
  - Beide Läufe hatten einen verdeckten, gebremsten Browserbereich. Die Zahlen taugen nur zum Vergleich untereinander, nicht als echte Bildraten.
- **Nicht gemessen:** die Grafikkarten-Zeit je Bild für den zusätzlichen Durchgang.
- **Prüfsumme** `storey-solid.ts` unverändert (`e42aa36e…`): Die Geometrie bleibt gleich, nur die Darstellung ändert sich.
