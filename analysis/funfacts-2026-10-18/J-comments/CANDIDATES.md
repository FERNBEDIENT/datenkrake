# J: Comments, candidates

All numbers are "of the comments we collected" (analysis_comments_channel, generated 2026-10-18 22:00 to 22:08 UTC, over every comment stored up to then). totalComments counts top-level comments and fetched replies, including the creator's own replies. Rates are compared between channels only where the measure is a share inside each channel's own collection. Channel lists use the 39 channels with at least 1 000 collected comments.

### WeLoveTech answers more often than its viewers comment
- fact: On WeLoveTech the channel wrote 21,361 replies against 12,348 top-level viewer comments (173 per 100). Nine channels answer at least as often as they are commented on, while c't 3003 answers 4 times per 100.
- de: Unter den Videos von WeLoveTech stehen 21.361 Antworten des Kanals, aber nur 12.348 Kommentare von Zuschauern. Der Kanal schreibt also fast doppelt so viel wie sein Publikum, bei c't 3003 sind es 4 Antworten auf 100 Kommentare.
- number: 173 vs 4,2 per 100 top-level comments | n: 39 channels, 824,675 comments | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (creatorReplies, fetchedReplies, totalComments), channels | sql: sql/01_creator_out_replies_audience.sql | figure: figures/mit-hinweisen/creator-antworten.png, figures/ohne-hinweise/creator-antworten.png (data figures/creator-antworten.csv)
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: Only fetched replies are counted, and the creator is identified by authorIsCreator. If reply fetching was incomplete, the true ratio would be higher, not lower.
- verdict: 

### One in five collected comments is written by the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) are replies by the channel owner under their own videos.
- de: Mehr als jeder fünfte Kommentar, den wir gesammelt haben, stammt gar nicht von Zuschauern, sondern vom Creator selbst, der unter seinen eigenen Videos antwortet.
- number: 22,2 % (182.916 / 824.675) | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel | sql: sql/15_superlatives.sql (pooled query) | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: Pooled across channels, so it is weighted toward channels whose comments we collected most completely.
- verdict: 

### simon42's comment section is signed "Beste Grüße und bis ..."
- fact: The most frequent phrase under simon42's videos is "beste grüße" (8,424 times on 322 of 394 videos), next to "für dein feedback" (7,630). These are the sign-offs in the channel's 30,376 replies. Under smart home & more, the most frequent capitalised word in the comments is the first name the creator signs with ("vg tobias" 4,000 times, 4,815 creator replies), and under smarterkram it is "Olli".
- de: Die häufigste Wortgruppe unter den Videos von simon42 ist „Beste Grüße“, über 8.400 Mal. Das schreibt aber nicht das Publikum, sondern Simon selbst, der seine 30.000 Antworten so unterschreibt.
- number: 8.424 / 7.630 / 4.000 | n: 3 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topBrandPhrases, topEntities, creatorReplies) | sql: sql/02_signoff_fingerprint.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: That these phrases are the creator's is inferred: each count is below the creator's reply count and appears on almost every video. The raw texts are not in the snapshot.
- verdict: 

### The "Danke" culture follows the creator who answers
- fact: smart home & more has the most gratitude phrases (49.3 per 100 comments), achNina the fewest (2.5). Across 39 channels the Danke rate rises with the creator's share of replies (Spearman 0.63), and the top four all have creators writing 40 to 45 % of the comments (simon42 39.8 %).
- de: Am meisten bedankt wird sich unter smart home & more, mit 49 Danke auf 100 Kommentare, bei achNina sind es nur 2,5. Und wo viel gedankt wird, antwortet fast immer auch der Creator selbst sehr viel.
- number: 49,3 vs 2,5 per 100; rho 0,63 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsRatePer100.gratitude, creatorReplies) | sql: sql/03_danke_culture.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The gratitude regex also counts the creator's own "Danke für dein Feedback", so part of the effect is mechanical. We cannot split the two without the raw texts.
- verdict: 

