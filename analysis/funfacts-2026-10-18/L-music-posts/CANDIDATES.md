# Candidates, theme L: music credits, storyboards, community posts

Snapshot 2026-10-18 22:08 UTC. Small tables: `music_tracks` 288 rows (281 videos), `video_storyboard` 1 607 rows (1 394 real, 213 "none available"), `channel_posts` 537 rows from 38 of 47 channels.

### T-Flow Smart Home has a sound logo
- fact: The most credited track in the corpus is "Charm" by Anno Domini Beats, and all 38 credits belong to T-Flow Smart Home: 38 of its 45 covered long-form videos since 26 April 2026 carry it, none of its 96 covered Shorts do, which makes it one in seven of all 263 videos with a music credit.
- de: Der meistgenutzte Song im ganzen Datensatz heißt „Charm“ und läuft nur bei T-Flow Smart Home, dort aber in 38 von 45 langen Videos seit Ende April.
- number: 38 of 45 long-form videos; 38 of 263 credited videos (14 %) | n: 45 T-Flow long-form videos in the covered subset, 263 credited videos | window: published 2026-04-26 to 2026-10-18, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/05_tflow_charm_sound_logo.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Older T-Flow videos were never re-polled after the music credit was introduced, so we cannot say when "Charm" started; "since April" is the start of our coverage, not of the habit.
- verdict: 

### Poll votes beat likes every single time
- fact: All 116 polls with a like count got more votes than likes, at a median of 20 votes per like (66 044 votes vs 1 319 likes in total); within each of 22 channels the median poll gets more votes than that channel's other posts get likes (median 9,3x).
- de: Eine Umfrage im Community-Tab bekommt im Mittel 20-mal so viele Stimmen wie Likes, und das gilt ausnahmslos für alle 116 Umfragen, die wir haben.
- number: 116 of 116; median 20,5 votes per like; within channel 22 of 22, median 9,3x | n: 136 polls (116 with likes), 22 channels with ≥ 2 polls and ≥ 2 other posts | window: posts as captured 2026-06-24 to 2026-10-18 (post ages up to 6 years)
- source: channel_posts | sql: sql/01_poll_votes_beat_likes.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Votes and likes are YouTube's display strings parsed to numbers; 20 polls show no like count at all and are left out.
- verdict: 

### The biggest channels are silent in the Posts tab
- fact: Tipps, Tests & News, the largest channel (437 000 subscribers), has three community posts and the newest is "vor 5 Jahren"; c't 3003 (261 000) and appgefahren (2 032 videos) have no post at all.
- de: Der größte Kanal im Datensatz, Tipps, Tests & News mit 437.000 Abonnenten, hat seinen letzten Community-Post vor fünf Jahren geschrieben, und c't 3003 hat dort noch nie etwas gepostet.
- number: 3 posts, newest "vor 5 Jahren"; 0 posts for c't 3003 and appgefahren | n: 47 channels, 9 with zero rows | window: captured 2026-06-24 to 2026-10-18
- source: channel_posts, channel_stats, channels, videos | sql: sql/02_big_channels_silent_posts.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Zero rows can also mean the hourly posts fetch never succeeded for that channel; Tipps, Tests & News was fetched fine on 2026-10-18, so its "5 years" is solid, the zeros are slightly weaker.
- verdict: 

### One post for every 42 uploads
- fact: In the last three months the 47 channels published 2 059 uploads (596 long-form) but only 49 community posts, and 27 of the 47 channels posted nothing at all.
- de: In den letzten drei Monaten kamen auf 2.059 Uploads gerade einmal 49 Community-Posts, und 27 der 47 Kanäle haben gar nichts gepostet.
- number: 49 posts vs 2 059 uploads (42 per post) or 596 long-form (12 per post); 27 of 47 silent | n: 47 channels | window: 2026-07-19 to 2026-10-18 (91 days)
- source: channel_posts, videos | sql: sql/03_posts_vs_uploads_3_months.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: Post age comes from YouTube's rounded "vor 2 Monaten" text and only the first 12 posts per channel are fetched; no channel reaches 12 posts in the window (max 9, Smartzeug), so the cap does not bite.
- verdict: 

### The shoe-size poll
- fact: The third most-voted poll in the corpus is not about tech: Spiel und Zeug asked "Hallo, wie ist denn deine Schuhgröße? (Ich versuche mich an Smalltalk)" and got 5 339 votes, behind only its own two Switch 2 polls (14 344 and 6 916).
- de: Die drittbeliebteste Umfrage im ganzen Datensatz fragt nach der Schuhgröße, und 5.339 Leute haben bei Spiel und Zeug brav abgestimmt.
- number: 5 339 votes (rank 3 of 136); top poll 14 344 votes = 3,4 % of the channel's 417 000 subscribers | n: 136 polls | window: posts captured up to 2026-10-18, posted "vor 1 Jahr"
- source: channel_posts, channel_stats | sql: sql/01_poll_votes_beat_likes.sql, sql/12_superlatives.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Only 12 posts per channel are visible to the fetcher, so a bigger old poll on another channel could be outside what we captured.
- verdict: 

