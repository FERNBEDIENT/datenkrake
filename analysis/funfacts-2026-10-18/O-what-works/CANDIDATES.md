# O: within-channel what-works

Sample for every candidate unless stated: long-form uploads (not `is_short`) published 25.05.–18.10.2026 with a stats row 60–72 h after publication (last row at or before +72 h, views > 0). Streams-tab videos (`was_livestream`) under 1 h are kept as premieres (see candidate 09 and Notes); longer ones are dropped. Channels need at least 20 such uploads: 14 channels, 507 videos (273 before 24.08., 234 after). Outcome = percentile of views at 72 h within channel and side of 24.08.2026, so both sides combine. Nothing is pooled across channels. "Pooled within" = Spearman of within-cell feature rank vs outcome rank, p from permuting the feature inside each channel × side cell (`sql/pooled.py`).

### Within a channel, title and thumbnail tell you nothing about views
- fact: None of 13 title and thumbnail features (title length, number, question mark, exclamation mark, CAPS word, emoji, face, face size, text words, brightness, saturation, colourfulness, description versions) goes the same way in a third of channels without going the other way in a sixth; title length is +/− in 9 vs 5 channels with a pooled within-channel correlation of −0,006.
- de: Innerhalb eines Kanals sagt die Titellänge nichts über die Aufrufe: In neun Kanälen laufen längere Titel etwas besser, in fünf etwas schlechter, und zusammen kommt praktisch null heraus.
- number: title length 9+/5−, pooled rho −0,006 (p 0,89); question mark 5+/7−, pooled −0,010 (p 0,82); brightness 5+/9−, pooled −0,014 (p 0,77); best of the 13 pooled |rho| 0,077 (number in title, text words) | n: 505–507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_descriptions | sql: analysis/funfacts-2026-10-18/O-what-works/sql/02_title_thumbnail_nulls.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 1 robustness 2 tellability 2 visual 2 = 9
- caveat: 14 channels of 20–89 videos each; a per-channel effect of rho ≈ 0,2 would be hard to see in one channel, so "nothing" means "no shared effect larger than about 0,1", not "zero everywhere". The thumbnail features describe the current thumbnail only.
- verdict: 

### Friday-to-Sunday uploads do better inside their own channel
- fact: In 12 of 14 channels, uploads published Friday to Sunday (Berlin time) rank higher in views at 72 h than the same channel's Monday-to-Thursday uploads (1 against, 1 tie); median gain +12 percentile points, median per-channel rho +0.19.
- de: Wer freitags bis sonntags hochlädt, landet im eigenen Kanal im Schnitt zwölf Prozentpunkte weiter oben als mit einem Upload von Montag bis Donnerstag, und das in 12 von 14 Kanälen.
- number: 12 for / 1 against / 1 zero of 14 channels; median mean percentile difference +0,12; FE OLS (channel × side, controls hour and log duration, SE clustered by channel) +0,095, p 0,008 | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/01_friday_to_sunday.py | figure: analysis/funfacts-2026-10-18/O-what-works/figures/mit-hinweisen/within-channel-features.png
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Carried by the pre-24.08. side (12 vs 1); after 24.08. only 9 channels can be tested and they split 5 vs 4. Also correlation: creators may hold their stronger videos for Friday (c't 3003 puts its regular videos on Friday and its c't 4004 episodes on Thursday). Without c't 3003 it is still 11 vs 1; strict sample without any Streams-tab video 10 vs 2.
- verdict: 

### c't 4004 episodes collect a third or less of the views of regular c't 3003 videos
- fact: Inside c't 3003, the roughly 100-minute c't 4004 episodes reach a median 17.354 views at 72 h before 24.08. against 102.002 for the regular ~17-minute videos (5,9x), and 47.478 against 161.649 after (3,4x).
- de: Bei c't 3003 holt eine Folge des anderthalbstündigen c't 4004 in den ersten drei Tagen nur ein Drittel bis ein Sechstel der Aufrufe eines normalen Videos aus demselben Kanal.
- number: pre 17.354 vs 102.002 (9 vs 9 videos); post 47.478 vs 161.649 (6 vs 9) | n: 33 videos | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/04_ct4004_vs_ct3003.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Format is detected by "c't 4004" in the title; "Weltuntergang feat. Detlef D. Slop" (103 min, Thursday) has no tag and counts as regular, which makes the gap smaller, not larger. This is also why c't 3003 is the channel where duration (rho −0,70), colourfulness (+0,71), thumbnail text (−0,57) and sponsor presence (+0,53) "matter most": all of them are this one format split.
- verdict: 

