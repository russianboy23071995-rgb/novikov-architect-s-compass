# Wandanschlüsse (26.10.2026)

Änderungskarte „Wandanschlüsse“ mit den Empfehlungen freigegeben: W1–W3 jetzt, schräge T-Anschlüsse später; Ecke mit unterschiedlicher Höhe als Stumpfstoß (höhere Wand läuft durch), Ecke mit unterschiedlicher Stärke als schiefe Gehrung über die Flächenschnittpunkte; Schulmodell auf realistische Anschlüsse umgestellt.

## Regeln

| Fall                                                 | Vorher    | Jetzt                                                                                                                                |
| ---------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| T mit unterschiedlicher Wandstärke/Höhe              | abgelehnt | erlaubt: Nebenwand endet an der Seitenfläche der Hauptwand, jede Wand behält ihre Höhe                                               |
| Ecke mit unterschiedlicher Wandstärke                | abgelehnt | erlaubt: schiefe Gehrung durch die Schnittpunkte der Innen- und Außenflächen                                                         |
| Ecke mit unterschiedlicher Höhe                      | abgelehnt | erlaubt: Stumpfstoß – die höhere Wand läuft bis zur Außenfläche der niedrigeren, die niedrigere stößt an die Innenfläche der höheren |
| T an beiden Enden einer Wand                         | abgelehnt | erlaubt                                                                                                                              |
| T an einem Ende, Ecke am anderen                     | abgelehnt | erlaubt                                                                                                                              |
| Wand zugleich Haupt- und Nebenwand                   | abgelehnt | erlaubt                                                                                                                              |
| zwei Anschlüsse an demselben Wandende                | abgelehnt | weiterhin abgelehnt („Ein Wandende darf nur einen Anschluss haben“)                                                                  |
| zwei Wände gegenseitig T-angeschlossen               | –         | abgelehnt                                                                                                                            |
| überlappende T-Kontakte auf derselben Hauptwandseite | abgelehnt | weiterhin abgelehnt                                                                                                                  |
| gleiche Fußhöhe beider Wände                         | Pflicht   | weiterhin Pflicht                                                                                                                    |
| schräger T-Anschluss                                 | abgelehnt | weiterhin abgelehnt (eigener Auftrag)                                                                                                |
| Mehrfachknoten (3+ Achsenden an einem Punkt)         | abgelehnt | seit 13.11.2026 möglich: Wandknoten, siehe unten                                                                                     |
| T-Hauptwand mit schräger Ecke                        | abgelehnt | weiterhin abgelehnt                                                                                                                  |

Die strenge rechtwinklige Ecke für die Einzel-/IFC-Abnahme (`deriveRightAngleCorner`) und die Einzelvorschau eines T-Paars (`resolveIsolatedTPair`) bleiben auf isolierte Paare gleicher Maße beschränkt; sie stellen andere Anschlüsse nicht dar.

## Umsetzung

- **W1** `application/commands/failure.ts`: Wand- und Fensterbefehl melden die verletzte Regel statt pauschal „das Fenster muss in die Wand passen“; englische Öffnungsmeldungen der Modellprüfung erhalten ihre deutsche Fassung.
- **W2** `domain/elements/wall/t-junction.ts` (Maßgleichheit entfällt), `domain/elements/wall/corner.ts` (`buttCorner` für unterschiedliche Höhen; Gehrung bei unterschiedlicher Stärke unverändert über die Flächenschnittpunkte).
- **W3** `domain/elements/wall/t-relations.ts`: Jedes Wandende trägt höchstens einen Anschluss. Ein T-Anschluss schneidet nur sein Ende (Ringindizes 0/3 für Anfang, 1/2 für Ende) des vorhandenen Rings zu – Eckring, Ring einer früheren T-Zuschneidung oder Wandkörper; der zusammengesetzte Ring wird als einfaches Polygon mit positiver Fläche geprüft. Wandkette: nur ein T am Ende der letzten Wand beendet die Kette.

## Nachweis

- `src/application/walls/junctions.test.ts`: alle neuen Fälle mit Lagen der Konturpunkte und Gegenproben.
- `benchmarks/junction-equality.ts`: alle bisher gültigen Modelle (Beispiel, Schulmodelle s/l/x, gebundene Höhen) behalten Konturen und Wandkörper exakt (Vergleich gegen den Stand vor der Änderung), Gegenprobe greift.
- Schulmodell mit 24-cm-Trennwänden (T an Fassade und Flur) und Flurwänden mit T an beiden Giebeln: 24 T-Anschlüsse je Geschoss; IFC-Export 80 Wände, 180 Öffnungen, 60 Türen; Browser-Schullauf s alle 34 Schritte fehlerfrei; Schullauf l 33 von 34 – „Tür setzen“ scheitert (siehe Grenzen).
- 1261 Tests, Typen, Architektur-Check, Lint.

