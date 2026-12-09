# Theme F: most replayed, candidates

All heatmap numbers come from the 2 037 videos that have a "most replayed" curve (`heatmap_markers`, 100 markers each, score 1 = the video's own peak). YouTube only shows that curve for videos with enough views, so this is a popular subset, not the corpus. "Long-form" below = not `is_short` and not `was_livestream` (1 652 videos). The curve is cumulative over a video's life, so the 24 August view-count change does not split it. Snapshot 2026-10-18 22:08 UTC.

### The most replayed moment is the second the ad ends
- fact: In 97 of 244 heatmap videos with a SponsorBlock-marked sponsor read (40 %), the replay peak is the marker in which the sponsor read ends; a random marker would hit that point 2,7 times. Self-promo and "interaction" segment ends get the peak 1 of 71 and 0 of 77 times. Aligned on the ad end, the mean score jumps from 0,12 during the read to 0,68 at its end.
- de: Bei 97 von 244 Videos mit markierter Werbung ist die meistgesehene Stelle genau der Moment, in dem die Werbung aufhört, also da, wo alle landen, die vorspulen.
- number: 97 of 244 (39,8 %), expected 2,7; selfpromo 1/71, interaction 0/77; aligned mean 0,12 before vs 0,68 at the end | n: 244 videos (270 sponsor segments in the aligned curve) | window: all
- source: heatmap_markers, ad_segments, videos, channels | sql: sql/01_sponsor_end_peak.sql, sql/01b_sponsor_end_aligned_curve.sql | figure: figures/mit-hinweisen/werbeende.png, figures/ohne-hinweise/werbeende.png (data figures/werbeende.csv)
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 2 = 9
- caveat: 225 of the 244 videos are c't 3003 (59 of 116 hit) and Spiel und Zeug (36 of 109), because SponsorBlock data exists mostly for those two; it is a two-channel fact. "Vorspulen" is the plausible reading (manual skip or SponsorBlock auto-skip landing there), the data does not show the skip itself.
- verdict: 

### "Werbung Ende" is c't 3003's most replayed phrase
- fact: c't 3003 says "Werbung Ende" in 113 of its 162 long-form heatmap videos with transcript; in 62 of them (55 %) the replay peak is the marker with those words or the one right after (36 exactly on it). Corpus-wide, the "end of ad" phrases are 41 times more common in peak markers than in other markers.
- de: Bei c't 3003 ist in mehr als der Hälfte der Videos mit Werbung die meistgesehene Stelle genau da, wo „Werbung Ende“ gesagt wird.
- number: 62 of 113 (55 %), 36 exactly on the marker | n: 113 videos | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/02_ct3003_werbung_ende.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Auto captions; a garbled "Werbung Ende" is missed, so 113 is a lower bound. Same mechanism as the first candidate; tell only one of the two on stage. The 41x lift (37 of 916 peak markers vs 90 of 90 684 other markers, long-form videos with transcript) is the last query in the same .sql.
- verdict: 

### Nobody wants the last five percent
- fact: Averaged over 1 652 long-form videos, the replay curve is a hump: the middle (45 to 55 % of runtime) scores 0,26, the last 5 % scores 0,08, about a third of the video's average (0,22). Only 41 videos (2,5 %) have their peak in the last tenth, where a random peak would land 10 % of the time.
- de: Die letzten fünf Prozent eines Videos werden nur ein Drittel so oft angesehen wie der Rest im Schnitt, und nur bei 2,5 % der Videos liegt die meistgesehene Stelle im letzten Zehntel.
- number: last 5 % 0,083 vs mean 0,222 (ratio 0,37), middle 0,263; peak in last 10 %: 41 of 1 652 (2,5 %) | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/05_average_curve.sql, sql/06_peak_in_last10.sql | figure: figures/mit-hinweisen/durchschnittskurve.png, figures/ohne-hinweise/durchschnittskurve.png (data figures/durchschnittskurve.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 2 = 9
- caveat: Scores are relative to each video's own peak, so the curve shows where people watch relative to the hotspot, not absolute retention. Equal-channel weighting gives the same shape (0,32 middle, 0,09 last 5 %).
- verdict: 

### WeLoveTech's viewers skip the greeting and land on the product name
- fact: In 62 % of WeLoveTech's 131 long-form heatmap videos the second marker (from about 8 s) scores higher than the first; across all long-form videos that happens in 6,7 %, and in no other channel with 10+ videos above 19 %. The WeLoveTech peak is never the first marker (0 of 131, corpus 13 %). 96 % of its videos open with "Hallo und herzlich willkommen", and the product name follows at about 8 to 15 s.
- de: Bei WeLoveTech wird die Begrüßung übersprungen, die Zuschauer steigen ab Sekunde acht ein, genau da, wo der Produktname fällt.
- number: 62 % vs 6,7 % (all long-form); peak at marker 0: 0 of 131 | n: 131 / 1 652 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/03_welovetech_marker1.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: One channel. Why viewers start at second 8 (skipping, or links that start there) is not visible in the data; say what happens, not why.
- verdict: 

### Peak position depends on the channel: 12 % in vs. 60 % in
- fact: The median replay peak of long-form videos sits at 39,5 % of runtime overall, but at 12,5 % for WeLoveTech and 16,5 % for c't 3003, and at 59,5 % for Daniel Klozbücher / IT-ION GmbH and 60,5 % for Alex Kly.
- de: Bei WeLoveTech liegt die meistgesehene Stelle im Mittel nach einem Achtel des Videos, bei Daniel Klozbücher erst nach drei Fünfteln.
- number: overall 0,395; WeLoveTech 0,125 (n 131); c't 3003 0,165 (n 207); Daniel Klozbücher 0,595 (n 72); Alex Kly 0,605 (n 13) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/07_peak_position_by_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Alex Kly has only 13 videos; Daniel Klozbücher (72) is the safer extreme. c't 3003's early peak is not only the sponsor end (15,5 % without a SponsorBlock sponsor, 16,5 % with one).
- verdict: 

### How-to videos are watched more evenly
- fact: Long-form videos with "Anleitung", "Tutorial", "einrichten", "So geht's" and similar in the title have a median marker score of 0,25 vs 0,16 for the rest, and more than twice the share of markers above 0,5 (17 % vs 7 %). With a channel fixed effect and log duration the gap is +0,04 (p < 0,001); within channel, how-tos are flatter in 8 of 10 channels.
- de: Anleitungen werden gleichmäßiger angeschaut, bei ihnen sind mehr als doppelt so viele Stellen fast so beliebt wie die Spitze wie bei anderen Videos.
- number: median score 0,25 vs 0,16; markers above 0,5: 17 % vs 7 %; FE +0,043 | n: 147 how-to vs 1 505 | window: all
- source: heatmap_markers, videos, channels | sql: sql/11_howto_flatter.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: How-to is a title regex, not a label; the within-channel gap is small in most channels and large in SmarthomeAssistent and Jan Pörtner.
- verdict: 

### The ending is the peak in almost no channel
- fact: In 8 of 18 channels with 10+ long-form heatmap videos, not a single video has its peak in the last 10 % (WeLoveTech 0 of 131, haus:automation 0 of 97, appgefahren 0 of 44). The highest share is Jan Pörtner with 1 of 12.
- de: Bei haus:automation und WeLoveTech ist in keinem einzigen von zusammen 228 Videos das Ende die meistgesehene Stelle.
- number: WeLoveTech 0/131, haus:automation 0/97, appgefahren 0/44; corpus 41/1 652 | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/06_peak_in_last10.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: Overlaps with "Nobody wants the last five percent"; use it as the per-channel follow-up, not on its own.
- verdict: 

### Most "first 30 seconds" peaks are just the first marker
- fact: 17,7 % of long-form videos peak in the first 30 s, but 76 % of those are marker 0, the opening seconds. Channels differ a lot: Spiel und Zeug 32 %, simon42 2,2 %, five channels 0 %. WeLoveTech's 45 % is the one case where the early peak is not the start.
- de: Bei Spiel und Zeug ist bei fast jedem dritten Video der Anfang die meistgesehene Stelle, bei simon42 nur bei 3 von 135.
- number: 292 of 1 652 (17,7 %), 222 of them marker 0; Spiel und Zeug 0,325 (n 428), simon42 0,022 (n 135) | n: 1 652 | window: all
- source: heatmap_markers, videos, channels | sql: sql/08_peak_first30s.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A high marker 0 may mean "people start here and leave" rather than "replay"; YouTube does not document how the curve is built.
- verdict: 

### The second hotspot is four and a half minutes away
- fact: The second-highest point of a long-form curve (at least 6 markers from the peak) lies a median 30 % of runtime, 274 s, away from the peak; in 22 % of videos it reaches 0,9 or more, so about one video in five has two near-equal hotspots. It comes before the main peak in 46 % of videos.
- de: Jedes fünfte Video hat zwei fast gleich beliebte Stellen, und die liegen im Mittel viereinhalb Minuten auseinander.
- number: gap median 30 markers / 274 s; second peak ≥ 0,9: 22,4 %; before main peak 46 % | n: 1 652 | window: all
- source: heatmap_markers, videos | sql: sql/09_second_peak.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: The gap depends on the "at least 6 markers apart" rule; per channel it ranges from 16 % (Daniel Klozbücher) to 39 % (Spiel und Zeug).
- verdict: 

### Livestream replays peak later than uploads
- fact: Ended livestreams peak at a median 55,5 % of runtime, uploads at 39,5 %. It holds within all three channels with 10+ of each: WeLoveTech 69,5 % vs 12,5 %, haus:automation 55,5 % vs 46,5 %, Daniel Klozbücher 67,5 % vs 59,5 %.
- de: Bei aufgezeichneten Livestreams liegt die meistgesehene Stelle erst nach mehr als der Hälfte, bei normalen Uploads schon nach rund 40 %.
- number: 0,555 (n 181) vs 0,395 (n 1 652) | n: 1 833 | window: all
- source: heatmap_markers, videos, channels | sql: sql/13_livestream_peak_later.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Only three channels have enough livestreams to compare within channel.
- verdict: 

### What is said at the 50 sharpest peaks: the product name
- fact: Of the 50 peaks with the lowest median score (sharpest spikes; videos with transcript, no Shorts), 25 fall on the moment the product is named or introduced, 15 on a demo or tutorial step, 2 on a sponsor read, 1 on a crash story, 7 other; 2 mention a price. 26 of the 50 are WeLoveTech, 22 of those are product reveals at a median of 11 s. Without WeLoveTech, demo and tutorial steps lead (11 of 24).
- de: Bei den schärfsten Spitzen wird meistens gerade gesagt, welches Gerät heute getestet wird, erst danach kommen Vorführungen und Anleitungsschritte.
- number: reveal 25 (50 %), demo 15 (30 %), other 7 (14 %), sponsor 2 (4 %), fail 1 (2 %); price mentioned 2 (4 %) | n: 50 | window: all
- source: heatmap_markers, transcript_segments, videos, channels | sql: sql/04_top50_peak_words.py (coding in sql/04_top50_codes.csv) | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 0 = 5
- caveat: Hand coding of ASR text by one coder; half the list is one channel, so this is mostly the WeLoveTech candidate again. Returned because the brief asked for it.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| spikiest replay curve (Gini of the 100 scores) | 0,938, median score 0,0008, peak in the last marker | 5r5hggPLRr0 (SmarthomeAssistent) | iRobot, Vorwerk & Dyson - Warum es NICHT DIE BESTEN SAUGROBOTER sind! | sql/12_superlatives.sql |
| flattest replay curve (lowest Gini) | 0,209 | 1eCj6ah5h9g (WeLoveTech) | Beatbot Sora 70 Test – 4-in-1 Poolroboter \| Oberflächenreinigung, Hinderniserkennung & 10k mAh Akku | sql/12_superlatives.sql |
| most markers above 0,5 (any video) | 66 of 100 | LlqJbJzI3eU (SmartHomeFox, Short) | Vorwerk Kobold vk7: Aufsatzwechsel | sql/12_superlatives.sql |
| most markers above 0,5, long-form upload | 64 of 100 | t1PDIvc2Pc4 (Aber Einfach) | Zeitschaltuhr einstellen... einfach erklärt, wie du es machst | sql/12_superlatives.sql |
| latest replay peak in absolute time | 9 388 s (2 h 36 min) into an 11 045 s video | vNkwpJFkBa4 (c't 3003) | Wir beantworten eure Fragen zu Homeservern (und bauen welche) | sql/12_superlatives.sql |
| longest video with a heatmap | 16 007 s (4 h 27 min), peak at 7 523 s | sdeKJbnWb9M (c't 3003) | Keno versucht (!) seinen Rechner zusammenzubauen | sql/12_superlatives.sql |
| channel with most heatmap videos | 475 of 2 037 | Spiel und Zeug | (channel) | sql/12_superlatives.sql |

## Notes

- Peak = first marker with score 1 per video (one video has two score-1 markers). A marker is 1 % of runtime (median about 10 s for long-form).
- The first two candidates are one mechanism seen from two sources (SponsorBlock range end, and the caption "Werbung Ende"). The SponsorBlock one is the headline; the c't 3003 one is the detail. It is about where viewers land after skipping, not about the ads.
- 01_sponsor_end_peak.sql counts videos (97); its third query counts peak/segment pairs (98) because one video has two reads ending in the peak marker. The aligned curve (01b) counts 270 sponsor segments, not videos.
- 04_top50 coding: product_reveal = product named or introduced; demo = something shown or set up; sponsor = inside or at the end of a sponsor read; fail = talk about a crash; other = agenda, specs, opinion, cold open. 03JgdHTRSEc is inside a SponsorBlock sponsor range; 42za1H8tPNQ is at the sponsor end ("für die Unterstützung dieses Videos").
- Peaks inside a sponsor read proper are rare: 2 of 244 videos with SponsorBlock data have the peak marker fully inside the read; 99 overlap it at all, almost all at the end boundary (last query in sql/01_sponsor_end_peak.sql: 96 contain the end, 106 after, 39 before, 1 covers a 1-second read).
- The kiosk already shows the per-video heatmap and a per-channel repeat curve with an ad overlay; the corpus-wide count (97 vs 2,7 expected) and the self-promo control are new.
- Figures: werbeende.png and durchschnittskurve.png, both variants, PNG metadata carries title, description and source. Drawn by sql/05b_figures.py.
- Run .sql files from the repo root with any DuckDB client opened read-only; the .py files open the DB read-only themselves.
