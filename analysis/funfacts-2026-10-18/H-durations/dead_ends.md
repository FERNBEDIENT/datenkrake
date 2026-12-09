# Dead ends, theme H (durations)

- Storyboard frames per minute as a cut-density proxy: unusable. `interval_ms` is a step function of duration (1 s up to 2:00, 2 s up to 5:00, 5 s up to about 15:00, 10 s above) and `total_frames × interval_ms` matches `duration_s` within 2 % for 1.358 of 1.396 storyboards. Frames per minute say nothing about editing. 211 rows are level 0 with interval 0. sql/13_storyboard_interval.sql
- Duration vs likes per view within channel (June snapshot, before 24 August): no direction. 18 of 35 channels positive, 8 significantly positive, 7 significantly negative, median rho 0,01. sql/06_duration_vs_like_rate.py
- Full-minute durations (mm:00) more often than chance: no. 209 of 12.554 long videos between 2:00 and 60:00 vs 209,2 expected. Exactly 8:00 is even below its neighbours (9 vs 15,6). Kept as a low-ranked candidate because the null is tellable. sql/10_round_minutes.sql
- Bump just above 10:00 before 2020 (old mid-roll threshold): none. 2008–2019: 88 videos at 9:30–9:59, 69 at 10:00–10:29. Only the 8:00 threshold shows up, and only from 2022. sql/02_midroll_bump_8min.sql
- 8:00 bump in 2020–2021, right after YouTube lowered the threshold: not there yet (61 below vs 52 above). It appears in 2022. sql/02_midroll_bump_8min.sql
- Shortest non-Short long-form video: not a real fact. 61 s is the floor by construction because the collector flags anything ≤ 60 s as `is_short` (discover-channel.ts). 16 videos tie at 61 s. Listed as superlative with that caveat only.
- Livestream durations as a "how long do they stream" fact: `was_livestream` includes premieres. Median livestream length is 12–15 min for most channels, which is premiere-sized. Only channel-level extremes (SmartHütte, median 141,5 min) are safe.
- Livestream count 2026 (807 vs 309 in 2025): likely discovery artefact (the Streams tab was added later, see memory) plus new channels. Not used.
- Three channels are 100 % `was_livestream` (SmartHütte 38, PowerHausAI 28, Niels Maseberg 9). PowerHausAI's median is 14 min, so its flag is probably premieres or a discovery quirk. Only SmartHütte used.
- Duration vs views after 24 August: not testable. Long-form videos are almost all in the cold tier (12.397 of 13.189) and were last polled around 2026-06-21, so no clean post-August snapshot exists for them. The candidate uses the 15–22 June snapshot only.
- SmartHomeFox as "got longest" (11,7x, first 50 vs last 50): first 50 are 1–3 minute clips from 2022–2024, n = 229 only. SmarthomeAssistent (11,0x, n = 1.286, ten years) is the sturdier headline.