## Grenzen

- **Befund Tür setzen bei kleinem Maßstab:** Im Schullauf l (ganzer dreiflügeliger Bau im Bild, etwa 0,12 m je Bildpunkt) trifft der Klick die 24-cm-Trennwand nicht; die Platzierung meldet „Zum Platzieren eine sichtbare Wand anfahren.“ Ursache: `findOpeningHost` verlangt, dass der Punkt im Wandkörper liegt (halbe Wandstärke), ohne Bildschirmtoleranz – eine 24-cm-Wand ist hier knapp 2 Bildpunkte breit. Mit 30 cm traf der Lauf vorher, bei s (größerer Maßstab) trifft er weiterhin. Keine Folge der Anschlussänderung, sondern eine bestehende Bedienlücke, die dünne Wände sichtbar machen (eigener kleiner Auftrag: Treffertoleranz in Bildpunkten – mit PR466 behoben, Schullauf l danach 34/34).

- Schräge T-Anschlüsse und gemeinsames Ändern von Wandgruppen bleiben eigene Aufträge. Mehrfachknoten: siehe „Wandknoten“ unten.
- Der IFC-Export schreibt weiterhin keine Anschlussbeziehungen (IfcRelConnectsPathElements); die Wandkörper tragen die zugeschnittenen Konturen. Archicad-Abnahme der T-Anschlüsse steht weiterhin aus.
- Bei einer Ecke mit unterschiedlicher Höhe steht die Gehrungsfläche nicht mehr zur Verfügung; die Fuge liegt auf der Innenfläche der höheren Wand.

## L09 U1 – unterschiedliche Fußhöhen (02.11.2026)

Änderungskarte L09 mit den Empfehlungen freigegeben. Bisher verlangten Ecke und T-Anschluss gleiche Fußhöhen („Wandanschlüsse benötigen gleiche Fußhöhen“). Jetzt gilt:

| Fall                                                        | Jetzt                                                                                                                                          |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Ecke, gleicher Fuß und gleiche Höhe                         | Gehrung wie bisher                                                                                                                             |
| Ecke, eine Wand überdeckt die andere in der Höhe ganz       | Stumpfstoß: die überdeckende Wand läuft bis zur Außenfläche der anderen, die andere stößt an ihre Innenfläche (wie bisher bei ungleicher Höhe) |
| Ecke, Höhen überschneiden sich nur teilweise oder gar nicht | abgelehnt: „Eckanschluss: Eine Wand muss die andere in der Höhe ganz überdecken.“; beim Zeichnen kein automatischer Anschluss                  |
| T-Anschluss mit unterschiedlichem Fuß                       | erlaubt, solange sich die Wände in der Höhe überschneiden; die Nebenwand endet an der Hauptwand                                                |
| T-Anschluss ohne gemeinsame Höhe                            | abgelehnt: „Wandanschlüsse benötigen Wände, die sich in der Höhe überschneiden.“                                                               |

- Code: `cornerHeightRule` und `assertWallsOverlapVertically` in `src/domain/elements/wall/heights.ts`; `corner.ts` wählt die durchlaufende Wand nach Überdeckung statt nach Höhe; `connections.ts` verbindet beim Zeichnen nur Paare, die eine Ecke bilden können. Ein Anschlussknoten zählt die Wandenden an beiden Fußhöhen (`connections.ts`, `prepared-translation.ts`), sodass die Mehrfachanschluss-Prüfung auch über zwei Fußhöhen greift.
- Grundriss, 3D, IFC und Mengen folgen ohne eigene Änderung, weil sie aus denselben Konturen rechnen.

Nachweis U1: 1488 Tests grün (neu: Ecke mit Sockelwand gleich dem Stumpfstoß einer niedrigeren Wand, vertauschte Rollen, Teilüberdeckung abgelehnt, automatische Verbindung beim Zeichnen, 3D-Körper von 0 bis 2,8 m; angepasst: T mit anderem Fuß erlaubt, ohne gemeinsame Höhe abgelehnt), Typprüfung beider Projekte, Architektur, Lint, Formatierung sauber, 14-Modell-Prüfsumme unverändert (`e42aa36e…`), `benchmarks/junction-equality.ts` gegen main: 5 von 5 Modellen (Beispiel, Schulmodelle s/l/x, gebundene Höhen) mit identischen Konturen und Körpern.

