# L-music-posts, kiosk edition

Charts: `mit-hinweisen/<slug>.png`, `ohne-hinweise/<slug>.png`, data `<slug>.csv`, script `scripts/<slug>.py` (run from the repo root). All numbers exclude the eight kiosk-hidden channels. Without them, community posts come from 32 channels (454 posts) instead of 38 (537).

| fact id | chart (path or "none") | holds without hidden channels? | number (all 47) | number (kiosk 39) | de (kiosk edition) | note |
|---|---|---|---|---|---|---|
| L056 | charm-meistgenutzter-song | yes | 38 of 45 T-Flow long-form videos; 38 of 264 credited videos (14 %) | 38 of 45; 38 of 222 credited videos (17 %) | Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April. | Covered subset = polled since 25.06.2026. |
| L057 | umfragen-stimmen-gegen-likes | yes | 116 of 116 polls, median 20,5 votes per like | 100 of 100 polls with a like count (115 polls), median 21,6 votes per like | Eine Umfrage im Community-Tab bekommt im Mittel gut 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 100 Umfragen mit Like-Zahl. | Dot plot of median likes vs median votes per channel, 18 channels with ≥ 2 polls with likes, log axis. |
| L116 | none | no | 3 posts, newest "vor 5 Jahren"; 0 posts on two big channels | the biggest visible channels post: Spiel und Zeug 18 posts (newest "vor 2 Monaten"), simon42 20 ("vor 1 Monat") | – | see below |
| L118 | schuhgroessen-umfrage | yes | 5.339 votes, rank 3 of 136 polls | 5.339 votes, rank 3 of 115 polls | Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und über 5.300 Leute haben bei Spiel und Zeug brav abgestimmt. | Top 10 polls by votes; emoji stripped from the poll texts in the labels. |
| L120 | vorschaubilder-takt | yes | 1/2/5/10 s steps; 1.396 videos, 197.930 frames | same steps; 984 videos, 138.720 frames; 5 s up to 900 s, 10 s from 901 s | Wenn man über die Zeitleiste fährt, sieht man bei Videos bis zwei Minuten jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden. | Without the hidden channels the 5 s / 10 s boundary is exactly 15 minutes, no overlap zone. |
| L117 | posts-gegen-uploads | yes | 49 posts vs 2.059 uploads (42 per post) | 46 posts vs 965 uploads (21 per post), 381 of them long; 18 of 39 channels posted | In den letzten drei Monaten kamen auf 965 Uploads gerade einmal 46 Community-Posts. | Per-channel dot plot, uploads vs posts, 91 days to 18.10.2026. |
| L163 | kanaele-ohne-musik | yes, with a visible channel | 1 of 2.334 and 2 of 1.015 (both channels hidden); haus:automation 0 of 123 | haus:automation 0 of 123; Jan Pörtner 1 of 291; 6 channels with ≥ 40 checked videos have none | haus:automation hat 123 Videos, die wir auf Musik geprüft haben, und kein einziges davon nennt einen Song. | Share of checked videos with a credit, channels with ≥ 40 checked videos. |
| L164 | friendships-geteilter-song | yes | 6 channels, 11 Shorts; 4 of 161 tracks on ≥ 2 channels | 6 channels, 11 Shorts; 3 of 132 tracks on ≥ 2 channels | Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen. | |
| L165 | none | yes, without one example | 12 credits from 8 mainstream artists | 11 credits from 7 artists (the Mozart example is gone) | Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und Spiel und Zeug hat einen Weihnachts-Short mit Mariah Carey unterlegt. | see below |

## Not chartable for the kiosk

- L116: does not hold. All three channels it names are hidden, and the largest visible channels post regularly.
- L165: a list of individual songs, no comparison to draw. The sentence works without a chart.
