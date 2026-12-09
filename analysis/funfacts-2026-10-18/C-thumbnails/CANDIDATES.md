# Theme C: thumbnails. Candidates, snapshot 2026-10-18 22:08 UTC

All feature numbers come from `thumbnail_features` (one row per video, current thumbnail, 20 297 of 23 210 videos). "Long-form" means `not is_short`. Face and text counts come from automatic detectors, run at the stored width (360, 480 or 1280 px). Where width could matter, the 1280 px subset is given too.

### WeLoveTech redesigned its thumbnails overnight in February 2025
- fact: In the 12 months before February 2025, 86.5 % of WeLoveTech's long-form thumbnails showed a face, with 34 words of text on average; in the 12 months from February 2025 it is 6.0 % with 9.5 words (at 1280 px only, all-time: 82 % → 5 %).
- de: Bis Januar 2025 war auf 87 % der WeLoveTech-Thumbnails ein Gesicht zu sehen, seit Februar 2025 nur noch auf 6 %, und der Text ist von 34 auf 10 Wörter geschrumpft.
- number: face 0,865 → 0,060; words 34,3 → 9,5 | n: 133 / 217 long-form (12 months each side); all-time 509 / 399 | window: 2024-02-01 to 2026-01-31 (all-time split 2025-02-10)
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/02_face_switch.sql (scan: sql/02_face_switch_scan.py) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The faces detected before the switch were small (mean biggestFaceFrac 0,011), so some of the old "faces" may be small inset photos. The text drop does not depend on that.
- verdict: 

### Daniel Klozbücher put his face on the thumbnail from June 2025
- fact: Daniel Klozbücher / IT-ION GmbH showed a face on 15 % of its long-form thumbnails up to 6 June 2025 (n = 530) and on 92 % from 10 June 2025 (n = 59); at 1280 px only, 15 % → 87 %. The same scan finds SmartHome yourself 11 % → 89 % (March 2020), appgefahren 30 % → 98 % (January 2026) and Techpool 66 % → 37 % (September 2021).
- de: Daniel Klozbücher hat seit 2010 fast nie sein Gesicht aufs Thumbnail gesetzt, und seit Juni 2025 ist es auf neun von zehn Thumbnails zu sehen.
- number: 0,149 → 0,915 (1280 px: 0,150 → 0,865); 40 uploads before vs 40 after: 0,150 → 0,875 | n: 530 / 59 | window: 2010-06-03 to 2026-10-15, split 2025-06-10
- source: thumbnail_features, videos, channels | sql: sql/02_face_switch.sql, sql/02_face_switch_scan.py | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 1 = 9
- caveat: The split date is where a scan found the biggest jump in a 60-upload window, so the date is chosen to fit. The size of the jump is not in doubt.
- verdict: 

### When two channels share a thumbnail, it is a joint show
- fact: 141 pairs of long-form videos from different channels have near-identical thumbnails (phash Hamming distance ≤ 2, plain or letterbox hashes removed), and 137 of them are joint formats: Smart Home Squad (Smartzeug, Steuer dein Leben, Tristans Smartes Heim), TechTumult (verdrahtet, simon42), the 2018 Smart Home Podcast (haus:automation, verdrahtet) and the Home Assistant Community Showcase, which went up on the same day on 6 channels (2023-07-30) and on 8 channels with 3 thumbnails (2024-09-09).
- de: Wenn zwei Kanäle fast dasselbe Thumbnail haben, steckt in 137 von 141 Fällen ein gemeinsamer Podcast oder der Community-Showcase dahinter. Abgekupfert wird da nichts.
- number: 137 / 141 pairs (51 of them exact equality) | n: 11 928 long-form thumbnails with structured hashes | window: all
- source: thumbnail_features, videos, channels | sql: sql/05_cross_channel_twins.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Joint format" is a title regex (Podcast, TechTumult, Squad, Episode, Showcase, numbered talk). The 4 leftover pairs are listed by the sql and look like chance matches between unrelated videos.
- verdict: 

