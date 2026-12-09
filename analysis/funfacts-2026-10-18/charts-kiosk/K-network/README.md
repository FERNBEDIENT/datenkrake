# K-network, kiosk edition

Channel-graph facts are recomputed from `analysis_network` scope `channels` with the hidden channels dropped as nodes and on both ends of every edge before shares, nearest neighbours and pair counts are computed (39 nodes, 692 edges). Scripts in `scripts/` run from the repo root; `scripts/_bars.py` holds the bar helper and the graph loader.

The keyword map (scope `keywords`) and the global transcript-term map (scope `transcript_terms`) are precomputed graphs that include the hidden channels' documents. Their communities, degrees, edge weights and betweenness cannot be recomputed without those documents, so the facts built on them are marked "not recomputable for the kiosk" and get no chart.

| fact id | chart (path or "none") | holds without hidden channels? | number (all 47) | number (kiosk 39) | de (kiosk edition) | note |
|---|---|---|---|---|---|---|
| K052 | mit-hinweisen/publikum-ueberschneidung.png | yes, new subject | größter Kanal (437.000 Abonnenten, ausgeblendet): 4,3 % beim nächstverwandten Kanal; T-Flow Smart Home 60,5 % bei simon42 | größter Kanal Spiel und Zeug (417.000): 7,1 % (4.115 von 57.706) bei SmarthomeAssistent, niedrigster Wert; T-Flow Smart Home 60,5 % (838 von 1.384) bei simon42 | Spiel und Zeug ist mit 417.000 Abonnenten der größte Kanal im Kiosk, aber selbst beim nächstverwandten Kanal, SmarthomeAssistent, kommentieren nur 7 % seiner Kommentierenden ebenfalls. | Chart shows channels with at least 100 commenters (37). The share is for the best single partner, not any other channel. |
| K053 | none | partly | „[Musik]“ in 4.673 Transkripten, gesprochen in 605; häufigster Begriff der Gesamtkarte | „[Musik]“ in 3.160 von 8.008 Transkripten, gesprochen in 321 | Die automatischen Untertitel blenden in rund 3.200 von 8.000 Videos „[Musik]“ ein, gesprochen wird das Wort nur in 321. | Tag vs spoken recounted from transcript_segments. "Most frequent term" comes from the global transcript_terms map and is not recomputable; two numbers, no chart. |
| K054 | mit-hinweisen/naechster-nachbar.png | yes | 9 von 47, nächster 4 (T-Flow Smart Home), 6 gegenseitige Paare | 9 von 39, nächster 4 (T-Flow Smart Home), 5 gegenseitige Paare | Für neun der 39 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat. | The three biggest kiosk channels have 3,6 to 10,8 times its subscribers. |
| K112 | none | not recomputable for the kiosk | 99 vs 93 Wörter | – | – | Keyword map. |
| K113 | none | not recomputable for the kiosk | 183 Nachbarn | – | – | Keyword map. |
| K114 | none | not recomputable for the kiosk | Jaccard 0,47 | – | – | Keyword map. |
| K115 | mit-hinweisen/kanalpaare-verbunden.png | yes | 94,3 % (1.019 / 1.081); ohne die zwei kleinsten 99,1 % | 93,4 % (692 / 741); ohne SmartHütte und FERNBEDIENT 98,9 % (659 / 666) | Von allen möglichen Kanal-Paaren teilen sich 93 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %. | Lower-triangle matrix, empty pairs framed in red; 564 pairs share 10 or more. |
| K158 | none | not recomputable for the kiosk | 3 Gemeinschaften mit je 2 Wörtern | – | – | Keyword map. |
| K160 | mit-hinweisen/marken-zentrum.png | yes | 44 von 47 Karten; Mittelpunkt auf 29 von 46 | 38 von 39 Karten (nur FERNBEDIENT ohne); allein vorn auf 27 von 38, Alexa 3 | Home Assistant taucht auf 38 von 39 Marken-Karten auf und ist bei 27 Kanälen die Marke, um die sich alles dreht. | Per-channel maps are recomputable by dropping the hidden channels' maps. Two maps have a tie for first place and are not counted; the original query broke ties arbitrarily. |
| K161 | none | not recomputable for the kiosk | Betweenness 0,050, Platz 1 vs 72 | – | – | Keyword map. |
| K162 | mit-hinweisen/kommentierende-je-abonnent.png | yes, new top | 0,36 je Abonnent beim Spitzenreiter (ausgeblendet); Smart Dome 0,012 | Marc testet... 0,285 (7.097 bei 24.900); Smart Dome 0,0124 (178 bei 14.300) | Bei Marc testet... kommt auf dreieinhalb Abonnenten ein Mensch, der schon mal kommentiert hat, bei Smart Dome nur auf achtzig. | Subscriber counts are rounded by YouTube. |

## Not chartable for the kiosk

- K112, K113, K114, K158, K161: not recomputable for the kiosk. They come from the precomputed keyword map, whose words, edges and communities include the hidden channels' documents.
- K053: the "most frequent term" ranking comes from the global transcript_terms map (same problem). The tag-vs-spoken part is recomputed above, but it is two numbers, not a chart.