Browser (Startprojekt): Wand mit mittiger Achse an das linke Ende von wall-1 gezeichnet → Gehrung (Konturen ±0,18). Neue Wand auf 2,0 m Höhe und 0,5 m Z-Versatz → Stumpfstoß: wall-1 läuft bis −0,18, die neue Wand beginnt an der Innenfläche +0,18. Z-Versatz 1,0 (1,0–3,0 m gegen 0–2,8 m) → Meldung „Eine Wand muss die andere in der Höhe ganz überdecken“. Eine Wand mit Achslage Außen am rechten Ende wurde als T-Anschluss erkannt; Z-Versatz 0,5 angenommen, Z-Versatz 3 (keine gemeinsame Höhe) → Meldung „… in der Höhe überschneiden“. 3D im Browser nicht eigens angesehen; der Körper ist durch den Test belegt.

Grenze: Nach einer abgelehnten Eingabe zeigt das Feld „Z-Versatz“ weiter den eingegebenen Wert, bis die Wand neu gewählt wird (bestehendes Verhalten des Eingabefelds).

## L09 U2 – T-Stoß mit Schichten nach Vorrang, im Grundriss (02.11.2026)

Entscheidung des Nutzers: U2 nur im Grundriss. Die Umsetzung in der Kontur hätte Wandkonturen mit mehr als vier Ecken gebraucht (Aussparung in der Hauptwand); Ecken, T-Anschlüsse, Öffnungsprüfung, Fensterbereich, Fang, Räume und Schnitt rechnen heute mit vier Ecken.

- **Regel:** Haben beide Wände eines T-Anschlusses einen Aufbau mit tragender Schicht, läuft der Kern der Nebenwand (von ihrer ersten bis zur letzten tragenden Schicht, mit allem dazwischen) durch die Schichten der Hauptwand, die auf der Anschlussseite vor deren tragender Schicht liegen, z. B. Innenputz oder Putz und Dämmung. Der Kern wird in Material, Schraffur und mit seinen Trennlinien über diese Schichten gezeichnet; zwischen den beiden Kernen steht keine Linie, die Umrisslinie am Stoß war schon fugenlos.
- Ohne Aufbau oder ohne tragende Schicht an einer der Wände bleibt der Stoß wie bisher. Trockenbau markiert in den Vorgaben die Ständerebene (Dämmung) als tragend; diese Schicht läuft daher wie ein Kern durch.
- Wird die Bauzustandsfarbe einer der Wände angezeigt (Neubau/Abbruch), entfällt die Schichtzeichnung und damit auch der Durchlauf.
- Code: `tJunctionLayerJoints` in `src/rendering/viewport/wall-layers.ts` (Fläche im Wandsystem der Nebenwand, auch bei schrägem T), `layerJoints` in `plan-scene.ts`, gezeichnet in `PlanSceneRun.tsx` nach allen Wänden mit `WallLayerGraphic` (neu: `edges` für die Außenkanten des Kerns).

Nachweis U2: 1490 Tests grün (neu in `src/rendering/viewport/wall-layers.test.ts`: KS 24 an KS 17,5 + WDVS 16 von der Putzseite 1,5 cm tief, von der Dämmseite 17 cm; ohne Aufbau an einer Wand kein Durchlauf; Trockenbau mit Ständerebene; ausgeblendete Wand), Typprüfung beider Projekte, Architektur, Lint, Formatierung sauber, 14-Modell-Prüfsumme unverändert (`e42aa36e…`).

Browser (Startprojekt): Wand mit mittiger Achse als T an wall-1 gezeichnet, „KS 24 innen“ und „KS 17,5 + WDVS 16“ zugewiesen. Die Nebenwand kommt auf der Dämmseite an: Kern läuft 17 cm durch Putz und Dämmung bis an den Kalksandstein. Nach „Aufbau spiegeln“ an wall-1 kommt sie auf der Putzseite an: 1,5 cm, der Innenputz ist am Stoß unterbrochen, die Kalksandsteine gehen ohne Linie ineinander über.

### Grenzen U2