### Face or no face is a channel decision, not a video decision
- fact: In 11 of the 14 channels, at least 90 % of the eligible uploads have the same face status on the thumbnail (face, or no face); over the last twelve months it is 19 of 34 channels with at least 20 long-form thumbnails, so a face effect cannot be measured inside most channels.
- de: Ob ein Gesicht aufs Thumbnail kommt, entscheidet der Kanal und nicht das einzelne Video: In 11 von 14 Kanälen sehen neun von zehn Thumbnails in diesem Punkt gleich aus.
- number: 11 of 14 (sample); 19 of 34 (last 12 months, ≥ 20 thumbnails); all-face channels SmarthomeAssistent, simon42, Daniel Klozbücher / IT-ION GmbH (100 %); nearly faceless WeLoveTech (8 %) | n: 507 / 34 channels | window: 2026-05-25 to 2026-10-18; 2025-10-18 to 2026-10-18
- source: thumbnail_features, videos, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/05_face_is_channel_constant.py | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Depends on the face detector in thumbnail_features (faces > 0); a mascot or a hand could be counted or missed. It explains why the audit's pooled face/brightness effects turned into channel effects.
- verdict: 

### Earlier uploads do a little better within their channel
- fact: In 11 of 14 channels, a later upload hour (Berlin time) goes with fewer views at 72 h (median rho −0,13); uploads before noon sit at the 56th within-channel percentile on average, uploads from 16:00 at the 50th.
- de: Im eigenen Kanal laufen Videos, die vormittags online gehen, etwas besser als die vom späten Nachmittag, in 11 von 14 Kanälen.
- number: 11 for / 3 against; pooled within rho −0,125 (p 0,007); FE OLS −0,9 percentile points per hour (p 0,02, weekday controlled); mean percentile 0,561 (before 12, n 160) vs 0,504 (from 16, n 250) | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/03_upload_hour.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Misses the brief's rule by one channel (3 against, limit is below 2,33). Most channels upload in one or two fixed slots, so the spread inside a channel is small; both sides lean the same way (pre 7 vs 2, post 5 vs 1), min-15 sample 16 vs 4.
- verdict: 

### A title A/B test does not buy a head start inside the channel
- fact: 36 % of the sample ran a title A/B test (second title seen within 72 h, median 13 minutes after publication), and in 10 of 12 channels the tested uploads rank slightly lower in views at 72 h than the untested ones (median −13 percentile points), but the pooled within-channel test finds nothing (rho −0,057, p 0,18).
- de: Ein Titeltest verschafft einem Video im eigenen Kanal keinen Vorsprung: Getestete Videos liegen in 10 von 12 Kanälen sogar leicht hinter den ungetesteten.
- number: 10 against / 2 for of 12 channels; median per-channel difference −0,13; pooled p 0,18; number of title versions 8 − / 1 + of 9 | n: 507 videos (183 with a test) | window: 2026-05-25 to 2026-10-18
- source: video_titles, videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/06_ab_title_test.py | figure: none
- score: surprise 2 concreteness 1 robustness 1 tellability 2 visual 0 = 6
- caveat: Fails the per-side split (pre 3 vs 3). Compares tested vs untested videos, not one variant vs another; a creator may test the titles they are least sure of. Say "no head start", never "tests hurt".
- verdict: 

### Nothing we measured predicts likes per view within a channel
- fact: For likes per view at 72 h, none of 26 features passes the rule across the 14 channels; the most consistent, text words on the thumbnail, is + in 10 and − in 4 channels with a pooled correlation of +0,08 (p 0,09).
- de: Ob ein Video im Verhältnis viele Likes bekommt, lässt sich innerhalb eines Kanals weder am Titel, am Thumbnail, an der Länge noch an der Uhrzeit ablesen.
- number: 0 of 26 features pass; median likes per 100 views at 72 h 4,08 (before 24.08.) and 1,91 (after) | n: 491 videos with likes, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats, thumbnail_features, video_titles, video_descriptions, video_ad_segments | sql: analysis/funfacts-2026-10-18/O-what-works/sql/07_likes_per_view_scan.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Likes start in June and likes NULL rows are dropped (16 videos). The pre/post halving of likes per view is the known 24.08. counting change (refreshed), not a finding here.
- verdict: 

### A longer break before an upload does not help
- fact: Within a channel, the number of days since the previous long-form upload has no relation to views at 72 h (8 channels +, 6 −, pooled rho +0,009, p 0,85), and neither do other uploads, Shorts included, in the following 72 h (pooled −0,014).
- de: Eine längere Pause vor dem nächsten Video bringt im eigenen Kanal keine zusätzlichen Aufrufe, und ein Short kurz danach nimmt dem Video auch keine weg.
- number: gap 8+/6−, pooled +0,009 (p 0,85); uploads in next 72 h 6+/7−, pooled −0,014 (p 0,75); Shorts in next 72 h 4+/6−, pooled 0,000; median gap 2,8 days | n: 507 videos, 14 channels | window: 2026-05-25 to 2026-10-18
- source: videos, video_stats | sql: analysis/funfacts-2026-10-18/O-what-works/sql/10_upload_spacing_nulls.py | figure: none
- score: surprise 1 concreteness 1 robustness 2 tellability 2 visual 0 = 6
- caveat: Gap counts long-form uploads of any date, including Streams-tab ones; channels with a strict schedule have little spread.
- verdict: 