### Shorts credit music less often than long videos
- fact: Of the 9 001 videos we checked for music credits, 263 (2,9 %) have one, and Shorts (2,4 %) credit music less often than long-form videos (6,6 %, still 3,5 % without T-Flow's "Charm").
- de: Man würde denken, Shorts sind voller Musik, aber nur 2,4 % der Shorts nennen überhaupt einen Song, bei langen Videos sind es 6,6 %.
- number: 263 of 9 001 (2,9 %); Shorts 186 of 7 827 (2,4 %); long-form 77 of 1 174 (6,6 %), ex T-Flow 39 of 1 129 (3,5 %) | n: 9 001 covered videos | window: videos polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos | sql: sql/04_music_credit_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 1 = 7
- caveat: YouTube only shows "Music" when it recognises a track (Content ID or its audio library); original or unrecognised background music is invisible, so this is "credited", not "used".
- verdict: 

### YouTube's preview frames come on a fixed clock
- fact: The scrubber preview takes one frame per second for videos up to 2 minutes, every 2 s up to 5 minutes, every 5 s up to about 12 to 15 minutes and every 10 s above, the same on every channel; across 1 394 videos that is 197 607 preview frames.
- de: Wenn man über die Zeitleiste fährt, sieht man bei kurzen Videos jede Sekunde ein Vorschaubild, bei allem über 15 Minuten nur noch alle zehn Sekunden.
- number: 1 s / 2 s / 5 s / 10 s steps; 197 607 frames, 18 436 sheets | n: 1 394 long-form videos with a storyboard | window: captured 2026-06-22 to 2026-10-18
- source: video_storyboard, videos | sql: sql/09_storyboard_interval_steps.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Storyboards are fetched only for hot or >100 000-view long-form videos; the 1 s step rests on 6 videos (95 to 120 s), the boundary between 5 s and 10 s overlaps (701 to 900 s).
- verdict: 

### The channels that never credit a song
- fact: pixeledi Tech Hub has 2 334 videos in the covered subset (2 255 of them Shorts) and exactly one carries a music credit; Tipps, Tests & News has two in 1 015, and haus:automation none in 123.
- de: pixeledi Tech Hub hat über 2.300 Videos, die wir auf Musik geprüft haben, und genau eins davon nennt einen Song.
- number: 1 of 2 334 (pixeledi); 2 of 1 015 (Tipps, Tests & News); 0 of 123 (haus:automation) | n: 9 001 covered videos, 47 channels | window: polled 2026-06-25 to 2026-10-18
- source: music_tracks, videos, channels | sql: sql/06_channels_never_credit_music.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Absence of a credit means YouTube recognised no track, not that the video is silent.
- verdict: 

### "Friendships" is the niche's shared song
- fact: Of 161 credited tracks only four appear on more than one channel, and "Friendships" by Pascal Letoublon is the only one on more than two: six channels used it in 11 Shorts between 2021 and 2025.
- de: Es gibt genau einen Song, den sich die Smart-Home-Szene teilt: „Friendships“ von Pascal Letoublon läuft in Shorts von sechs verschiedenen Kanälen.
- number: 6 channels, 11 videos; 4 of 161 tracks on ≥ 2 channels | n: 161 distinct tracks, 263 videos | window: videos published 2021-11-25 to 2025-06-10, polled since 2026-06-25
- source: music_tracks, videos, channels | sql: sql/07_track_across_channels.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Track identity is matched on title plus artist text; a remix with a different title would count separately.
- verdict: 

### Chart hits in a smart-home corpus
- fact: Among the credits are Mariah Carey twice (Christmas Shorts by Spiel und Zeug and Alex Kly), Oimara's "Wackelkontakt" under a Home Assistant Short by Tech_Sweety I Svetlana, Mozart's Lacrimosa under c't 3003's ChatGPT image generator Short, and Daft Punk twice.
- de: Unter einem Home-Assistant-Short läuft ausgerechnet „Wackelkontakt“ von Oimara, und c't 3003 hat den ChatGPT-Bildgenerator mit Mozarts Requiem unterlegt.
- number: 12 credits from 8 mainstream artists | n: 270 music credits | window: videos 2022-04-07 to 2026-09-08
- source: music_tracks, videos, channels | sql: sql/08_chart_hits_in_smart_home.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Hand-picked list of well-known artists, so it is an anecdote, not a statistic.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most credited track | "Charm" by Anno Domini Beats, 38 videos, 1 channel | T-Flow Smart Home (e.g. Kq1IyUTVMNA) | | sql/05_tflow_charm_sound_logo.sql |
| most credited artist on several channels | Pascal Letoublon, 11 videos on 6 channels | | Friendships | sql/07_track_across_channels.sql |
| channel crediting music most (count) | T-Flow Smart Home, 43 of 141 covered videos (30,5 %) | T-Flow Smart Home | | sql/06_channels_never_credit_music.sql |
| video with most credited tracks | 5 tracks | QvfBKasKCwM (Spiel und Zeug) | Watchparty: Apples „Weiter voraus“ Event mit iPhones 14 & Co. | sql/12_superlatives.sql |
| oldest video with a music credit | 2021-07-16, "O Chanukah (Instrumental)", Jingle Punks | _Z7ZS8WGb1U (Meine smarte Welt) | Unboxing Google Nest Hub (2. Generation) [deutsch] | sql/12_superlatives.sql |
| most-tagged person in the music rows | Jan-Keno Janssen, 10 videos | c't 3003 (c't 4004 episodes) | | sql/12_superlatives.sql |
| most storyboard sheets / frames | 139 sheets, 1 250 frames, 12 485 s | DaI4fN_MWjE (SmartHütte) | Der kann nix - NixOS, Framework und ein Dashboard-OS für Home Assistant | sql/12_superlatives.sql |
| channel with most storyboard frames | 46 698 frames in 355 videos | Spiel und Zeug | | sql/12_superlatives.sql |
| total storyboard frames | 197 607 frames, 18 436 sheets, 1 394 videos | | | sql/09_storyboard_interval_steps.sql |
| most-voted poll | 14 344 votes, 82 likes | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (Spiel und Zeug) | Bist du interessiert an der Switch 2? | sql/01_poll_votes_beat_likes.sql |
| most-voted poll per subscriber | 3,44 % of 417 000 | Ugkxa0dqRBQ_dT_zyLp-coa4zbRW_L8f2Ach (Spiel und Zeug) | Bist du interessiert an der Switch 2? | sql/12_superlatives.sql |
| most liked post | 634 likes | UgkxyXpIkUoGTbkmUdBdbF2ajfgFLM5QqRKU (Spiel und Zeug) | New Year post, "vor 1 Jahr" | sql/12_superlatives.sql |
| longest post | 5 153 characters | UgkxKFZdMCHL6JQIiT4J1IlZxS4fStJ8GPiO (Marc testet...) | "vor 1 Jahr (bearbeitet)" | sql/12_superlatives.sql |
| channel with the longest posts | median 1 071 characters, 12 posts | Daniel Klozbücher / IT-ION GmbH | | sql/12_superlatives.sql |
| oldest captured posts | "vor 6 Jahren", 4 posts SmarthomeAssistent, 1 verdrahtet | e.g. UgzIbRHwcCcfX7JLhkV4AaABCQ (SmarthomeAssistent) | So langsam finde ich Gefallen an dem Community Tab hier. | sql/12_superlatives.sql |
| biggest channel without any post | 261 000 subscribers | c't 3003 | | sql/02_big_channels_silent_posts.sql |
| most poll-heavy channel | 12 of 12 posts are polls | Smart Home Nerd | | sql/11_poll_only_channels.sql |
| edited posts | 43 of 537 (8 %) show "(bearbeitet)" | | | sql/12_superlatives.sql |