- Nur Grundriss: Konturen, 3D, IFC, Schnitt und Mengen behalten den einfachen Stoß. Der Materialauszug zählt den Putz der Hauptwand am Stoß weiter mit (je Stoß Kernbreite × Putzdicke × Höhe, z. B. 0,24 × 0,015 × 2,8 m ≈ 0,01 m³).
- Ecken mit ungleichen Aufbauten werden nicht nach Vorrang verschnitten.

## Wandknoten – drei und vier Wände an einem Punkt (PR-N1, 13.11.2026)

**Anlass (Nutzerauftrag 13.11.2026):** An eine vorhandene L-Ecke ließ sich keine weitere Wand
anschließen. Die Meldung lautete „Mehrere Wandachsen am selben Punkt: Mehrfachanschluss noch
nicht unterstützt“.

**Regel:** Ein Wandknoten besteht aus **einem Paar** und **anstoßenden Wänden**.

- Das Paar ist die vorhandene Ecke oder der gerade Stoß zweier Wände. Es bleibt, wie es ist.
- Jede weitere Wand, die an diesem Punkt endet, stößt stumpf an die Seitenfläche einer Wand des
  Paars – wie ein T-Anschluss, nur am Wandende statt in der Wandmitte.
- Hauptwand ist die Wand des Paars, auf die die neue Wand am ehesten **quer** trifft.
- Die anstoßende Wand darf die anderen Wände am Knoten berühren, aber nicht überlappen.

**Was geht:**

- L-Ecke + dritte Wand, Kreuz aus vier Wänden, gerader Stoß + Querwand.
- Dünne, dicke und schräge dritte Wände, solange sie keine andere Wand überlappen.
- Wandstärke jeder Wand am Knoten ändern.
- Speichern und Laden: Der Knoten steht in den vorhandenen Listen `wallJoins` und
  `wallTJunctions`. **Kein neues Dateiformat.**

**Löschen, Verschieben, Ende wegziehen:** Verlässt eine Wand den Knoten, verbinden sich die
Wände, die bleiben, neu.

- Fehlt eine Wand des Paars, bilden zwei der übrigen Wände das neue Paar – zuerst zwei Wände
  auf einer Linie (gerader Stoß), sonst eine Ecke. Die anderen stoßen wieder an.
- Beispiel Kreuz: Die westliche Wand wird gelöscht. Nord- und Südwand bilden einen geraden
  Stoß, die Ostwand stößt an.
- Werden mehrere Wände des Knotens zusammen verschoben, gilt dasselbe für beide Gruppen
  getrennt: die bewegten unter sich, die stehenden unter sich.
- Wird der ganze Knoten verschoben, bleibt er unverändert.

**Abgelehnt, mit Begründung:**

- Eine Wand in derselben Richtung wie eine Wand des Knotens (sie läge auf ihr).
- Eine Wand, die eine andere Wand am Knoten überlappt: „Wandknoten: Die Wand überlappt eine
  andere Wand am Knoten. Schräge Knoten sind noch nicht möglich.“
- Mehrere **freie** Wandenden an einem Punkt ohne Paar (nur durch gelöste Anschlüsse möglich):
  weiterhin „Mehrfachanschluss noch nicht unterstützt“.
- Eine Wand so verschieben, dass ihr Ende auf einem vorhandenen Knoten oder einer Ecke landet:
  weiterhin abgelehnt. Die Wand dorthin **zeichnen** oder ihr **Ende dorthin ziehen** geht.

**Umsetzung:**

- `t-junction.ts`: `isNodeT`; `deriveTJunction(host, incoming, hostEndJoined)` lässt einen T am
  Ende der Hauptwand zu, wenn dieses Ende mit einer anderen Wand verbunden ist.
- `t-relations.ts`: gibt `hostEndJoined` weiter und prüft am Ende, dass anstoßende Wände keine
  andere Wand am Knoten überlappen.
- `connections.ts`: `reconcileWallJoins` legt für die dritte und vierte Wand einen T an statt
  abzulehnen; Enden, die anstoßen, zählen nicht zur Ecke.
- `node-repair.ts` (neu): `repairWallNodes` verbindet die Wände, die an einem Knoten bleiben.
  Aufgerufen beim Löschen (`delete.ts`), Verschieben (`prepared-translation.ts`) und beim
  Wegziehen eines Wandendes (`walls/actions.ts`).

**Prüfung:**

