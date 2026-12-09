# v5: superlatives (N-records)

Snapshot `data/csv-2026-10-18/datenkrake.duckdb`, opened read-only, `SET TimeZone='UTC'`.
Every value below was recounted with my own query (`sql/`, run with `run.py` from the repo
root; the two `.py` files run directly) before I opened N's query. Cross-explorer clashes
(A-growth, H-durations, D-language, L-music-posts, J-comments) are settled in the note column.

| what | N value | your value | id | verdict | note |
|---|---|---|---|---|---|
| Longest video (not Short, not livestream) | 36 001 s | 36 001 s | GUcQGlYtX7Q | SURVIVES | A 10-hour white-noise loop (Stecker Checker). Runner-up non-livestream 11 822 s (WOGezrWV_d0). H agrees. v01 |
| Longest livestream | 21 491 s | 21 491 s, 1 823 flagged | _dD0Bj2k2gU | SURVIVES | H agrees. v01 |
| Shortest non-Short | 11 s | 11 s | _Qh0rw4C0Nk | SURVIVES | An ended stream stub (Smartzeug "Podcast Folge 21", a second stub is 29 s). H agrees. v01 |
| Shortest non-Short, not livestream | 61 s, 16 tie | 61 s, 16 tie | SS4OXBCy3GY | SURVIVES | Floor by construction (≤ 60 s is flagged is_short), so not a stage fact. Earliest of the 16 is Rd9G8HpWrVk (H's pick). v01 |
| Longest Short | 60 s, 8 tie | 60 s, 8 tie | fWSasylXYbE | BROKEN | Only 371 of 8 198 Shorts have duration_s, and 60 s is the cap the flag itself uses; tab-listed Shorts can run to 3 min and we can't see their length. v01 |
| Fastest talker, video | 250,1 wpm | 250,1 (meanWpm); 254,3 words per runtime minute for 9N27K5dpE18 | v4w7psGUG-Y | SURVIVES | D's 254,8 is words ÷ duration (9N27K5dpE18). Same channel, top 5 all Techpool either way. Stage meanWpm ("rund 250 Wörter pro Minute"), since it measures pace while talking. v11 |
| Slowest talker, video | 32,9 wpm | 32,9 | LGJYBIEP1k0 | SURVIVES | Star Citizen gameplay with little talking; bottom 3 all gameplay. A curiosity, not "the slowest speaker". v11 |
| Fastest talker, channel | Techpool 206,2 | Techpool 206,2 (avgWordsPerMinute); 212,5 median words/runtime, long-form | UCGhqHo8Qfv1WSqFvK2eLugA | SURVIVES | D: 212,8 median long-form, same channel. On median meanWpm Jan Pörtner ties Techpool (204,7), so say "Techpool, gut 200 Wörter pro Minute", no decimal. v11, v12 |
| Slowest talker, channel | Aber Einfach 107,7 | Meine smarte Welt 93,9 (median meanWpm) / 97,1 (words/runtime), long-form, ≥ 500 tokens | UCPpzG1lA071gQegxfKoKiqQ | WEAKENED: Meine smarte Welt, 98,4 wpm (D) | avgWordsPerMinute mixes in Shorts. On long-form, Meine smarte Welt is slowest on both pace definitions, Aber Einfach second (104–108). Stage D's value. v12 |
| Longest current title | 115 chars | 115 | tbmr-BivL3g | SURVIVES | v02 |
| Shortest current title | 3 chars | 3 ("SEQ") | sm_UA6qSk30 | SURVIVES | v02 |
| Most distinct titles, one video | 11 | 11 | nzUDV-gLJQo | SURVIVES | 24 422 rows. v02 |
| Most thumbnails, one video | 8 | 8 (8 distinct phash) | _HkbCXATNGY | SURVIVES | v02 |
| Most title+thumbnail bundles | 12 (7 titles, 5 thumbs) | 12 (7, 5) | uiyfxtosuCk | SURVIVES | v02 |
| Oldest channel | 2008-01-02 20:32 | same | UC-5KmnMSdcO0w1ignxi4Ofw | SURVIVES | First upload, not channel creation (created_at is NULL). v03 |
| Youngest channel | 2026-07-24 13:00 | same | UCXHn09U_ix_Lk4URSoAiDig | SURVIVES | It is FERNBEDIENT, our own channel; say so on stage or skip it. v03 |
| Oldest video | 2008-01-02 20:32:05 | same | gpm9kniUshI | SURVIVES | v03 |
| Longest weekly upload streak | 215 weeks | 215 (2022-06-27 to week of 2026-08-03) | UC6tOdC66bmw1PTYZ9Mxup0g | SURVIVES | Long-form only gives the same 215. The break (weeks of 08-10, 08-17) overlaps the blackout, but the video list is crawled, not polled: other channels' 08-07..08-15 uploads were found afterwards. v04 |
| Longest streak still running | 196 weeks | 196 | UCaI0fhScgG93rrjX0J5hr9w | SURVIVES | Only with Shorts; long-form only it ended 2026-03-30 (168). Keep "Shorts included" in the sentence. v04 |
| Longest silence between uploads | 4 698 days | 4 698,0 | UCe06G4hqXjUlYhB-rDmns4g | SURVIVES | vvME8t9jKos to fs_qyQEm5Xo. Only public videos count. v04 |
| Longest current silence | 1 176,6 days, last video ztCAdqanyTg | 1 176,6 days, last video dTTxPPjv9Sw | UCrtm7z0VFSjLSMMgjHTOcGA | WEAKENED: last video is dTTxPPjv9Sw ("3 unterschätzte HomeKit-Produkte für unter 100 EUR", 2023-07-30) | N's query takes max(id), the alphabetically last id, not the latest video. The days are right. v04 |
| Longest sponsor read (SponsorBlock) | 220,3 s | 220,3 s at 605 s | ANR74_6UY2Y | SURVIVES | 285 sponsor segments on 257 videos. v05 |
| Most ad segments, one video | 10 | 10 rows | j5ZpnZKAZJs | BROKEN | Rows are not ads: the transcript points at 190,7 s and 244,4 s are the start and end of the SponsorBlock read 189–246 s, and transcript points top out at 8 per video (5 videos tie at 8, looks like a cap). Clean alternative: most SponsorBlock sponsor segments = 3 (YBZ8nEqh4RU, Spiel und Zeug). v05 |
| Biggest rate between consecutive polls | 77 761 views/h | 77 761 (+9 362 in 7,2 min) | IyzcgOAgRbY | BROKEN (for stage) | Reproduces, but it is a 7-minute interval right after a 44-minute polling gap, and likes did not jump with it (+33 in those minutes): most likely YouTube's counter catching up. Use the one-hour row. v16, v17 |
| Biggest gain over one hour | +49 591 (60–75 min) | +46 915 in exactly 60 min (20:57 to 21:57, end interpolated) | IyzcgOAgRbY | WEAKENED: +46 915 views in 60 min | N's window is 71 min long. A's 46 190/h (55–75 min, scaled to 60) and my exact hour agree. Stage "rund 47.000 Aufrufe in einer Stunde". Pre-24-Aug best: O1q2prpYuDA (verdrahtet) +46 661 in 62 min on 2026-06-12 (A: 44 952/h), one sparse interval. v17, v18 |
| Biggest 24 h gain | +213 092 (24–26 h) | +207 946 in exactly 24 h (10-13 20:28 to 10-14 20:28) | KW1zuOAfiaQ | WEAKENED: +207 946 views in 24 h | N's window is 24,8 h. Scaled 23–25 h windows give 208 526. Say "rund 208.000". After 24 Aug; pre-split best is O1q2prpYuDA +146 847. v17, v18 |
| Most viewed video | 3 666 831 (Short) | 3 666 831 | kem6EjHg8Og | SURVIVES | Warm tier, polled on export day. v15 |
| Most viewed long-form | 908 609 | 908 609 | EC2WJcTMYiY | WEAKENED: 908 609 as of 21 June | Cold tier, last poll 2026-06-21. Runner-up ezQ8E6u-4s8 (Spiel und Zeug, published Nov 2025) stood at 892 896 that day and was still young, so the leader may have changed. Say "Stand Juni". v15 |
| Most viewed, published in window | 852 083 (Short) | 852 083 | g5WdodZbky4 | SURVIVES | Published 2026-08-06, warm tier, current. v15 |
| Most viewed long-form, published in window | 724 629 | 724 629 | kiu5DGCIEBw | SURVIVES | Cool tier, last poll 2026-09-24: lower bound. Published before 24 Aug. v15 |
| Most liked video | 45 990 (Short) | 45 990 | BwTSTivF8sQ | SURVIVES | Long-form leader: LKBHjAg-hus 26 010 (cold, June). v15 |
| Highest likes per view, ≥ 10 000 views | 20,13 % | 20,13 % (2 028 / 10 073) | 0TdeEhG05q0 | SURVIVES | 582 polls, views 10 041–10 073, so not a glitch. Agree with dropping y1dYJzBBvyA (frozen likes). WeLoveTech holds 4 of the top 6, a channel trait. v15 |
| Highest likes per view, long-form | 17,90 % | 17,90 % | a2TFdIoT7qE | SURVIVES | A giveaway video, polled 2026-06-20. v15 |
| Most credited songs, one video | 5 | 5 | QvfBKasKCwM | SURVIVES | L agrees. v07 |
| Most credited artist | Anno Domini Beats, 38 | 38 tracks, 38 videos, one channel | (T-Flow Smart Home) | SURVIVES | L's "Charm, 38 videos" is the same record. v07 |
| Most comments collected, one video | 1 312 | 1 363 in the full comment store | k0dGYzO9Ib0 | WEAKENED: 1 363, c't 3003 "Windows ist ein kompletter Verkehrsunfall" | comment_counts.total_fetched is the size of the last fetch only (859 for k0dGYzO9Ib0). The export-day analysis_comments_channel counts every stored comment: k0dGYzO9Ib0 1 363, JnNBnRzxrYY 1 359, rg2kWAtSZ7Y 1 321. J's definition is right; the lead is 4, so say "rund 1.360". v08, v20 |
| Most collected comments per 1 000 views | 33,0 (hot/warm) | 33,0 hot/warm; 160,9 any tier | 06kK3Cs0dnI | WEAKENED: 160,9 per 1 000 (giVT1Cn5968, haus:automation, 2018 giveaway, 242 on 1 504) | The tier filter only matters when views still move. giVT1Cn5968 is eight years old, its June views are as good as current. If the line is "since 24 August, current views", J's and N's 33,0 stands. v08 |
| Most subscribers | 437 000 | 437 000 | UC-5KmnMSdcO0w1ignxi4Ofw | SURVIVES | v10 |
| Biggest channel changed hands | TTN ahead from 2026-10-01 | same (417 000 vs 415 000; tied 09-30) | UC-5KmnMSdcO0w1ignxi4Ofw | SURVIVES | Daily max; Spiel und Zeug never back in front. v10 |
| Fewest subscribers | 18 | 18 | UCkiS_mf8Y6YkkVThPIn8uDQ | SURVIVES | Flat 18 over the last 9 days. v10 |
| Biggest subscriber gain, absolute | +141 000 | +141 000 from the first reading of 06-20 (+139 000 with the daily max) | UC-5KmnMSdcO0w1ignxi4Ofw | SURVIVES | A's +143 000 starts from an earlier reading (294 000). All display-rounded; stage "rund 140.000". v10 |
| Biggest subscriber gain, relative | +3 333 % (3 to 103) | same | UCXHn09U_ix_Lk4URSoAiDig | WEAKENED: drop it | FERNBEDIENT is our own channel and started from 3. Use the ≥ 500 row. v10 |
| Biggest relative gain, ≥ 500 at start | +212,7 % (921 to 2 880) | +212,7 % first reading; +196,6 % daily max (971) | UC66phreQvczj6k74rwLCqLQ | SURVIVES | Carsten's world grew by 50 on 06-20 alone. Stage "hat sich verdreifacht". v10 |
| Most videos per channel | 2 777 | 2 777 (2 256 Shorts) | UCJyUUL1IvGZCMTKK_nAIINA | SURVIVES | v06 |
| Fewest videos per channel | 9 | 9 | UCUCb8xPz36YBQrwlixHrZfw | SURVIVES | v06 |
| Most uploads by one channel, one day | 63 Shorts | 63 Shorts on 2026-09-07 | UCmFmdM1ZMo0xJW-A4vMrcfw | SURVIVES | First seen spread over 04:37–17:10, so live uploads, not an archive dump. v06 |
| Longest description | 5 000, 7 tie | 5 000, 7 tie | K334Q0EBLt4 | SURVIVES | YouTube's cap; trivia. v07 |
| Most distinct descriptions | 7 | 7 | wUQBquBVnCY | SURVIVES | v07 |
| Most links in one description | 79 | 79 (78 distinct) | elPoCEJrubI | SURVIVES | v07 |
| Most transcript words | 51 996 | 51 996 | mP6Gorp-uaU | SURVIVES | 4,6 h livestream. v11 |
| Most fillers per 1 000 words | 145,4 | 145,4 (949 / 6 529) | kBmjrF60ZPg | SURVIVES | Auto captions. v11 |
| Longest word, hyphen chain | 68 chars | 68 | MKvDdsa6oyY | SURVIVES | Manual captions. D agrees. v19 |
| Longest word without hyphen | 43 chars | 43, at 0:03 | aOVxZRGzab8 | SURVIVES | Rescanned all 3,69 Mio. segments with Unicode \pL so umlauts stay inside words: runner-up 40 chars. D agrees. v19 |
| Longest pause | 906,1 s at 2 279 s | 906,1 s | lorZ5mZzTCk | SURVIVES | A livestream. D agrees; D's non-livestream 268 s is the better line if "pause" means a normal video. v11 |
| Peak furthest into a video (share) | last marker, 57,4 of 58,0 min | same; 17 of 2 037 at the last marker | 5r5hggPLRr0 | SURVIVES | Tie of 17 broken by length, and last-marker peaks are usually the end screen. Weak stage fact. v13 |
| Peak furthest into a video (minutes) | 156,5 of 184,1 | 156,5 | vNkwpJFkBa4 | SURVIVES | v13 |
| Highest median heatmap score | 0,788 | 0,788 | SaL87kEqZ4Y | SURVIVES | A 49-second video. v13 |
| Highest median heatmap, ≥ 10 min | 0,574 | 0,574 | GMOyTYCfovU | SURVIVES | v13 |
| Biggest thumbnail file | 535 060 bytes | 535 060 | TzSa1LfclGw | SURVIVES | v13 |
| Most faces on a thumbnail | 14 | 14 | PGz-Us3QSzM | BROKEN | The biggest "face" is 0,1 % of the image on a keyboard thumbnail: detector hits on keycaps. A plausible real record is Sd3-08GvUZ8 (smartrev, "9 YT Kollegen gefragt", 9 faces, largest 1,4 %), but someone has to look at the image first. v22 |
| Most text words on a thumbnail | 286 | 286 | 6SrTzvShKoU | SURVIVES | OCR on a terminal screenshot; top 6 all pixeledi. v13 |
| Most community posts captured | 25, tie | 25, tie | UC6tOdC66bmw1PTYZ9Mxup0g / UC9rJWdu8-jyyxo73DPevpKg | WEAKENED: not a record | 25 is where capture stops (next: 24, 23). It measures the scraper. v07 |
| Most-voted poll | 14 344 | 14 344 | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach | SURVIVES | Parsed poll.totalVotesText; the largest "Antworten" poll has 2 004. L agrees. v09 |
| Most observed video | 3 390 rows | 3 390 | VDdIIwX_ayg | SURVIVES | Hot tier, current. v08 |
| Most polled channel-day | 393 rows | 393 on 2026-06-01 | UCoOZ8x60iJYz8aqpKZJ5Mkw | SURVIVES | Ramp-up collector trivia. v08 |
| Longest time until noticed | 59,0 days | 59,0 | CWdQZ1HNbcQ | BROKEN | 447 polls, every one at 0 views and 0 likes. It was never publicly watchable while we saw it, so published_at is not when it went out. Same for all top 6 (pixeledi, 0 views forever). v14 |
| Longest time until noticed, outside blackout | 46,4 days | 46,4 | 9q32mSBmYYM | BROKEN | Same: 0 views in every poll. Among videos with real views published after onboarding (from 06-28), the longest lags are the blackout itself (IRMdN2ZtqLE, 8,6 days). v14 |
| Shortest time until noticed | 12,6 s | 12,9 s (16:25:51 to 16:26:03,885) | z-1XkmIvQmY | WEAKENED: 12,9 s | N rounded lag_min to 0,21 before converting to seconds. v14 |
| Longest-lived non-canonical title | 14,9 days, 66 sightings | 14,92 days, 66 | MG0QDxCwWZo | SURVIVES | The two titles differ only in "Smarthome" vs "Smart Home" and spacing around ":" and "!!!". Shown 66 times against 13 602 for the canonical one. v02 |
