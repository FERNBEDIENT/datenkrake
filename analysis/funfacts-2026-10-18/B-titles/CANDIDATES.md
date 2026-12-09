# B-titles: candidates

Snapshot 2026-10-18 22:08 UTC. Scripts run from the repo root with `.venv-analysis/Scripts/python.exe <file>`; `.sql` files run as-is in DuckDB (read-only). Shared helpers in `sql/common.py`.

Definitions used throughout:
- **Title A/B test** = a video with two or more distinct titles in `video_variants` (bundles seen in search in the same window), after NFC normalisation and merging @mention-rendering twins. **Decided** = published before 2026-10-03, so the 15-day variant window is over.
- **The audience's pick** = `videos.title` (current title), when it is one of the tested titles (`is_canonical` is not usable for this, see Notes).

### The most common title length is the maximum: 100 characters
- fact: Among long-form videos the single most frequent title length is exactly 100 characters, YouTube's limit (340 titles), ahead of 99 (298) and every "natural" length (best: 67 characters, 289); 34 of 47 channels have hit the limit at least once.
- de: Die häufigste Titellänge bei langen Videos ist genau 100 Zeichen, also exakt das Maximum, das YouTube überhaupt zulässt.
- number: 340 at 100, 298 at 99, 289 at 67 | n: 14.962 long-form titles without "@" | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/06_hundred_char_wall.sql | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/hundred-wall.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: two channels carry the spike (WeLoveTech 100 of 942 titles at exactly 100, smartrev 82 of 734); without them 100 characters (163) is no longer the mode (59 characters, 282). Say "two channels write to the wall" if asked.
- verdict: 

### KI replaced Alexa in titles
- fact: Alexa appeared in 10,1 % of long-form titles in 2017; in 2026 it is in 7 titles (0,4 %, 7 channels), while KI/AI is in 158 (7,9 %, 31 channels); the lines crossed in 2023.
- de: 2017 stand in jedem zehnten Titel Alexa, dieses Jahr nur noch in sieben, und KI steht inzwischen in 158 Titeln von 31 Kanälen.
- number: Alexa 2017 10,1 % (38 titles), 2026 7 titles; KI 2026 158 titles | n: 1.991 long-form uploads in 2026, 378 in 2017 | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: the KI regex also counts ChatGPT, Claude, Gemini, OpenAI and LLM; current titles only, so a retitled old video counts in its publication year.
- verdict: 