- `src/application/walls/nodes.test.ts` (10 Tests): L + dritte Wand mit Kontur, Kreuz mit vier
  Körpern, gerader Stoß + Querwand, dünn/dick/schräg, Ablehnung, Wandstärken, Speichern und
  Laden, Löschen jeder Wand, Verschieben einzeln/zu zweit/alle, Ende wegziehen.
- Angepasst: `connections.test.ts` und `command.test.ts` (dritte Wand an der Ecke geht jetzt).
- Insgesamt 1880 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (13.11.2026):** L-Ecke gezeichnet, dritte Wand nach Osten und vierte
  nach Norden am Eckpunkt angeschlossen – ohne Meldung. Westwand gelöscht: Die drei übrigen
  bleiben, „1 Wandanschluss wird gelöst“. Rückgängig stellt das Kreuz wieder her. Keine
  Konsolenfehler.

**Grenzen:**

- **Außermittige Achsen:** Der Knoten liegt auf den Wandachsen. Bei Achslage „Außen“ liegen die
  Wandkörper neben der Achse; an einem Knoten können sie dann versetzt aneinanderstoßen, vor
  allem nach dem Löschen einer Wand. Das Modell bleibt gültig, das Bild ist aber nicht immer
  das gewünschte. Mit mittigen Achsen entsteht das nicht.
- Schräge Knoten gehen nur, wenn die anstoßende Wand keine andere Wand überlappt (PR-N2).
- Die Fuge am Knoten ist ein stumpfer Stoß. Schichten nach Vorrang (U2) gelten am Knoten wie
  beim T-Stoß nur im Grundriss.
- Im Browser nicht geprüft: Verschieben am Knoten, Fenster in Knotenwänden, 3D-Ansicht. Diese
  Fälle decken die Tests ab, soweit oben genannt.

## Wandknoten: klare Meldungen und Paarbildung nach Wandkörper (PR-N2a, 13.11.2026)

Erste Stufe der Karte „N2a + Füllstück“ (Nutzerentscheidung 13.11.2026). Die Wände bleiben
Vierecke; die Lücke am schrägen Knoten schließen die Stufen F1–F3 mit einem berechneten
Füllstück.

**Befund vor dem Bau:** 15 Knotenfälle durchgerechnet. 13 gehen (Y-Knoten, schräges Kreuz,
schräge Ecke plus dritte Wand, gerader Stoß plus schräge Wand, dicke Wand an dünner Ecke,
Achslage „Außen“ mit Innenwand auf beiden Seiten). 2 werden abgelehnt.

**Meldungen:** Was ein Knoten nicht aufnehmen kann, sagt das Programm jetzt in klaren Worten.

- Wand in den Innenwinkel einer Ecke oder auf einer Wand des Knotens: „Wandknoten: Die neue
  Wand läge auf einer Wand des Knotens oder liefe in den Innenwinkel der Ecke. Das ist noch
  nicht möglich. Die Wand in eine andere Richtung führen oder kurz vor dem Knoten enden
  lassen.“
- Fünfte Wand oder zwei Wände in sehr spitzem Winkel: „Wandknoten: An dieser Wandfläche stößt
  am Knoten schon eine Wand an, die neue würde sie überlappen. Mehr als vier Wände oder zwei
  Wände in sehr spitzem Winkel sind an einem Knoten noch nicht möglich.“
- Abseits eines Knotens bleiben die bisherigen Meldungen des T-Anschlusses.

**Paarbildung:** Verlässt eine Wand des Paars den Knoten, bilden jetzt die zwei Wände das neue
Paar, deren **Wandkörper** am meisten aneinanderliegen – nicht mehr einfach zwei Wände auf einer
Achslinie.

- Anlass: Bei Achslage „Außen“ liegt der Wandkörper neben der Achse. Zwei Wände auf einer
  Achslinie können sich dann nur in einem Punkt berühren; als Paar standen sie versetzt
  nebeneinander.
- Maß: Jeder Wandkörper wird über den Knoten hinaus um die größte Wandstärke verlängert; die
  Überdeckung zweier Körper zählt. Bei Gleichstand gewinnt wie bisher der gerade Stoß.
- Bei mittigen Achsen ändert sich nichts.

**Umsetzung:** `corner-t-contact.ts` und `t-relations.ts` (Meldungen am Knoten),
`node-repair.ts` (Paarbildung mit `overlapPieces`).

**Prüfung:**