### 97 % of all blue hearts are under simon42
- fact: 👍 is the top emoji on 20 of 47 channels and 😂 on 11. On simon42 the top emoji is 💙 (11,481, then 👋 8,311), which is 97 % of every 💙 in the per-channel top lists. Smartzeug (68 emojis per 100 comments, top 🙂) and simon42 (68) use about 11 times as many emojis as Daniel Klozbücher / IT-ION GmbH (5.9).
- de: Der Daumen hoch ist auf 20 von 47 Kanälen das häufigste Emoji. Unter simon42 ist es aber ein blaues Herz, und 97 % aller blauen Herzen in unseren Kommentaren stehen genau dort.
- number: 20/47; 11.481 of 11.825 💙; 68,1 vs 5,9 emojis per 100 comments | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (topEmojis, totalComments) | sql: sql/05_emoji.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: The emoji counts include the creator's replies, and 💙 👋 look like simon42's own sign-off. Corpus totals come only from each channel's top-15 list, so they are lower bounds.
- verdict: 

### Half of Smartzeug's comments get a heart, appgefahren's almost none
- fact: 48.6 % of the comments collected under Smartzeug carry a creator heart (Flotomation | Flo 49.5 %), against 0.4 % on appgefahren, 0.7 % on SmartHomeFox and 0.9 % on Alles Automatisch.
- de: Bei Smartzeug bekommt fast jeder zweite Kommentar ein Herz vom Creator, bei appgefahren nur jeder 250ste.
- number: 48,6 % vs 0,4 % | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (heartedCount, totalComments) | sql: sql/04_hearted_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: The denominator includes replies, and on high-reply channels hearts can also sit on replies.
- verdict: 

### At IT-ION, a third of the comments are questions
- fact: Daniel Klozbücher / IT-ION GmbH has the highest question share (33.8 % of comments contain "?") and 7.5 how-to phrases per 100 comments, 3.2 times the median channel (2.36). The channel itself answers only 9.5 times per 100 top-level comments.
- de: Unter den Videos von Daniel Klozbücher ist jeder dritte Kommentar eine Frage, und Anleitungsfragen wie „Wie kann ich …“ kommen dreimal so oft vor wie beim typischen Kanal.
- number: 33,8 %; 7,5 vs 2,36 per 100 | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (questionRate, intentsRatePer100.howToQuestion) | sql: sql/07_questions_howto.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Question share is "contains a question mark". Channels where the creator replies a lot have their share diluted by the creator's replies.
- verdict: 

### WeLoveTech's commenters come back, appgefahren's drop by once
- fact: Leaving the creator's replies out, appgefahren has 74 distinct commenters per 100 viewer comments (1.35 comments per person), while WeLoveTech has 32 (3.1 comments per person).
- de: Bei appgefahren schreiben die meisten Leute genau einen Kommentar und sind wieder weg, bei WeLoveTech schreibt jeder Kommentierende im Schnitt drei.
- number: 74,1 vs 31,9 commenters per 100 comments | n: 39 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (uniqueCommenters, totalComments, creatorReplies) | sql: sql/08_commenters_per_comment.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Back-and-forth threads with an active creator raise repeat comments. appgefahren has 2,032 videos, so its catalogue is spread thin.
- verdict: 

