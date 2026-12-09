# Dead ends, theme O (within-channel what-works)

All per-channel results use the 507-video sample (14 channels with at least 20 long-form uploads, Streams-tab videos under 1 h kept), outcome = views or likes/view percentile at 72 h within channel and side of 24.08.2026. Scripts in `sql/`.

- Brief's sample as written (drop every `was_livestream`): only 395 videos; 2 channels reach 40 uploads, 5 reach 25. Unusable at the brief's thresholds, because half the long-form uploads sit in the Streams tab (see candidate 09). Used as a robustness check at min 12 instead (`within.py --strict --min 12`, 15 channels, 12 with 15+ videos).
- Threshold 40 (incl. premieres): 5 channels. Threshold 25: 9 channels. Both below 10, so the threshold went to 20 (14 channels). Min 15 (22 channels) checked as a second angle.
- Title length vs views: 9 channels +, 5 −, pooled within-channel rho −0.006 (p 0.89). Null (`02_title_thumbnail_nulls.py`).
- Number in title: 5 +, 8 −, pooled −0.077 (p 0.09). Null.
- Question mark in title: 5 +, 7 −, pooled −0.010 (p 0.82). Null.
- Exclamation mark: 8 +, 4 −, pooled +0.069 (p 0.09). Null.
- ALL-CAPS word (3+ letters): 5 +, 8 −, pooled −0.011. Null.
- Emoji in title: only 3 channels have at least 3 eligible titles with an emoji (WeLoveTech 63, T-Flow Smart Home 19, Tipps, Tests & News 4). All 3 negative for views, but 3 channels is no basis.
- Face on thumbnail (yes/no): only 5 of 14 channels have at least 3 videos on each side; 11 of 14 put a face (or no face) on 90 %+ of thumbnails. Untestable within channel (candidate 05).
- Biggest face fraction: 6 +, 8 −, pooled −0.057 (p 0.20). Null.
- Text words on thumbnail: 5 +, 9 −, pooled −0.077 (p 0.09). Null. In c't 3003 −0.57, but that is the c't 4004 format (text-heavy, long, few views).
- Brightness: 5 +, 9 −, pooled −0.014 (p 0.77). Null.
- Saturation: 6 +, 8 −, pooled −0.028. Null.
- Colorfulness: 6 +, 8 −, pooled +0.076 (p 0.09). Null. c't 3003 +0.71 is format again (c't 4004 thumbnails are greyer).
- Weekend (Sat/Sun only, binary): 9 +, 3 −; weaker than Fri–Sun because Friday carries most of the effect. Folded into candidate 01.
- Weekday as a 0–6 number: 11 +, 3 −, pooled +0.146 (p 0.002). Same signal as candidate 01, coarser.
- Sponsor (SponsorBlock category sponsor): video_ad_segments covers 272 of 507 sample videos; only 33 have a SponsorBlock sponsor segment, in 3 channels (Spiel und Zeug 15 of 17 covered, c't 3003 14, simon42 4). Only c't 3003 has 3+ on each side (rho +0.53), and there the unsponsored videos are mostly c't 4004 episodes (6 of 8). Format, not sponsor. Any-source sponsor flag: 5 channels, 3 +, 2 −. Null/untestable.
- Number of distinct descriptions (all, and first 72 h): 8 channels with variation, 4 +, 4 −, pooled +0.028. Null.
- Number of title versions, all-time count vs first-72-h count: identical picture, 8 −, 1 + of 9 channels; passes the brief's rule formally but fails the per-side split (pre 3 vs 3) and the pooled permutation (p 0.07–0.18). Reported as candidate 06 with that caveat.
- Gap since the previous long-form upload: 8 +, 6 −, pooled +0.009 (p 0.85). Null (candidate 10).
- Other uploads (incl. Shorts) in the 72 h after: 6 +, 7 −, pooled −0.014. Shorts only: 4 +, 6 −, pooled 0.000. Null.
- Likes per view, all 26 features: none passes the rule (`07_likes_per_view_scan.py`). Most consistent: text words on thumbnail (10 +, 4 −, pooled p 0.09) and Shorts in the next 72 h (7 +, 3 −, pooled p 0.015, 10 channels). Neither is strong enough to state.
- "Hits are liked less" (views72 vs likes/view rank within channel): 4 +, 10 −, pooled −0.098 (p 0.04). Dropped: a ratio correlated with its own denominator is biased negative by construction.
- Duration vs views: 10 +, 4 −, pooled +0.142 (p 0.0025), both sides lean positive, min-15 sample 17 vs 5. Fails the rule (4 against ≥ 14/6), and the FE OLS with weekday and hour controls loses it (log duration p 0.41). Scored 5, kept only in Notes and as the c't 3003 superlative.
- Upload hour vs likes/view: 10 +, 4 −, pooled +0.064 (p 0.15). Null.
- Per-side analysis in general: post side has only 6–9 channels with enough videos per feature; most features cannot be tested there alone.