- `nodes.test.ts` (jetzt 13 Tests): die 13 funktionierenden Fälle mit Paar, Anstoß und
  Wandkörpern; die abgelehnten Fälle mit Meldung und unverändertem Modell; Paarbildung bei
  Achslage „Außen“ und unverändert bei mittigen Achsen.
- Insgesamt 1898 Tests, Prüfsumme der Geometrie unverändert.
- **Abnahme im Browser (13.11.2026), Außenwände mit Achslage „Außen“:** L-Ecke, dritte und
  vierte Wand am Knoten. Fünfte Wand schräg: Die neue Meldung steht im Eingabefeld, nichts
  wird gezeichnet. Linke Wand gelöscht: Die Wand nach unten und die Wand nach rechts bilden
  eine saubere Ecke mit Gehrung (vorher standen zwei Wände versetzt). Rückgängig stellt alles
  wieder her.

**Offen (Stufen F1–F3):** Lücke im Wandkörper am schrägen Knoten, dadurch Raumfläche rund
0,013 m² zu groß und Wandvolumen rund 0,04 m³ zu klein je Y-Knoten (30-cm-Wände, 120°).
Wand in den Innenwinkel und mehr als vier Wände bleiben abgelehnt (bräuchten Wandenden mit
Spitze, N2b).

## Füllstück am schrägen Wandknoten – Rechenkern (PR-F1, 13.11.2026)

Zweite Stufe der Karte „N2a + Füllstück“. Sie rechnet nur; im Programm ist davon noch nichts zu
sehen. Sichtbar wird das Füllstück mit F2 (Plan, Raumerkennung, 3D, Schnitt), in Mengen und
IFC mit F3.

**Das Problem:** Eine Wand ist ein Viereck, ihr Ende eine einzige gerade Schnittkante. Am
schrägen Knoten kann die anstoßende Wand mit einer Kante nicht beide Nachbarn treffen. Zwischen
zwei Wandflächen bleibt ein kleines Dreieck leer. Beim Y-Knoten aus 30-cm-Wänden unter 120°
sind das 0,013 m² Grundfläche.

**Die Lösung:** `wallNodeFillers(project)` berechnet dieses Dreieck. Es ist abgeleitet, wird nie
gespeichert und gehört zu genau einer Wand: der Wand, an die die dritte anstößt.

**Wie gerechnet wird:**

- Knoten sind die Punkte, an denen eine Wand an das **Ende** ihrer Hauptwand stößt.
- Die verbundenen Wandenden am Knoten werden gegen den Uhrzeigersinn geordnet. Zwischen je zwei
  Nachbarn stehen sich zwei Wandflächen gegenüber.
- Enden diese beiden Flächen am Knoten im selben Punkt, ist dort nichts offen.
- Sonst ist das Füllstück das Dreieck aus den beiden Endpunkten der Flächen und dem Punkt, in
  dem sich die Flächenlinien schneiden – der Ecke, die der Knoten mit spitzen Wandenden hätte.
- Ein Füllstück füllt nur Luft: Überdeckt das Dreieck eine Wand, entfällt es. Parallele Flächen
  ergeben keines. Sehr spitze Winkel (Ecke weiter als vier Wandstärken vom Knoten) auch nicht.

**Nachweis (Tests):** Für jeden Fall wird die Fläche des Knotens mit spitzen Wandenden
unabhängig berechnet. Wände plus Füllstück ergeben genau diese Fläche (auf 10⁻⁹ m²), und nichts
überlappt.

| Fall                                  | Füllstück | Fläche    | gehört zu |
| ------------------------------------- | --------- | --------- | --------- |
| L + dritte Wand, Kreuz, gerade + quer | keines    | –         | –         |
| Y 120°                                | 1         | 0,0130 m² | Wand B    |
| Y 90°/135°/135°                       | 1         | 0,0039 m² | Wand B    |
| L + 45° nach außen                    | 1         | 0,0225 m² | Wand B    |
| gerade + 45°, gerade + 30°            | keines    | –         | –         |
| schräge Ecke 60° + dritte, schräges X | keines    | –         | –         |

**Kein Füllstück, obwohl es nach Lücke aussehen könnte:**

- Dicke Wand an dünner Ecke: Das Ende der dicken Wand steht 15 cm über. Das ist ein Absatz,
  echte Geometrie, keine Lücke.
- Schräge Wand, deren Ende ganz auf einer Wandfläche liegt (L + 30° nach außen).
- Achslage „Außen“ mit vier Wänden: kein erfundenes Füllstück.

