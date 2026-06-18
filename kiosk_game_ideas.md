# Kiosk Game Brainstorm: 10 New Ideas + Extensions

## TOP 10, RANKED BY CONFIDENCE

---

### 1. **Kanal-Duelle** / Channel Duels
**The pitch:** Two channels face off; tap the one that wins on a random metric.

**Round mechanic:**  
Two channel avatars + names side-by-side. Above them: one stat label (e.g., "Mehr Abos?", "Mehr Videos?", "Höhere Engagementrate?"). Tap left or right. Instant reveal of both numbers. Streak counter.

**Data source:**  
`channel_stats` (subscribers, total_views, video_count), plus computed `avg_views_per_video`, `consistency_score` (inverse of publish-time variance). **New computation:** engagement_rate = (total_likes + total_comments) / total_views.

**Why it's addictive:**  
Paired comparison is instant; upsets teach channel hierarchy. "I thought [channel] would win" is the replay hook. No typing, no ambiguity—one number is bigger.

**Replayability & fairness:**  
Infinite fresh pairs. Each metric is objective. Could swap between metrics to keep experienced players off-balance (this week: subscriber count; refresh: avg views/video).

**Effort:**  
Low. `channel_stats` already exists; just need to compute one or two aggregate metrics and randomize metric + pair selection.

---

### 2. **Kommentar-Hitlist** / Comment Heat  
**The pitch:** A real comment from a real video; guess if it's "Beliebt" (popular) or "Selten gelikt" (unpopular) by tapping one of two buttons.

**Round mechanic:**  
Comment text shown in full (author, text, no like count visible). Two tap targets: "🔥 Viel Liebe" / "❄️ Wenig Liebe" (or emojis if you want, but keep it minimal). Tap one. Reveal actual like count and whether you won. Streak on correct guesses.

**Data source:**  
`comments` table (text, like_count). Filter for non-spam, >5 words. Bucket "hot" as >50th percentile, "cold" as <50th percentile for that video.

**Why it's addictive:**  
Real comments are funny and surprising. The "reveal" moment is the hook—people want to know why a comment resonated or didn't. Teaches that engagement isn't about being "right"; it's about what sticks.

**Replayability & fairness:**  
Infinite comments across all videos. Threshold is objective (percentile). Bias: longer comments tend to get more likes, but that's fine—teaches a lesson.

**Effort:**  
Low. All data exists; just need filtering + bucketing logic.

---

### 3. **Transkript-Schnelligkeit** / Transcript Speed  
**The pitch:** A 10–15-word snippet from a real video transcript; guess which of 4 channels said it.

**Round mechanic:**  
Snippet shown (speaker tone/vocab can give clues, but not obviously). Four channel options (correct one + three topical decoys). Tap one. Instant reveal. Streak.

**Data source:**  
`transcripts` (full text per video). Sample random 10–15-word contiguous chunks, filtering out: generic filler ("okay so", "ja also"), very short videos (<2 min). Label each chunk with its channel.

**Why it's addictive:**  
People replay to train their ear for channel voice/personality. Snippets about sponsors, product names, or running jokes create "aha!" moments. Funny reveals when people guess wrong.

**Replayability & fairness:**  
Thousands of transcripts; nearly infinite variety. Exactly one right answer. Fairness: some channels have distinctive speech patterns (easy), others are generic (harder), but that's authentic—teaches channel personality.

**Effort:**  
Med. Requires transcript chunking + filtering heuristics; then a simple 4-option picker.

---

### 4. **Gesichter zählen** / Count Faces  
**The pitch:** A thumbnail is shown; tap the number of FACES you see (1 / 2 / 3+).

**Round mechanic:**  
Thumbnail displayed large. Three tap targets: "1", "2", "3+". Tap one. Reveal actual face count from `thumbnail_features.face_count`. Streak on correct guesses.

**Data source:**  
`thumbnails` + `thumbnail_features.face_count` (pixel-analyzed). Filter for face_count ≥ 1 (no point in showing thumbnails with zero faces).

**Why it's addictive:**  
Visual training loop; people get better at spotting faces in busy layouts. Quick visual puzzle. No text needed—pure perception game. Teaches that face-in-thumb is a clickbait signal.

**Replayability & fairness:**  
Thousands of thumbnails. Pixel detection is deterministic; occasionally it miscounts (a logo that looks like a face, or a face at extreme angle), but mostly defensible. Call it "the camera's count" to sidestep ambiguity.

**Effort:**  
Low. Pixel data already computed; just need a selector UI.

---

### 5. **Sponsor-Detektiv** / Sponsor Detective  
**The pitch:** A sponsor logo is shown; tap which of 2 channels mentions this brand most in descriptions + comments.