### Half the long-form uploads sit in the Streams tab
- fact: 495 of 974 long-form videos published since 25.05.2026 (51 %) carry `was_livestream`, 473 of them are under one hour with a median of 14 minutes, and 15 channels have every single long-form upload there (e.g. Marc testet..., Techpool, SmartHomeFox, appgefahren), so the flag mostly marks premieres, not livestreams.
- de: Gut die Hälfte aller langen Videos seit Ende Mai steht bei YouTube im Live-Bereich, obwohl es ganz normale Videos von rund einer Viertelstunde sind, meist Premieren.
- number: 495 / 974 (50,8 %); 473 under 1 h; 15 channels at 100 %, WeLoveTech 102 of 105 | n: 974 videos | window: 2026-05-25 to 2026-10-18
- source: videos, channels | sql: analysis/funfacts-2026-10-18/O-what-works/sql/09_streams_tab_premieres.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 0 = 6
- caveat: "Premiere" is inferred from length and timing; it could also be a collector quirk in the Streams-tab discovery (`apps/worker/src/jobs/discover-channel.ts` only ever promotes to livestream). Either way, filtering `not was_livestream` drops whole channels.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Most consistent feature across channels (views at 72 h) | Fri–Sun upload, 12 of 14 channels for, 1 against | 14 channels | – | sql/01_friday_to_sunday.py |
| Strongest single within-channel feature correlation | duration_s vs views percentile, rho −0,703 (n 33) | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/08_duration.py |
| Strongest Fri–Sun advantage | rho +0,627, +36 percentile points (n 33) | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/01_friday_to_sunday.py |
| Strongest positive duration effect | rho +0,517 (n 43) | UCOyx07uWVpEgQClNRz2x-gA | Alles Automatisch | sql/08_duration.py |
| Strongest A/B-test gap | rho −0,337, median −31 percentile points (n 30, 6 tested) | UCJJ0fiqPkZ3obx-JWU13YJQ | Marc testet... | sql/06_ab_title_test.py |
| Most uploads in the sample | 89 long-form uploads, all of them Streams-tab | UCvU3GpIlqhoO64SKM53LEYw | WeLoveTech | sql/base.py |

## Notes

- **The brief's sample does not work as written.** `was_livestream` is set for every video found in the Streams tab, and 15 channels have all their long-form there (candidate 09). Dropping them leaves 395 videos: 2 channels reach 40 uploads, 5 reach 25. I kept Streams-tab videos under 1 h. With them, 40 gives 5 channels and 25 gives 9, both under 10, so **the threshold is 20 uploads (14 channels, 507 videos)**. Checks: strict sample at min 12 (`within.py --strict --min 12`) and min 15 with premieres (22 channels). Other explorers who filter `not was_livestream` lose half the long-form corpus.
- Brief's rule (same sign in ≥ 1/3 of eligible channels, opposite sign in < 1/6). Views: Fri–Sun (12/1 of 14) passes. Number of title versions passes formally (8/1 of 9) but fails per side and pooled. Emoji (3 channels) and SponsorBlock sponsor (1 channel) pass only because almost no channel can be tested; ignore them. Upload hour (11/3) and duration (10/4) miss by one channel. Likes per view: nothing passes.
- Duration (scored 5, not a candidate): longer uploads rank higher in 10 of 14 channels, pooled rho +0,142 (p 0,0025), but c't 3003 (−0,70) and three channels near zero go against, and the effect disappears in the FE OLS with hour and weekday (log duration p 0,41).
- `within.py` is the full scan (per channel × feature table in `within_<sample>_<min>.csv`); `base.py` builds the per-video table (`base.csv`). Every candidate script imports them, run from the repo root with `.venv-analysis/Scripts/python.exe`. Pooled permutation p-values use seed 1 and 2000 draws (1000 in 07), so the third decimal can move.
- The per-side split runs out of data after 24.08. (6–9 testable channels per feature); that is where the Fri–Sun result weakens.
- Weekday/hour use `published_at` converted to Europe/Berlin. `uploaded_at` = `published_at` (trap 9), so for premieres this is the premiere time.
- Figure: dot plot, one dot per channel and feature, yellow line = median. Data in `figures/within-channel-features.csv`; script `sql/02_figure.py`.