**Umsetzung:** `src/domain/elements/wall/node-fillers.ts` (`wallNodeFillers`,
`WallNodeFiller` mit `wallId`, `node`, `points`), je Modellstand einmal berechnet.

**Prüfung:** `node-fillers.test.ts` (5 Tests). Insgesamt 1903 Tests, Prüfsumme der Geometrie
unverändert. Keine Abnahme im Browser, weil noch nichts das Füllstück anzeigt.

**Grenzen:**

- Noch ohne Wirkung auf Plan, Raumflächen, 3D, Schnitt, Mengen und IFC (F2, F3).
- Der Flächennachweis gilt für mittige Achsen. Bei Achslage „Außen“ ist nur geprüft, dass kein
  falsches Füllstück entsteht.
- Wand in den Innenwinkel und mehr als vier Wände bleiben abgelehnt.

## Füllstück in Plan, Raumerkennung, 3D und Schnitt (PR-F2, 13.11.2026)

Dritte Stufe der Karte „N2a + Füllstück“. Das Füllstück aus F1 ist jetzt sichtbar und wirksam.

**Raumerkennung:** `enclosedRoomOutline` nimmt die Füllstücke zu den Wandumrissen. Ein Raum,
der an einem schrägen Knoten angelegt wird, endet an der Ecke, in der sich die Wandflächen
treffen – nicht mehr in der Lücke. Beispiel Y-Knoten: Der Raum ist ein schlichtes Viereck
zwischen vier Wandflächen; seine Fläche ist um die 0,013 m² der Lücke kleiner als zuvor.

**Grundriss:** Wand und Füllstück lesen sich als ein Körper.

- Füllung: Das Füllstück wird mit der Schnittfüllung seiner Wand gezeichnet (wie die ganze
  Wand, ohne einzelne Schichten) und lässt sich als diese Wand anklicken.
- Kontur: `wallPlanOutlines` entfernt jeden Strich, den eine Wand mit einem Füllstück teilt.
  Vom Füllstück bleibt nur die Kante, die an keiner sichtbaren Wand liegt – die neue
  Außenkante, die die Wandfläche bis zur Nachbarwand verlängert. Sie zählt zur Kontur der
  Wand, zu der das Füllstück gehört.
- Ist diese Wand ausgeblendet, wird ihr Füllstück nicht gezeichnet.

**3D, Schnitt, Gebäudekörper:** `buildPreviewSolid` nimmt je Füllstück ein Prisma vom Fuß
seiner Wand bis zu deren Höhe auf (`wallNodeFillerBody`), mit den Flächen dieser Wand. Schnitt
und Gebäudekörper lesen dieselben Flächen; es gibt dafür keine zweite Stelle.

**Umsetzung:** `rooms/enclosure.ts`, `wall-plan-outline.ts`, `plan-scene.ts` (`fillers` je
Wand), `PlanSceneRun.tsx`, `storey-solid.ts`, `node-fillers.ts` (`wallNodeFillerBody`).

**Prüfung:**

- `node-fillers-use.test.ts` (3 Tests): Raumumriss mit der richtigen Ecke und Fläche;
  Konturstriche ohne Naht, die neue Außenkante bei der richtigen Wand, kein Füllstück bei
  ausgeblendeter Wand; Körper mit dem Volumen der Wände plus Füllstück (0,036 m³ bei 2,80 m),
  fünf zusätzliche Flächen, rechtwinkliger Knoten unverändert.
- Insgesamt 1906 Tests. **Prüfsumme der Geometrie unverändert** – bestehende Modelle haben
  keine Füllstücke.
- **Abnahme im Browser (13.11.2026):** Y-Knoten aus drei Wänden mit mittiger Achse gezeichnet.
  Der Knoten ist geschlossen, die Wandfläche läuft ohne Kerbe von Wand zu Wand. Das Füllstück
  ist als eigene Fläche vorhanden (rund 18 × 17 Bildpunkte), in derselben Füllfarbe wie die
  Wand. Keine Konsolenfehler.

**Grenzen:**

- **Haarlinie im Bild:** Zwischen zwei aneinanderstoßenden Füllflächen kann der Bildschirm
  eine sehr feine helle Linie zeigen – wie schon an jeder Gehrung zweier Wände. Sie ist keine
  Kontur und erscheint nicht im Druck als Strich.