### Some channels A/B test nearly every thumbnail, others never
- fact: Of the long-form videos uploaded since 25 May 2026, CTech&Media ran a thumbnail A/B test on 19 of 20 and simon42 on 23 of 25, while Tipps, Tests & News tested 0 of 73, SmarthomeAssistent 0 of 60 and T-Flow Smart Home 0 of 38; WeLoveTech, the busiest uploader, tested 7 of 105.
- de: CTech&Media lässt bei 19 von 20 neuen Videos mehrere Thumbnails gegeneinander antreten, Tipps, Tests & News hat das bei 73 neuen Videos kein einziges Mal gemacht.
- number: 19/20, 23/25 vs 0/73, 0/60, 0/38; WeLoveTech 7/105 | n: 33 channels with ≥ 8 long-form uploads since 2026-05-25 | window: 2026-05-25 to 2026-10-18
- source: thumbnails (custom_slot), videos, channels | sql: sql/01_thumbnail_ab_testers.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: A test counts only if we saw a custom_slot. New videos are polled every 5 minutes, so few tests should be missed, but a test that ended before our first poll would be. The kiosk shows A/B variants per video; this per-channel rate is not a tile.
- verdict: 

### Most "duplicate" thumbnails are just the black bars of Shorts
- fact: 2 037 videos share their exact phash with another video, and 1 473 of them (72 %) are Shorts; on 1280 px, 61 % of Shorts hashes have nothing in the outer columns of the 8x8 grid (a bright vertical stripe between black bars) against 0.9 % for long-form, and the most common hash, 1818181818181818, belongs to 70 videos from 18 channels, 69 of them Shorts.
- de: Fast drei Viertel der angeblich doppelten Thumbnails sind Shorts. Die Bildsuche sieht dort nur einen hellen Streifen zwischen zwei schwarzen Balken, und deshalb sehen 70 Shorts von 18 Kanälen für sie gleich aus.
- number: 1 473 / 2 037 (0,723); stripe share 0,611 vs 0,009; 70 videos, 18 channels | n: 20 297 | window: all
- source: thumbnail_features, videos | sql: sql/04_shorts_hash_is_black_bars.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 1 visual 1 = 8
- caveat: This explains the audit's "10 % share an exact duplicate" (trap 15). The stripe mask is a heuristic; the Shorts share of the duplicate groups is a plain count.
- verdict: 

### Face or no face is a channel decision
- fact: T-Flow Smart Home shows a face on 97.9 % of its long-form thumbnails and c't 3003 on 97.5 %, Aber Einfach on 5.0 % and Meine smarte Welt on 5.5 %; corpus-wide it is 53 %, and 5.3 % of all thumbnails show two or more faces (most often at achNina, 22.5 %, and Techpool, 21.9 %).
- de: Bei T-Flow Smart Home ist auf 98 % der Thumbnails ein Gesicht, bei Aber Einfach auf 5 %, und im Schnitt aller Kanäle auf gut der Hälfte.
- number: 0,979 (185/189), 0,975 (306/314) vs 0,050 (8/161), 0,055 (4/73); corpus 0,533; two or more 0,053 | n: 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/07_face_always_never.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Detector false positives mean "5 %" may be close to "never". Pooled, the detector finds more faces at 360 px, but T-Flow, c't 3003 and Aber Einfach all sit mostly at high resolution.
- verdict: 