## Notes

- `music_tracks` is not only music. YouTube's videoAttributeViewModel also carries people and objects: 17 rows have an empty artist (Jan-Keno Janssen ×10 on c't 3003, Linus Torvalds ×2, Philipp Amthor, Jörg Schieb, Gregor Biswanger, DJ Energy, "Kombinationszange") and one row is a game (Sage Solitaire, artist "2015", appgefahren). All music numbers use `artist <> ''` and drop the year-artist row: 270 rows, 263 videos, 161 tracks, 134 artists, 30 channels.
- Music coverage: the credit is read from /next on every stats poll and written only when present, so "no row" means "no credit" only for videos polled since 2026-06-25 21:04 (first capture). That subset is 9 001 of 23 210 videos, 7 827 of them Shorts. All 263 music videos fall inside it (checked).
- Posts: the fetcher gets only the first page (12 posts) per channel per hour. Row counts per channel (max 25) come from feed rotation, not from posting volume. `published_text` is relative to `captured_at`, rounded by YouTube ("vor 1 Jahr" means 1 to 2 years). Poll option shares are not stored because YouTube hides them before voting.
- Storyboards exist only for non-Short videos that were hot or above 100 000 views; 340 of 1 394 are livestreams. 213 rows are "none available" sentinels (110 normal videos, 103 livestreams).
- Image posts get more likes than text posts (median 12 vs 5, higher in 15 of 17 channels, median 1,7x). Scored 5, not listed above; sql/10.
- Kept out because scored below 6: Smart Home Nerd and Alex Kly post almost only polls (sql/11); YouTube tags Jan-Keno Janssen as a "person" in 10 c't 4004 episodes (sql/12).