- **Vorhandene Räume** behalten ihren gespeicherten Umriss, bis sie neu angelegt werden.
- **Wand mit Schichtaufbau:** Das Füllstück zeigt die Füllung der ganzen Wand, keine Schichten.
- **Wand an Dach getrimmt:** Das Füllstück reicht bis zur gespeicherten Wandhöhe und folgt der
  Dachschräge nicht.
- Fang und Auswahlrahmen kennen das Füllstück nicht: Seine Ecke ist kein Fangpunkt.
- Im Browser nicht geprüft: 3D-Ansicht und Schnitt (durch Tests am Körper gedeckt), Raum
  anlegen am Knoten (durch Test gedeckt), Achslage „Außen“.
- Mengen und IFC folgen mit F3.

## Füllstück im IFC-Export; Mengen (PR-F3, 13.11.2026)

Letzte Stufe der Karte „N2a + Füllstück“.

**IFC:** Die Wand, zu der ein Füllstück gehört, geht mit **zwei Körpern** in den Export: ihrem
eigenen Profil und dem Füllstück, beide als `IfcExtrudedAreaSolid` in derselben
Körperdarstellung (`'Body','SweptSolid'`), im Koordinatensystem der Wand und bis zu deren
Höhe. Es bleibt **eine** `IfcWall` je Wand; das Füllstück ist kein eigenes Bauteil.

- Mehrere Körper in einer Darstellung sind in IFC zulässig.
- Wände ohne Füllstück und Modelle ohne schrägen Knoten werden unverändert geschrieben.
- Umsetzung: `src/interop/ifc/writer.ts` (`body` nimmt weitere Profile; je Geschoss
  `wallNodeFillers`).

**Mengen – Befund, keine Änderung:** Die Wandliste misst über die **Wandachse**: Länge × Höhe ×
Stärke, abzüglich Öffnungen; Ecken und Anschlüsse werden nicht gegeneinander verschnitten
(docs/MENGEN.md). Die Lücke am Knoten war dort also nie enthalten und fehlt auch nicht: Jede
Wand zählt bis zum Achspunkt des Knotens. Ein Füllstück in der Liste würde diese Regel
durchbrechen und am Knoten doppelt zählen. Die frühere Aussage, dem Wandvolumen fehlten je
Knoten rund 0,04 m³, gilt für den **Wandkörper** (3D, Schnitt, IFC), nicht für die Mengenliste.
Ein Test hält das fest.

**Prüfdatei für Archicad:** `node --experimental-strip-types
scripts/generate-node-acceptance-ifc.mjs <Ordner>` erzeugt `NOVIKOV-Wandknoten-Test.ifc`
(`benchmarks/node-ifc-acceptance.ts`):

- links ein Y-Knoten bei (4, 0) mit den Wänden y-a, y-b, y-c; y-d und y-e schließen den Raum
  „Raum am Knoten“ zwischen y-a und y-c. Wand **y-b** trägt das Füllstück.
- rechts zum Vergleich ein rechtwinkliger Knoten bei (16, 0) mit r-a, r-b, r-c ohne Füllstück.

**In Archicad zu prüfen (Nutzer):**

1. Am Y-Knoten ist zwischen y-a und y-c keine Kerbe im Wandkörper.
2. y-b wird als **eine** Wand geführt (ein Eintrag), nicht als zwei.
3. Der Raum endet an der Wandecke; seine Fläche stimmt mit NOVIKOV überein.
4. Der rechtwinklige Knoten sieht aus wie bisher.

**Prüfung:**

- `benchmarks/node-ifc-acceptance.test.ts` (3 Tests): y-b hat zwei Körper, der zweite ist ein
  Dreieck von 0,013 m² am Wandanfang, 2,80 m hoch; alle anderen Wände haben einen Körper;
  8 `IfcWall`; ohne schrägen Knoten keine Darstellung mit zwei Körpern; Mengenliste über die
  Achse.
- Insgesamt 1909 Tests. **Prüfsumme der Geometrie unverändert** – sie umfasst den IFC-Export
  der 14 Vergleichsmodelle.

**Grenzen:**

- **Archicad-Abnahme steht aus.** Wie Archicad zwei Körper je Wand darstellt, ist nicht
  geprüft.
- **Wand an Dach getrimmt:** Sie geht als Flächenkörper (B-rep) hinaus; ihr Füllstück wird
  nicht exportiert.
- Die Materialliste (Schichten) zählt das Füllstück nicht; sie folgt der Wandliste.