### Questions, numbers, exclamation marks: no recipe wins title tests
- fact: In 279 decided title A/B tests (33 channels), the audience picked the version with a question mark 76 times and the version without 74 times; for numbers it is 45 to 49, for exclamation marks 61 to 53, and the shorter title won 45,7 % of 529 pairs.
- de: In 150 Titel-Duellen, in denen nur eine Version ein Fragezeichen hatte, hat das Publikum 76-mal die Frage gewählt und 74-mal die ohne, das ist reiner Zufall.
- number: question 76:74, digit 45:49, exclamation 61:53, shorter wins 45,7 % | n: 279 tests, 529 winner-loser pairs | window: published 2026-05 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/01_ab_winner_traits.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a few channels make up most pairs (simon42 77, SmarthomeAssistent 64, c't 3003 60), and a null at n = 150 cannot rule out small effects; brand names in the pick come closest to an effect (43:26, p = 0,053).
- verdict: 

### Nearly a third of new long-form videos run a title test
- fact: Of 819 long-form videos published 1 June to 2 October 2026, at least 247 (30,2 %) ran a title A/B test; CTech&Media tested 15 of 16, simon42 18 of 20, c't 3003 27 of 32, while 12 of 44 channels never tested.
- de: Fast jedes dritte neue lange Video läuft mit mehreren Titeln gleichzeitig, bei CTech&Media waren es seit Juni 15 von 16.
- number: 247 / 819 = 30,2 % | n: 819 videos, 44 channels | window: published 2026-06-01 to 2026-10-02
- source: video_variants, video_titles, videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/09_ab_test_rate_by_channel.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: a lower bound: we only see a test if search shows us two titles within 10 searches per poll, so short or lopsided tests are missed.
- verdict: 

### Titles of long videos almost doubled in length, then stopped
- fact: The average long-form title grew from 37 characters (2010) to 69 (2026), +26 characters within the same channel; it has been flat at 66 to 70 since 2021.
- de: Ein Videotitel war 2010 im Schnitt 37 Zeichen lang, heute sind es 69, aber seit 2021 wachsen die Titel nicht mehr.
- number: 37,3 to 69,2 chars; within-channel +26,5 | n: 14.932 long-form videos | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/07_title_length_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: 2010 has only 3 channels and 140 videos; these are today's titles of videos that still exist, so old titles may have been edited later.
- verdict: 

### Only two titles were ever used twice by accident
- fact: 23.210 videos carry 23.072 different titles; only 7 titles appear on two or more channels, and 5 of those are joint uploads of the same collab video on the same day; the two accidental twins are "Wie geht es weiter?" (Spiel und Zeug 2020, Stecker Checker 2024) and "Homeserver von außen erreichbar machen!" (c't 3003 2025, Niels Maseberg 2026).
- de: Unter 23.210 Videos haben nur zwei Kanäle zufällig denselben Titel benutzt, alle anderen Doppelungen sind abgesprochene Gemeinschaftsvideos.
- number: 7 shared titles, 2 accidental | n: 23.210 videos, 47 channels | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: exact match after lowercasing; near-duplicates (one character apart) are not counted.
- verdict: 

### 246 Star Citizen videos in a smart-home corpus
- fact: The second most common two-word title opening, after "Home Assistant" (728), is "Star Citizen" (246), all from Tipps, Tests & News between December 2018 and August 2021.
- de: Nach Home Assistant beginnen die meisten Titel mit Star Citizen, 246 Videos, alle vom Kanal Tipps, Tests & News.
- number: 246 | n: 23.210 | window: 2018-12-23 to 2021-08-22
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: one channel by construction; that is the point.
- verdict: 

### Exclamation marks went from rare to every third title
- fact: 0,7 % of long-form titles in 2010 had an exclamation mark, 32,4 % in 2025 (27,3 % in 2026); within the same channels the rise is +26,6 points; question marks went from 1,4 % to 26,0 %.
- de: 2010 hatte kaum ein Titel ein Ausrufezeichen, 2025 jeder dritte, und das liegt nicht an neuen Kanälen, sondern die alten schreiben selbst so.
- number: 0,7 % to 32,4 %; within-channel +26,6 pp | n: 14.932 long-form videos, 11 channels in the FE comparison | window: 2010 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/08_title_features_by_year.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: the fixed-effect check rests on 11 channels active both before 2018 and after 2023.
- verdict: 

### Home Assistant peaked in titles in 2024
- fact: The share of long-form titles naming Home Assistant rose from 0 (2019) to 26,1 % in 2024 and has fallen since, to 20,7 % in 2026.
- de: Home Assistant stand 2024 in mehr als jedem vierten Titel, seitdem geht der Anteil zurück, dieses Jahr sind es knapp 21 %.
- number: 26,1 % (2024) to 20,7 % (2026) | n: 1.963 and 1.991 long-form uploads | window: 2015 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/11_alexa_vs_ki.py | figure: analysis/funfacts-2026-10-18/B-titles/figures/mit-hinweisen/alexa-ki.png (right panel)
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: the 2019-2024 rise refreshes the known transcript finding (audit #20, "from the audit, refreshed"); only the 2024 peak and decline are new, and channel mix changes each year (new channels joined in 2025-26).
- verdict: 

### One collab, two wordings: "11 Profis" vs "11 Experten"
- fact: On 15 December 2024 four channels uploaded the same forum announcement; Steuer dein Leben and Smart-Live titled it "Mehr SmartHome geht nicht – 11 Profis, ein neues Forum!", smart home & more and SmartHome yourself wrote "11 Experten".
- de: Vier Kanäle haben am selben Tag dasselbe Video hochgeladen, zwei nannten sich darin Profis und zwei Experten.
- number: 4 videos, 2 wordings | n: 4 | window: 2024-12-15
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/12_shared_titles.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: anecdote; video ids pjhGfJZDKkA, SDFzbZRtE0w (Profis), 5gVrhBsHcX8, 1hBYIShBWi8 (Experten).
- verdict: 

### The YouTube cliché "Ich habe X getestet" barely exists here
- fact: "im Test" is in 1.112 titles across 35 channels, but the pattern "Ich habe ... getestet" appears in just 6 of 23.210 titles, and "Ich" at all in 2,7 %.
- de: Der typische YouTube-Titel "Ich habe X getestet" kommt in über 23.000 Videos nur sechsmal vor, hier heißt es fast immer nüchtern "im Test".
- number: 6 vs 1.112 | n: 23.210 | window: all
- source: videos, channels | sql: analysis/funfacts-2026-10-18/B-titles/sql/04_templates.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: regex-based; "Ich hab ... getestet" or "getestet: ..." variants are not counted ("getestet" alone: 82 titles).
- verdict: 

### A three-way title test that ran five weeks, and then a fourth title won
- fact: simon42's video x9T9Ap491KQ showed three titles side by side for 32 days (16 Aug to 17 Sep 2026); none of them is the title today, which is a new one that merges the leading hook "Fremde IPs" with the promise "so machst du ... sicher".
- de: Bei simon42 liefen drei Titel fünf Wochen lang gegeneinander, und am Ende kam ein vierter, der aus den beiden besten zusammengebaut ist.
- number: 32,0 days, 3 titles live, 4th title since 17 Sep | n: 1 video | window: 2026-08-16 to 2026-10-18
- source: video_titles, video_variants, videos | sql: analysis/funfacts-2026-10-18/B-titles/sql/03_longest_overlap_titles.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5 (kept as the "longest test" superlative)
- caveat: overlap is measured from video_titles seen-windows (player plus search); the fourth title is a creator edit, not an audience pick.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Longest title test (2+ titles alive at once, translations and @-twins excluded) | 32,0 days, 3 titles | x9T9Ap491KQ (simon42) | Fremde IPs in deinen Logs? So machst du dein Home Assistant sicher! | sql/03_longest_overlap_titles.py |
| Most titles tested in one A/B test | 9 | ltZ05e1a60o (simon42) | Temu Gadgets im Home Assistant Check: Was landet im Müll? | sql/02_ab_records.py |
| Most distinct titles recorded for one video | 10 (9 German, 1 English translation) | nzUDV-gLJQo (simon42) | Was passiert, wenn ein Smart-Home-Nerd Vater wird 😅 | sql/02_ab_records.py |
| Most variant bundles (title + thumbnail) | 12 (7 titles, 5 thumbnails) | uiyfxtosuCk (simon42) | Ich habe 3 Monate mit Claude in Home Assistant gelebt — Das sind meine Erfahrungen | sql/02_ab_records.py |
| Highest A/B test rate, long-form, Jun to Sep 2026 | 15 of 16 (94 %) | UCoOZ8x60iJYz8aqpKZJ5Mkw (CTech&Media) | | sql/09_ab_test_rate_by_channel.py |
| Longest title (without @ mention) | 100 chars (388 titles share this) | eJLu0uamKl8 (SmarthomeAssistent), one example | Kärcher EWM 2 vs FC5 Cordless vs FC7 Cordless - Das sind die Unterschiede der beliebten AKKU-WISCHER | sql/05_superlatives.py, sql/06_hundred_char_wall.sql |
| Longest title as rendered (@mention expanded past the limit) | 115 chars | tbmr-BivL3g (pixeledi Tech Hub) | TechTalk#8 Linux Mint, Distro Hopping, digitale Souveränität und Open Source mit @Nicht der Weisheit letzter Schluß | sql/05_superlatives.py |
| Shortest title | 3 chars (Short) | sm_UA6qSk30 (appgefahren) | SEQ | sql/05_superlatives.py |
| Shortest long-form title | 4 chars | l75lOPQScFM (Tipps, Tests & News), ndR7iSHIlwQ (appgefahren) | WeFi / Camu | sql/05_superlatives.py |
| One-word titles | 56 (pixeledi Tech Hub 22) | | | sql/05_superlatives.py |
| Titles ending in "..." or "…" | 201 (0,87 %), smartrev 117 | | | sql/05_superlatives.py |
| Title used most often | 24 videos, 2022-11-30 to 2022-12-23 (three spellings) | Meine smarte Welt | Home Assistant Adventskalender - @MeinedigitaleWelt | sql/12_shared_titles.sql |
| Title shared by most channels | 5 channels, same day 2023-07-30 | 0QOUf9A3fxs, LCIRqJu261I, hER6Jbw6-H4, hi3KscGD1MY, nIcbZcDuJPs | Home Assistant Community Showcase - Entdecke die Vielfalt unserer deutschsprachigen YouTuber! | sql/12_shared_titles.sql |
| Earliest title with an emoji (current titles) | 2018-05-27 | WfjIH-U0Nvs (Tipps, Tests & News) | Huawei P20 Pro - Superslowmo 4K 😋 | sql/08_title_features_by_year.py |
| Earliest title with a question mark | 2010-12-03 | IBTJRQcm1HA (Daniel Klozbücher / IT-ION GmbH) | Weet for Mac - Der Nachfolger für Tweetie? | sql/08_title_features_by_year.py |
| Highest € price in a title | 40.000 € | oOyzzgdvy_w (Spiel und Zeug) | 40.000€ Weihnachtsgeschenke | sql/10_words_prices_english.py |
| Channel naming itself most often | 455 of 700 titles (65 %) | verdrahtet | | sql/05_superlatives.py |
| Channels that never name themselves in a title | 23 of 47 | | | sql/05_superlatives.py |

## Notes

- `is_canonical` is sticky: the collector sets it whenever the player endpoint returns that title and never clears it, and the player itself rotates titles during a test. 24 299 of 24 422 rows are canonical. I used `videos.title` as the audience's pick. 8 of 327 raw variant-based tests (before merging @-twins) have a current title that was never among the tested ones (creator edit afterwards); they are excluded.
- `video_titles` holds 111 NFC/NFD Unicode twins (e.g. "prüft" composed vs decomposed: search and player return different normalisations). Normalise with NFC before counting distinct titles.
- The player renders @mentions as display names and search as handles, so one title can appear twice with different @ text, and long display names can push a stored title past 100 characters (tbmr-BivL3g, 115). Creator-supplied English translations also show up as separate titles. `sql/03` and `common.mention_key` handle both; the brief's "longest-running A/B test" is meaningless on raw `video_titles` (artefacts run 100+ days) and capped at 15 days on `video_variants` alone.
- A/B detection is a lower bound: the collector runs 10 searches per poll during the first 15 days; tests with a lopsided split or that end fast can be missed.
- All "per year" numbers use the current title of videos that still exist. Old titles could have been edited after publication; we cannot see that before 2026-05-25.
- Brand list for the A/B comparison is in `sql/common.py` (LLM product brands with 40+ mentions plus a few consumer names); it is only used for the near-miss brand result.
- Figures: `figures/{mit-hinweisen,ohne-hinweise}/hundred-wall.png` (data `figures/hundred-wall.csv`, script `sql/fig_hundred_wall.py`) and `figures/{...}/alexa-ki.png` (data `figures/alexa-ki.csv`, written by `sql/11_alexa_vs_ki.py`, drawn by `sql/fig_alexa_ki.py`). Titles and descriptions are in the PNG metadata.
- Long-form "n" in the length and punctuation facts: 14.932 long-form videos published 2010 or later.
