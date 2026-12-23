# Goallion

Fußballquiz, bei dem die naheliegende Antwort verliert. Deutsch und Englisch, läuft im Browser: https://giggeles.github.io/goallion/

Reines HTML, CSS und JavaScript ohne Bauschritt. Zum Ausprobieren den Ordner mit einem kleinen Webserver öffnen, zum Beispiel `python3 -m http.server`.

| Datei | Inhalt |
| --- | --- |
| `app.js` | Oberfläche und Spielarten |
| `spiel.js` | Antworten erkennen, Punkte, Tagesrätsel, Duell-Codes |
| `welt.js` | zeichnet das Pixelstadion: sechs Ausbaustufen, Tageszeiten, Fankurve, Ball |
| `regie.js` | Bewegungen: Angriff, Torjubel, Ausbau des Stadions, Posen des Löwen |
| `bilder.js`, `atlas.js`, `atlas.png` | Figuren und Zeichen |
| `zahlen.js` | nachgeprüfte Zuschauerzahlen zum Vergleichen |
| `ton.js`, `ton/` | Klänge mischen: Fankurve, Kapelle, Pfiffe |
| `texte.js` | alle Texte auf Deutsch und Englisch |
| `daten.js`, `karte.js` | Fragen, Antworten und Europakarte (erzeugt) |

Die Wahrscheinlichkeiten sind geschätzt. Datenquellen: Transfermarkt, Pantheon, Fjelstul World Cup Database, international_results, engsoccerdata, openfootball, GeoNames, Natural Earth. Schrift: Jersey (SIL Open Font License, siehe `schrift/`). Herkunft der Klänge: `ton/LIZENZEN.txt`.