**Round mechanic:**  
Logo/brand name shown (e.g., "HelloFresh", a channel's own product line). Two channel options below. Tap one. Reveal mention counts (e.g., "39 Nennungen vs. 2"). Streak.

**Data source:**  
`sponsor_mentions` (derived from `video_descriptions`, `comments`, `video_analysis_llm.products_mentioned`). Tally mentions per brand per channel. Bonus: use `comment_sentiment` to rank "community reception" (positive sponsor mentions vs. skeptical).

**Why it's addictive:**  
Data gamers love this—it exploits an angle most people don't think YouTube tracks. "Wait, [channel] is that heavily sponsored?" surprises and delights. Teaches monetization patterns.

**Replayability & fairness:**  
Finite sponsors (maybe 30–50 regularly mentioned), infinite channel pairs. Each answer is objective (mention count). Could weight by recency (last 30 days) to keep it fresh.

**Effort:**  
Med. Requires building sponsor-mention tally; otherwise straightforward comparison.

---

### 6. **Video-Halbwertzeit** / Growth Curve  
**The pitch:** A video's view count at day 1 and day 7 are shown; tap if it grew >100% or <100%.

**Round mechanic:**  
Two numbers displayed: "Tag 1: 10K Aufrufe" / "Tag 7: 45K Aufrufe". Two tap targets: ">100% Wachstum" / "<100% Wachstum". Tap one. Reveal the actual ratio (e.g., "4.5× Wachstum" = >100%). Streak.

**Data source:**  
`video_stats` (time series: views, created_at or published_at). Filter for videos >7 days old. Extract view count at published_at+1 day and published_at+7 days.

**Why it's addictive:**  
Growth curves are fascinating—some videos explode in the first week, others creep. Teaches that "viral" is a spectrum. People want to replicate the pattern ("why did this one blow up?").

**Replayability & fairness:**  
Thousands of videos. Threshold is objective (1× multiplier = 100%). Bias: some topics are inherently slower-burn (educational vs. drama), but that's authentic data.

**Effort:**  
Low–Med. Just need time-series slicing for day 1 and day 7.

---

### 7. **Publikations-Zeit** / Publish Hour Prophet  
**The pitch:** A video title is shown; tap which hour (0–23) you think it was published.

**Round mechanic:**  
Title shown. A 24-hour "clock" dial (0 to 23) appears; tap the hour. Reveal actual publish hour (e.g., "Tatsächlich: 14 Uhr"). Streak on exact match (or ±1 hour band to be lenient).

**Data source:**  
`videos.published_at` (already full ISO timestamp). Extract hour of day.

**Why it's addictive:**  
Teaches channel publishing patterns—some creators always drop at 9am (routine), others upload at 2am (pre-scheduled for a timed release). Second-level replay: "I'll memorize [channel]'s pattern." Surprising asymmetries ("they mostly upload on Tuesdays at 15:00").

**Replayability & fairness:**  
Infinite videos. Exact hour is objective. Lenient band (±1 hour) keeps it playable for casual guesses. Fairness: some channels are predictable, others random—that's authentic.

**Effort:**  
Low. One date extraction + UI.

---

### 8. **Beschreibungs-Poker** / Description Gamble  
**The pitch:** A video title is shown; guess if its description is "Ausführlich" (>100 words) or "Kurz" (<100 words).

**Round mechanic:**  
Title displayed. Two tap targets: "📝 Ausführlich" / "📋 Kurz". Tap one. Reveal actual word count (e.g., "Tatsächlich: 47 Wörter"). Streak on correct guesses.

**Data source:**  
`video_descriptions` (text, word count). Bucket: >100 words = "Ausführlich", <100 = "Kurz".

**Why it's addictive:**  
Description length correlates with video type: sponsored/affiliate content tends to be verbose (disclosure, links, promo); quick tutorials are sparse. Teaches monetization signals. Cheap to build.

**Replayability & fairness:**  
Thousands of videos. Word count is objective. Bias toward long descriptions for older/sponsored content, but that's the signal.

**Effort:**  
Low. Just tokenize descriptions and count.

---

### 9. **Thumbnail-Farb-Identität** / Color Signature  
**The pitch:** A color swatch from a recent thumbnail is shown; tap which of 2 channels uses this dominant color MOST consistently in their recent thumbnails.

**Round mechanic:**  
Large color swatch displayed (e.g., bright red, deep blue). Two channel options below. Tap one. Reveal tally of how many recent thumbs used this color (e.g., "13/20 vs. 1/20"). Streak.

**Data source:**  
`thumbnail_features.dominant_color` (pixel-analyzed). For each channel, compute frequency of each dominant color in last N videos (e.g., 20). Compare two channels on a random color one of them frequently uses.

**Why it's addictive:**  
Trains people's eyes for visual branding. "Oh, [creator] ALWAYS uses red!" becomes a visual identity marker. Subtle learning loop—regulars will start to recognize channels by color alone.

**Replayability & fairness:**  
Many colors × many channels = good variety. Frequency is objective. Some channels deliberately rotate colors; others stick to a palette (authentic diversity).

**Effort:**  
Med. Need pixel color analysis + frequency tallies. If pixel data doesn't exist, this bumps to High.

---

### 10. **Kanal-Geburt** / Channel Birthday  
**The pitch:** Two channel avatars and names; tap which one was created first.

**Round mechanic:**  
Two avatars + handles side-by-side. Tap left or right. Reveal creation dates (e.g., "2019-03-15 vs. 2021-09-22"). Streak on correct guesses.

**Data source:**  
`channels.created_at`. Sort by date, pick two random channels.

**Why it's addictive:**  
Super simple, but teaches channel history at a glance. "Wait, that channel is THAT old?" surprises people. No friction—instant tap, instant reveal.

**Replayability & fairness:**  
14 channels gives limited combos, but it's a warm-up game. Objective, no ambiguity.

**Effort:**  
Low. Pure data selection + comparison.

---

## RISKIER "AROUND-THE-CORNER" STANDOUT CONCEPTS

### **Trending-Wort-Moment** / Zeitgeist Catch  
**The pitch:** Four words are shown; one is trending THIS WEEK in video transcripts, three are rare. Tap the trending word.

**Mechanic:**  
Four words displayed in a 2×2 grid, each tappable. One is trending (high frequency in this week's transcripts), three are statistically rare. Tap one. Reveal frequency (e.g., "trending: 47 mentions this week").

**Data source:**  
`keyword_trends` (already computed). Filter for trend window = last 7 days. Pick one trending word + three rare words from the same corpus.

**Why it's compelling:**  
Gamifies the idea of "zeitgeist" in a small scene. People feel like they're catching what's hot in YouTube Smart Home culture. Second-level: regulars start to predict trends. Very data-nerdy but potentially hypnotic.

**Replayability & fairness:**  
Fresh trends week-to-week. Words are objective (frequency). Bias: some words are always common (okay, so, channel name), but that's reality.

**Effort:**  
Med–High. Requires robust keyword extraction + trend bucketing. If keyword_trends is sparse, this could flop.

---

### **Kanal-Netzwerk-Nähe** / Audience Neighbors  
**The pitch:** Two channels shown; tap if they have "viele Zuschauer gemeinsam" (lots of shared viewers) or "wenig" (few).

**Mechanic:**  
Two avatars + handles. Binary choice: "Viel gemeinsam" / "Wenig gemeinsam". Tap one. Reveal network proximity (e.g., "4 hops apart, shared audience ~12%").

**Data source:**  
`analysis_network` (channel↔channel shared-audience graph). Compute shortest path distance + cosine similarity of audience vectors.

**Why it's compelling:**  
Very data-nerdy. Teaches "the network"—people start recognizing clusters. "Oh, these three channels all talk to the same people." Hypnotic for a certain audience. Not for everyone, but for the data people at the convention, it's catnip.

**Replayability & fairness:**  
Lots of channel pairs. Network distance is objective. Bias: popular channels are neighbors to many; niche channels have few. Authentic.

**Effort:**  
High. Requires solid network analysis + distance computation. If the network data is sparse, this breaks.

---

### **Timing-Asymmetrie** / Schedule vs. Publish  
**The pitch:** A video title; guess if `uploaded_at` and `published_at` differ by >1 hour (pre-scheduled content) or <1 hour (live upload).

**Mechanic:**  
Title shown. Two tap targets: "📅 Vorgeplant" (pre-scheduled) / "⏱️ Live hochgeladen" (live). Tap one. Reveal time delta (e.g., "18 Stunden Voraus = vorgeplant").

**Data source:**  
`videos.uploaded_at` vs `videos.published_at`. Filter for videos where both exist (not all will). Bucket: >1 hour diff = pre-scheduled, <1 hour = live.

**Why it's compelling:**  
Asymmetry is a micro-insight: some creators pre-film and schedule (optimizing for time-of-day reach), others upload live. Teaches content strategy. "Huh, I didn't know you could see that."

**Replayability & fairness:**  
Thousands of videos. Time delta is objective. Fairness: many videos might be 0-minute uploads (not different enough to tell apart), but you'd filter those out.

**Effort:**  
Low–Med. If `uploaded_at` exists in your schema, it's trivial.

---

## EXTENSION IDEA: BOOST AN EXISTING GAME

### **Varianten-Duell++** / Variant Evolution  
**Current game:** Two A/B bundles (title+thumb), tap the one YouTube served most (observationN).

**Enhancement:** Instead of a static "which served more?", show a **mini timeline**: observation counts from week 1, week 2, week 3 of the A/B test. Did one variant overtake the other over time? Did YouTube swap back?

**Mechanic:**  
Two title+thumb bundles shown. A small line chart below each (observation count over weeks). Tap "Variant A gewinnt" or "Variant B gewinnt". The winner is defined by: which had MORE total observations, or which was served LAST (most recent week). Reveal the actual curves.

**Why it's better:**  
Tells a **narrative**—people love watching a curve flip. "Oh, YouTube ditched A after week 2 because B won" is a mini-story. Makes replayers lean in: "what happened?" Teaches that A/B isn't static; algorithms change their mind.

**Data source:**  
Expand `video_variants` to log observation counts per week (or per day, if you want granularity). Group by observation_window.

**Effort:**  
Med. Needs time-series bucketing + charting. If you don't already track observation counts over time, add that logging first.

---

## SUMMARY TABLE

| # | Game | Data Angle | Effort | Fairness | Replayability |
|---|------|-----------|--------|----------|---|
| 1 | Kanal-Duelle | Channel stats aggregate | Low | Objective | Infinite |
| 2 | Kommentar-Hitlist | Comment engagement | Low | Objective | Infinite |
| 3 | Transkript-Schnelligkeit | Speech/transcript content | Med | Exact match | Very high |
| 4 | Gesichter zählen | Thumbnail faces | Low | Deterministic (mostly) | Many (thousands) |
| 5 | Sponsor-Detektiv | Brand mentions | Med | Objective count | Good (30–50 brands) |
| 6 | Video-Halbwertzeit | Growth curves | Low–Med | Objective ratio | Infinite |
| 7 | Publikations-Zeit | Publish hour | Low | Exact (±1h band) | Infinite |
| 8 | Beschreibungs-Poker | Description length | Low | Objective | Infinite |
| 9 | Thumbnail-Farb-Identität | Pixel color branding | Med | Frequency-based | Many |
| 10 | Kanal-Geburt | Channel age | Low | Objective | Limited (14 channels) |
| *Risk 1* | Trending-Wort-Moment | Keyword trends | Med–High | Frequency-based | Fresh weekly |
| *Risk 2* | Kanal-Netzwerk-Nähe | Audience network | High | Network distance | Many |
| *Risk 3* | Timing-Asymmetrie | Upload vs. publish | Low–Med | Objective delta | Good |

---

## QUICK CONFIDENCE RANKING

**Tier 1 (Ship These):**  
1. Kanal-Duelle (instant, objective, infinite)  
2. Kommentar-Hitlist (real comments, funny reveals)  
3. Transkript-Schnelligkeit (unique angle, addictive learning)  
4. Gesichter zählen (pure visual, quick)  

**Tier 2 (Strong but Need Data Quality Check):**  
5. Sponsor-Detektiv (depends on sponsor tally robustness)  
6. Video-Halbwertzeit (growth curves are interesting; check data density)  
7. Publikations-Zeit (simple, teaches patterns)  

**Tier 3 (Good Reserve):**  
8. Beschreibungs-Poker (lightweight, teachable)  
9. Thumbnail-Farb-Identität (requires pixel analysis; verify it works)  
10. Kanal-Geburt (low-friction warm-up, limited combos)  

**Tier 4 (Ambitious / High-Risk):**  
- Trending-Wort-Moment (if keyword extraction is robust)  
- Kanal-Netzwerk-Nähe (if network graph is dense enough)  
- Timing-Asymmetrie (if uploaded_at exists and is reliable)  

**Extension:**  
- Varianten-Duell++ (deepens the original, teaches meta-lessons about A/B)

---

## NEXT STEPS

1. **Data audit**: Verify `comment_like_count`, `face_count`, `uploaded_at`, and `sponsor_mentions` exist and are reliably populated. If any are sparse or missing, deprioritize those games.
2. **Quick win**: Start with **Kanal-Duelle** + **Kommentar-Hitlist** (both low effort, instant payoff).
3. **MVP test**: Build one, put it on the kiosk for a convention day, watch people play. "One more?" tells you if the hook works.
4. **Iterate**: Retiring rules based on convention feedback (e.g., if people get bored of Kanal-Duelle combos after 3 rounds, rotate metrics).
