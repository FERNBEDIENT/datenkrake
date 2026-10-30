# Dead ends: die Leute im Raum

What I tried for the room theme that did not hold, with the reason. Snapshot
2026-10-30 03:09:50 UTC, 39 visible channels. Queries: `sql/90_dead_ends.sql` unless
another file is named.

- **Who answers fastest.** Not computable. The comments table is not in the snapshot, and
  even in production `published_time_text` is relative ("vor 3 Tagen"); `analysis_comments_channel`
  has reply counts and hearts but no reply times.
- **Who is named most by the others (transcripts).** Channel-name patterns give Tristans
  Smartes Heim 53 videos in 14 other channels, Spiel und Zeug 35 in 11, simon42 29 in 12. Not
  a fair ranking: "Tristan" is first name and channel name at once, and most hits are
  Tristan's own voice inside other channels' videos (Community Showcase segments, Smart Home
  Squad podcast episodes uploaded on Smartzeug and Steuer dein Leben). Channel names that are
  ordinary words cannot be counted (ASR writes "Hausautomation", "verdrahtet"), the ASR mangles
  others (Ugur becomes "uh"/"uhr", smartrev "smartreffer"). First names are ambiguous: "daniel"
  appears in 298 other videos, "stefan" and "matthias" in more than 100 each; a sample of
  "simon" and "andreas" was roughly three quarters simon42 and Spiel und Zeug, the rest other
  people. No clean number, dropped.
- **Who links whom in descriptions** (`@handle` or channel URL in another channel's
  description). Dominated by the Community Showcase videos, whose descriptions list every
  participant, and by boilerplate. Measures that one project, not relationships.
- **Same-minute uploads as joint projects.** Apart from the 2018 haus:automation and
  verdrahtet podcast (R05) and the known Community Showcase (kiosk G039), pairs of room
  creators uploading within two minutes are shared fixed slots (Fridays 17:00, Sundays
  09:00), e.g. verdrahtet and smart home & more seven times in November and December 2023 with
  unrelated titles.
- **Whose back catalogue works hardest** (share of June views from videos older than a year,
  10 to 20 June, before the 24 August change). Poll coverage is too uneven: Flotomation 30 of
  287 videos covered, Alex Kly 72 of 427, Jan Pörtner 117 of 344. And single hits decide it:
  one verdrahtet video gained 172,297 of the channel's 185,846 views in those ten days. The
  kiosk already has per-channel half-lives (A064).
- **Whose Shorts beat their long videos** (median views at day 7, published June to mid
  August). Only four room channels have five or more of each; Smartzeug (7 vs 7) and T-Flow
  (8 vs 18) are the only ones where Shorts lead, and Shorts count a view per loop start.
  Too thin.
- **Spoken "Dashboard".** T-Flow Smart Home 152 per 100,000 words vs simon42 109. True, but
  not much of a surprise and close to v2's word slides.
- **More word owners by rate** ("tatsächlich" Flotomation, "spannend" Smartzeug, "okay" Alex
  Kly, "geil" Tristan, "definitiv" smartrev). They lead the 39 channels per word, but each owns
  less than a third of all uses (definitiv: smartrev 28 %), and v2 already has a filler-word
  slide per person. Kept only the near-exclusive words in R02 (`sql/02_word_owners.sql`, last
  query, has the softer ones for the notes).
- **The room's most-viewed video.** Spiel und Zeug's "Das 10.000 EUR Waschbecken" Short,
  1,738,700 views. Already known from v2 (most-liked comment) and the superlatives (most-liked
  video).
- **"Gastspiel" in speech.** 35 uses in the room, 27 of them by Spiel und Zeug. Too small.
- **Smart Home Squad podcast as a joint project** (Tristan, Smartzeug, Steuer dein Leben,
  guests Jörg, Alex and Matthias, 24 episodes rotating between channels). Real, but the
  people in the room know it, and one of the three hosts is not on the attendee list.
- **Richard Polzer's closest audience is FERNBEDIENT** (our own channel, mutual nearest
  neighbours under both Jaccard and cosine). It is 3 shared commenters
  (`sql/05b_audience_twins_check.sql`). An easter egg at most.
- **Firsts in speech** (who said Matter, KI, Shelly first). Spoken firsts depend on which old
  videos have transcripts and on ASR spelling; the fun-facts run already found that early
  "matter" hits are the English adjective. Titles only (R03, R08).
- **Steuer dein Leben as everyone's twin.** It is the nearest audience for seven room
  channels by Jaccard, but under cosine three of them switch to simon42, and Steuer dein Leben
  is not in the room. Not used.

## Data notes found on the way

- YouTube's auto captions write YAML as "Jammel" 807 of 1,246 times; "yaml" itself only 96.
  Any spoken-term count for technical words needs a variant scan first (`sql/12_yaml.sql`).
- The ASR writes "Thread" as "trad" often enough that "trad" looks like a smartrev signature
  word (209 of 240 uses).
- Smartzeug and smartrev publish their Home Assistant videos in the beta week, so the
  2026.11 videos are already in this snapshot although the release is planned for 4 November.
- Our video list and YouTube's counter differ for T-Flow Smart Home (292 vs 298) and
  smarterkram (153 vs 146); every other room channel matches within three.
- smart home & more has no upload since 3 July 2026.
- "offenbar" is said once on FERNBEDIENT too.