### Text on thumbnails peaked in 2018 and is shrinking within channels
- fact: Long-form thumbnails carried 8.1 words on average in 2018 and 4.7 in 2026; within channel (channel and width fixed effects) it is −0.25 words per year (se 0.03), 12 of 30 channels fall significantly and 6 rise, and Smartzeug went from 20.7 words (2022) to 4.1 (2026) at an unchanged width of about 360 px.
- de: Smartzeug hatte 2022 im Schnitt 21 Wörter auf dem Thumbnail, 2026 sind es noch 4.
- number: 8,05 (2018) → 4,71 (2026); FE slope −0,25 per year; Smartzeug 20,7 → 4,1 | n: 11 653 long-form since 2016 | window: 2016-01-01 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: sql/06_text_words_decline.sql, sql/06_text_words_decline_fe.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: textWords is an OCR count with an even-number quirk. Not uniform: Steuer dein Leben and appgefahren went the other way.
- verdict: 

### The palette: verdrahtet is two and a half times brighter than Tech_Sweety
- fact: The darkest channel by mean long-form thumbnail brightness is Tech_Sweety I Svetlana (0.25, average colour #493d36) and the brightest is verdrahtet (0.62, #a49e94), just ahead of Kleines Zuhause (0.61) and Daniel Klozbücher (0.60); the warmest is SmarterAtHome (warmRatio 0.52), the coolest Meine smarte Welt (0.12), and Smart-Live drifted from grey-blue (#889eac, 2019) to dark green (#536252, 2026) with brightness falling from 0.60 to 0.36.
- de: Der Kanal mit den dunkelsten Thumbnails ist Tech_Sweety, der mit den hellsten verdrahtet, und dazwischen liegt der Faktor zweieinhalb.
- number: 0,250 vs 0,621; Smart-Live 0,601 → 0,360 | n: 91 / 632; 42 channels with ≥ 30 long-form | window: all
- source: thumbnail_features, videos, channels | sql: sql/09_channel_palette.sql, sql/09_palette_figure.py | figure: figures/mit-hinweisen/thumbnail-farben.png, figures/ohne-hinweise/thumbnail-farben.png (data: figures/thumbnail-farben.csv)
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 2 = 8
- caveat: Pooled brightness effects are channel effects (audit). This describes the channels and says nothing about views. Averaged avgHex colours come out muddy by nature.
- verdict: 

Figure: Thumbnail-Farben je Kanal und Jahr. Durchschnittsfarbe (avgHex) der Long-Form-Thumbnails, Kanäle nach mittlerer Helligkeit sortiert (oben dunkel, unten hell), erste Spalte über alle Jahre, Zellen ab 10 Videos.

### SmartHütte uses one image for every video
- fact: All 22 SmartHütte videos with a thumbnail have the same current phash (3c3c3c24243c3c3c), and the only other hash in its history is a 480 px copy of that cover (3 rows); saturation 0.08, no faces.
- de: SmartHütte hat für alle 22 Folgen, die wir kennen, genau dasselbe Thumbnail, eine graue Podcast-Kachel.
- number: 22 videos, 1 phash | n: 22 of 38 SmartHütte videos have a thumbnail | window: 2026-02-24 to 2026-09-26
- source: thumbnail_features, thumbnails, videos, channels | sql: sql/03_smarthuette_one_image.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: 16 SmartHütte videos have no thumbnail row, so "all" means all we have. The second hash is 18 bits away and at a different width; I read it as a re-encode, which I could not check without the images.
- verdict: 

### One Star Citizen thumbnail, 79 videos
- fact: Tipps, Tests & News used the identical thumbnail (phash 00fb1b1f1868e000) for 79 Star Citizen livestreams with 79 different titles, from 14 December 2019 to 10 July 2021: the most reused real image in the corpus.
- de: Tipps, Tests & News hat anderthalb Jahre lang 79 Star-Citizen-Streams mit ein und demselben Thumbnail hochgeladen.
- number: 79 videos, 79 titles | n: 1 channel | window: 2019-12-14 to 2021-07-10
- source: thumbnail_features, videos | sql: sql/13_superlatives.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: All 79 are livestreams (was_livestream), so this is a stream placeholder, not a designed thumbnail.
- verdict: 

### The wordiest and the most wordless thumbnails
- fact: SmarterAtHome puts 19 words on an average long-form thumbnail and never leaves one blank (0 of 77), while SmarthomeAssistent averages 1.1 words and leaves 65 % of its 548 long-form thumbnails without any text.
- de: SmarterAtHome schreibt im Schnitt 19 Wörter aufs Thumbnail, SmarthomeAssistent kommt mit einem aus und lässt zwei von drei Thumbnails ganz ohne Text.
- number: 19,0 vs 1,1 words; no-text share 0,000 vs 0,648 | n: 77 / 548 | window: all
- source: thumbnail_features, videos, channels | sql: sql/08_text_most_least.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: WeLoveTech (20,3) tops the all-time average only because of its design before 2025 (first candidate); Aber Einfach (18,2) is the other steady high scorer.
- verdict: 

### Shorts thumbnails have almost no text
- fact: Text covers 2.3 % of a Shorts thumbnail against 16.1 % for long-form, and 55 % of Shorts thumbnails have no text against 28 %, while faces are almost equally common (52 % vs 54 %).
- de: Auf Shorts-Thumbnails steht fast nie Text, die Textfläche ist siebenmal kleiner als bei langen Videos, aber ein Gesicht ist genauso oft drauf.
- number: text coverage 0,023 vs 0,161; no text 0,553 vs 0,276; face 0,516 vs 0,544 | n: 7 902 Shorts / 12 395 long-form | window: all
- source: thumbnail_features, videos | sql: sql/10_shorts_vs_longform.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Most Shorts thumbnails are a video frame between black bars, so part of the smaller text area is geometry. The brightness gap (0,24 vs 0,46) is that artefact and is not reported.
- verdict: 

### One in eleven thumbnails is mostly one colour
- fact: On 1 870 of 20 297 thumbnails (9.2 %) a single colour covers more than half the image (7.1 % of long-form); Meine smarte Welt has the highest share (40 of 73 long-form, 55 %), and the record is a night "Timelapse 25. August 2016" by Tipps, Tests & News at 93.7 % near-black.
- de: Auf fast jedem zehnten Thumbnail nimmt eine einzige Farbe mehr als die Hälfte der Fläche ein, bei Meine smarte Welt sogar auf mehr als jedem zweiten.
- number: 1 870 (0,092); long-form 880 (0,071); Meine smarte Welt 0,548 | n: 20 297 | window: all
- source: thumbnail_features, videos, channels | sql: sql/11_mostly_one_colour.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: For Shorts (12,5 %) much of it is black bars. dominant[] is sorted largest first (checked, 0 misordered rows).
- verdict: 

### Real thumbnail swaps outside A/B tests are rare, and Smart Dome did seven in one week
- fact: 312 videos ran a thumbnail A/B test, but only 13 long-form videos got a clearly new thumbnail at the same size without one (Hamming ≥ 18), and 8 of those are Smart Dome, 7 of them older videos from April and May 2026 whose thumbnails changed between 9 and 13 June 2026.
- de: Außerhalb von A/B-Tests tauscht kaum jemand ein Thumbnail aus. Die Ausnahme ist Smart Dome, das im Juni 2026 bei sieben älteren Videos innerhalb von fünf Tagen neue Bilder hochgeladen hat.
- number: 13 videos, 8 Smart Dome (7 between 2026-06-09 and 06-13) | n: 15 same-size transitions without a test | window: 2026-05-25 to 2026-10-18
- source: thumbnails, video_variants, videos, channels | sql: sql/12_silent_redesigns.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Transitions that change size are left out on purpose (resolution re-serving), so 13 is a floor. The 7 June swaps fall in the onboarding ramp-up, so the new thumbnail may have been uploaded a few days before we saw it.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most reused thumbnail (one phash) | 79 videos | Tipps, Tests & News; phash 00fb1b1f1868e000; first video J-fg9QUTnx0 | Star Citizen - PTU 3.8 - Orbitalstation - Port Tressler - MicroTech | sql/13_superlatives.sql |
| channel with one thumbnail for everything | 22 of 22 | SmartHütte; phash 3c3c3c24243c3c3c | (all its videos) | sql/03_smarthuette_one_image.sql |
| most common hash overall (Shorts pillarbox) | 70 videos, 18 channels | phash 1818181818181818 | (69 Shorts) | sql/04_shorts_hash_is_black_bars.sql |
| biggest face fraction | 0,371 | bM6EuxHX_7M (Tipps, Tests & News) | Star Citizen - BUG - STARC-101172 - PU 3.9.3917223 | sql/13_superlatives.sql |
| most detected faces | 14 (probably key caps; biggest face 0,001) | PGz-Us3QSzM (Techpool) | Keychron K2 HE mit Hall Effect Switches - Unboxing, erster Eindruck & Tastenvergleich | sql/13_superlatives.sql |
| most text words | 286 (terminal screenshot) | 6SrTzvShKoU (pixeledi Tech Hub) | Visidata das Tool für schnelle Analysen und Datenbearbeitung im Terminal | sql/13_superlatives.sql |
| darkest thumbnail, largest single colour | brightness 0,005; 93,7 % #010101 | srvkVLW_ZEo (Tipps, Tests & News) | Timelapse 25. August 2016 | sql/13_superlatives.sql |
| brightest thumbnail | 0,975 | BC92Nr0jk5Y (verdrahtet) | Kurzer Stream zum Sonntag :) | sql/13_superlatives.sql |
| most saturated | 0,981 | UuI5QLVGUto (Steuer dein Leben) | Die perfekte Beamer Routine für entspannte Filmabende #steuerdeinleben #homeassistant #automationen | sql/13_superlatives.sql |
| warmest | warmRatio 0,998 | zWvEoJKTcI4 (Alex Kly) | Neon Sign muss gebaut werden fürs Studio. #holidayswithyoutube | sql/13_superlatives.sql |
| most distinct thumbnails on one video | 8 (5 of them A/B slots) | _HkbCXATNGY (simon42) | Die KI hat mein Garten-Dashboard gebaut - und es kann mehr als deins | sql/13_superlatives.sql |
| darkest / brightest channel (long-form, n ≥ 30) | 0,250 / 0,621 | Tech_Sweety I Svetlana / verdrahtet | | sql/09_channel_palette.sql |
| highest / lowest face share (long-form, n ≥ 30) | 97,9 % / 5,0 % | T-Flow Smart Home / Aber Einfach | | sql/07_face_always_never.sql |

## Notes

- Every .sql starts with the same temp view `f` over thumbnail_features (one row per video, current thumbnail). Run it statement by statement against the read-only DuckDB file. The .py files run from the repo root.
- Features were computed at the stored width (360, 480 or 1280 px), and pooled, the face detector finds more faces at 360 px. Cross-channel face claims compare channels at similar widths, and both face-switch candidates are also given for 1280 px only.
- Phash distances: exact equality first. The near-duplicate tier is pairwise (Hamming ≤ 2), not clustered, so chaining cannot inflate it. Hashes with fewer than 4 distinct row bytes (plain frames, letterbox) are dropped. No binomial null.
- "A/B test" means `thumbnails.custom_slot` is set or video_variants has ≥ 2 distinct thumbnail_id. A video_variants row alone means nothing: 7 779 of 8 229 such videos have one title and one thumbnail.
- Threshold for a redesign is 18: distances between successive hashes bunch at 1 to 12 (same image, different size) and thin out after about 17. Same-size transitions without a test have a median of 29.
- Refreshed, not new: faces increase over the years (audit 14), about 10 % exact duplicates (audit 21, explained by candidate 5), pixeledi churn is re-serving (audit 22).
- Shorts brightness and the face-vs-views test are in dead_ends.md.