### 28 people commented under at least 49 c't 3003 videos
- fact: c't 3003 has 28 superfans (identifiable commenters, not the creator, who commented on at least 49 of its 485 videos with comments). simon42 also has 28, at a threshold of 40 of 394 videos.
- de: Bei c't 3003 gibt es 28 Leute, die unter mindestens 49 verschiedenen Videos kommentiert haben, also unter jedem zehnten.
- number: 28 (≥ 49 videos) | n: 43,443 commenters | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (superfanCount, superfanMinVideos, videosWithComments) | sql: sql/09_superfans.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: The threshold is 10 % of the videos we have comments for, so it differs between channels. Do not compare the raw counts with small channels (Niels Maseberg's 32 come from a threshold of 2).
- verdict: 

### The best tenth of comments gets two thirds of the likes
- fact: On the median video with at least 50 analysed comments, the 10 % most-liked comments hold 68 % of all comment likes. The figure is 87 % on Spiel und Zeug and 26 % on Steuer dein Leben.
- de: Unter einem typischen Video bekommen die besten zehn Prozent der Kommentare zwei Drittel aller Kommentar-Likes, bei Spiel und Zeug sogar 87 %.
- number: 68,1 % (P10 31,8, P90 91,7); 87,0 vs 26,3 | n: 469 videos, 29 channels | window: per-video analyses, 447 of 469 generated May to June 2026
- source: analysis_comments_video (paretoTopDecilePctOfLikes, commentCount) | sql: sql/10_like_concentration.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 1 = 7
- caveat: The per-video table is an older subset (2,007 videos, mostly analysed in May). Likes per comment are a snapshot at that time.
- verdict: 

### A third of "comments disabled" just hadn't gone live yet
- fact: 425 videos are flagged comments_disabled, but for 140 of them our last fetch happened before the video went public (premieres and scheduled streams) and was never repeated. With those removed, livestreams have comments off 3.4 % of the time, normal videos 1.2 % and Shorts 0.7 %.
- de: Von 425 Videos mit abgeschalteten Kommentaren waren 140 in Wahrheit nur noch nicht online, als wir nachgesehen haben.
- number: 140 / 425; 3,4 % / 1,2 % / 0,7 % | n: 23,210 videos | window: all
- source: comment_counts (comments_disabled, last_fetched_at), videos | sql: sql/11_comments_disabled.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: This is a fact about our collector more than about creators. Spiel und Zeug's 48 remaining videos are mostly old livestreams and 0-view (probably members-only) videos.
- verdict: 

### Tipps, Tests & News: 25 comments on 239,000 views
- fact: Across 18 long-form uploads from 24 August to 3 October 2026, Tipps, Tests & News collected 25 comments on 238,672 views (0.1 per 1,000). Marc testet... gets 4.6 per 1,000 and Techpool 3.5 in the same window.
- de: Die 18 neuen Testvideos von Tipps, Tests & News seit Ende August haben zusammen fast 240.000 Aufrufe und gerade einmal 25 Kommentare.
- number: 0,08 median, 25 / 238.672 | n: 225 videos on 35 channels (18 for this channel) | window: published 2026-08-24 to 2026-10-03, views as of 2026-10-17/18
- source: comment_counts, videos, video_stats_latest | sql: sql/12_comments_per_1000_views.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: This compares channels, which trap 12 warns about. It rests on the October fetch sprint being complete for these videos, and most channels have fewer than 5 videos in the window.
- verdict: 

### haus:automation's commenters write essays
- fact: Comments under haus:automation average 47.2 words, against 21.7 under Steuer dein Leben and 23.5 under CTech&Media.
- de: Wer bei haus:automation kommentiert, schreibt im Schnitt 47 Wörter, also mehr als doppelt so viel wie bei Steuer dein Leben.
- number: 47,2 vs 21,7 words | n: 16 channels with ≥ 1,000 analysed comments (2,333 comments on 44 videos for haus:automation) | window: per-video analyses, mostly May to June 2026
- source: analysis_comments_video (avgLength, commentCount) | sql: sql/13_comment_length.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Older per-video subset, and creator replies are included in the average.
- verdict: 

### Only one comment in 350 corrects the creator
- fact: Across 824,675 collected comments the correction phrases ("stimmt nicht", "kleine Korrektur", "kleiner Hinweis" …) match 2,361 times (0.29 per 100), 57 times rarer than "Danke" (16.4 per 100). No channel goes above 0.43.
- de: Nur etwa jeder 350. Kommentar korrigiert den Creator, „Danke“ kommt 57-mal häufiger vor.
- number: 0,29 per 100; 1 in 349; 57x | n: 47 channels | window: all stored comments up to 2026-10-18
- source: analysis_comments_channel (intentsTotal) | sql: sql/14_corrections_rare.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Regex-based, so it misses corrections without these phrases. The Danke count includes the creators' own thanks.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| most comments collected, channel | 154.986 | Spiel und Zeug | Spiel und Zeug | sql/15_superlatives.sql |
| most creator replies, channel | 30.376 | simon42 | simon42 | sql/15_superlatives.sql |
| most comments stored, video (analysis) | 1.363 | k0dGYzO9Ib0 | Windows ist ein kompletter Verkehrsunfall (c't 3003) | sql/15_superlatives.sql |
| most comments in the last fetch, video (comment_counts) | 1.312 | rg2kWAtSZ7Y | Pokemon Go GPS Hack ANDROID (NO ROOT)(Einfachste Methode) … (CTech&Media) | sql/15_superlatives.sql |
| most praise matches, video | 261 | oxiA_blCfSM | Einhunderttausend × Danke (Spiel und Zeug) | sql/15_superlatives.sql |
| most critique (disappointment) matches, video | 208 | C8Jrs3kvFa4 | 😲 ENDLICH: Der Fensterkontakt, der mehr kann! … (simon42), also 2nd for purchase signals (243) | sql/15_superlatives.sql |
| most question comments, video | 393 | PR-ugz1uLWc | Mit Home Assistant ZigBee Geräte steuern über Zigbee2MQTT 🐝 (simon42) | sql/15_superlatives.sql |
| highest question share, video with ≥ 300 comments | 57,4 % (255) | zKkGJMQrh5A | Der beste Saugroboter aller Zeiten #shorts (Spiel und Zeug) | sql/15_superlatives.sql |
| most purchase/price signals, video | 260 | ppZLVYGt3Bg | Warum macht Sony das? \| PS5 Pro (c't 3003) | sql/15_superlatives.sql |
| most comments per 1.000 views (post-24-Aug long-form, fresh views) | 33,0 (49 / 1.483) | 06kK3Cs0dnI | Ein Kommentar, ein Zertifikat und eine Bitte an euch (Alles Automatisch) | sql/15_superlatives.sql |
| most comments per view vs own channel median | 12,7x (26,2 per 1.000) | qI7Be57Dvdw | 30.000 Abonennten Special + Gewinnspiel (technik inside) | sql/15_superlatives.sql |
| highest creator replies per 100 top-level comments | 173 | WeLoveTech | WeLoveTech | sql/01_creator_out_replies_audience.sql |
| highest Danke rate | 49,3 per 100 | smart home & more | smart home & more | sql/03_danke_culture.sql |
| highest hearted share (≥ 1.000 comments) | 49,5 % | Flotomation \| Flo | Flotomation \| Flo | sql/04_hearted_share.sql |
| highest positive share (≥ 1.000 comments) | 52,4 % | simon42 | simon42 | sql/06_sentiment.sql |
| lowest negative share (≥ 1.000 comments) | 2,9 % | achNina | achNina | sql/06_sentiment.sql |
| highest negative share (≥ 1.000 comments) | 12,1 % | Meine smarte Welt | Meine smarte Welt | sql/06_sentiment.sql |

## Notes

- Definitions come from packages/analysis/src/comments.ts. totalComments includes replies. creatorReplies counts replies with authorIsCreator. Intents are regex matches (several per comment are possible), so "per 100" is matches per 100 comments, not a share of comments. positivePct and negativePct are per-comment lexicon scores. purchaseIntent also matches "Preis", "teuer", "günstig", so it is "talk about price" more than buying intent. "Critique" in videosByCritique is the disappointment regex ("leider", "schade", …).
- The creator's replies sit inside every channel-level aggregate (emojis, intents, sentiment, phrases). Several "audience" facts are partly creator facts, and candidates 3 to 5 make that the point. The per-video table can't separate them: only 433 of 2,007 rows have creatorReplies.
- analysis_comments_channel was regenerated on the export day over the full stored corpus. analysis_comments_video is a stale subset (1,606 of 2,007 rows generated the week of 2026-05-25). comment_counts.total_fetched is the last fetch (98 % of fetches 2026-10-05 to 10-18) and can be lower than the stored count.
- No author names, comment texts or commenter ids are used. The only names quoted are creator sign-offs from the aggregate phrase lists ("vg tobias", "vg olli") on the creators' own channels. Drop the first name in candidate 3 if that is too close to the line, and say "the creator's first name" instead.
- Figure for candidate 1: figures/mit-hinweisen/creator-antworten.png and figures/ohne-hinweise/creator-antworten.png, data in figures/creator-antworten.csv. Title "Wie oft der Kanal selbst antwortet" is in the PNG metadata.
- The SQL files hold several statements each. Run them statement by statement (split on ";"). No comment line contains a semicolon.
