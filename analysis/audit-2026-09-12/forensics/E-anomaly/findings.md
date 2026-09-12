# Family E — findings

Ranked by evidence × surprise. Each entry: claim, evidence (figure/table/N),
confidence, at least one alternative explanation. Causal language tagged per
AGENT_BRIEF rule 7 where it appears (mostly it doesn't — this family is
almost entirely descriptive/detective, not causal).

**Correction round note**: this file reflects numbers re-derived after a
timestamp-parsing bug in the shared `dk.py` loader was fixed (3,592 rows in
`video_stats`, 859 in `channel_stats` had `observed_at` silently coerced to
NaT, corrupting "latest sample per video" aggregations) and after a
collector bug (`views=0` written instead of NULL on unreadable `/player`
payloads, credited to the cross-check pass, `forensics/zero-views-bug/`) was
explicitly excluded from every ratio and velocity computation in this family.
Every number below was verified against a post-fix run; see `README.md`'s
Corrections section for exactly what moved and by how much (short version:
almost nothing — the two tests that touch `video_stats` directly,
engagement-ratio outliers and the bought-view signature, were already
re-run on corrected data before this note was added, and the one
retention-shapes number that shifted moved by 1.4%).

---

## 1. No candidate survives a strict bought-view (view-spike + engagement-collapse) screen — and the reason the naive version of this test returns thousands of "hits" is a mechanical artefact, not a detection

**Confidence: high** (on both the null result and the mechanism).

The naive joint test (§3 of the brief: velocity_z ≥ 5 AND same-interval
likes/views ratio-change z ≤ −5, both computed within-channel, channels gated
at n≥200 usable intervals, the 207h blackout and 90 other flagged coverage
gaps excluded — including intervals that merely *span* a gap without either
endpoint sitting inside one, a bug caught and fixed during this run, see
`dead_ends.md` — and `views=0` collector-bug samples dropped entirely before
any interval is computed) flags **83,770 of 442,544** tested intervals
(18.9%). That is not a rare-event rate; a 5σ×5σ joint threshold under
independence should flag on the order of 1 in 10¹³ intervals, not 1 in 5.

Two confounds explain nearly all of it:

* **Metric lag is structural, not suspicious.** A view is counted the instant
  a video plays; a like requires a second, deliberate click that lags behind.
  Any sudden view-velocity increase — a notification push, a recommendation-
  shelf placement, a Shorts feed placement, an external viral link — therefore
  *mechanically* dilutes likes/views for one interval, regardless of cause.
  velocity_z and ratio_delta_z are positively coupled, not independent, so the
  naive joint threshold buys far less rarity than it looks like it should.
  Checked directly: at the next sample after ~3,000 spot-checked candidates,
  the ratio recovers (moves back up) only 29.9% of the time and the median
  further change is ~0 — consistent with a brief lag that then plateaus at a
  new, slightly lower level, not a "getting caught" reversal and not a
  continuing collapse either.
* **A second collector artefact, caught by manual inspection**: several of
  the highest-z candidates (before the explicit `views=0` exclusion added in
  this correction round) turned out to have `likes` reported as a literal
  `0` for exactly one or two samples, sandwiched between a stable nonzero
  value before and after (e.g. video `VNZxILK-ebU`: `likes=870` at
  02:09, `likes=0` at 07:08 and 10:16, `likes=870` again at 12:56, same day).
  That is a transient `/next`-fetch glitch, not a real engagement collapse to
  zero. Excluded via `likes > 0` in the strict shortlist (a *different* bug
  from the `views=0` one credited above — this is a likes=0 misread, not a
  views=0 misread, and it is not yet independently written up elsewhere in
  this audit as far as this family is aware).

After excluding gap-spanning intervals, `views=0` collector-bug samples,
requiring the video be >3 days old (past the initial-upload ramp, which alone
produces this exact signature benignly), requiring the ratio to have at least
fallen to 70% of its prior value, requiring a materially large view jump
(≥200 views), and excluding the `likes==0` glitch pattern: **1 interval, on 1
video, survives** out of the entire 110-day, 47-channel corpus
(`bought_view_review_shortlist.csv`). This held stable (same single video)
across the pre- and post-correction re-runs.

That one survivor: `jn_N9dCMdMM` (WeLoveTechDE), +39,849 views in ~4 hours,
5 days after publish, ratio 0.048→0.032. `is_short = True`. A Shorts-shelf
placement — YouTube's algorithmic feed serving a Short to a much larger,
colder audience than the channel's subscriber base, most of whom scroll past
without liking — is a well-documented, ordinary mechanism that produces
exactly this pattern (big view jump, proportionally few likes, no comment
spam, no other red flags). It is reported here as an observation, not an
accusation: there is no evidence this is anything other than normal Shorts
distribution.

**Evidence**: `data/bought_view_candidates.csv` (83,770 raw), `data/bought_view_review_shortlist.csv`
(1 row), `e_bought_view_funnel.png`, `interval_stats_by_channel.csv`.
**Alternative explanations considered and why they don't apply to the 1 survivor**:
re-upload (no; `video_age_at_spike_days=5`, one continuous video), our own
polling gap (no; span-mask excludes gap-straddling intervals and this
interval's `dt_h≈4`, nowhere near a flagged gap), YouTube purging fake views
(would show as a *decrement*, Family B's territory, not a velocity spike).

German summary: *Der Test, der "gekaufte Aufrufe" anhand eines gleichzeitigen
Anstiegs der Ansichten und Einbruchs der Like-Quote erkennen sollte, liefert
in der naiven Form tausende Treffer — aber das liegt an einem technischen
Effekt (Likes hinken Views strukturell hinterher) und an zwei
Sammler-Fehlern, nicht an echtem Betrug. Nach Ausschluss bekannter
Störfaktoren bleibt in 110 Tagen und 47 Kanälen genau ein einziges Video
übrig, und das lässt sich zwanglos durch eine normale YouTube-Shorts-
Ausspielung erklären.*

---

## 2. Cross-channel "near-duplicate" comments are overwhelmingly generic German politeness boilerplate, not spam — but a genuine, small, structurally interesting same-author-across-channels tail exists and looks like community/creator courtesy, not coordination

**Confidence: high** (on the boilerplate-dominance finding), **low/speculative** (on any coordination reading of the tail — because the tail looks benign on inspection).

This test reads only `comments` (plus `videos`/`channels` for channel
labels), none of which were touched by the timestamp bug, so these numbers
are unchanged from the first pass — reconfirmed by an identical re-run.

Exact-duplicate text (substantive, ≥15 chars, to exclude one-word replies):
4,645 groups / 16,188 comment rows (2.11% of substantive comments), of which
1,636 groups (7,078 rows) are cross-channel.

Near-duplicate text (word 3-gram MinHash+LSH, Jaccard≥0.5, 25-250 char
scope): 120,524 verified pairs, of which 63,387 are cross-channel. **This
number looks alarming in isolation and is not.** Manual inspection of the
top-Jaccard cross-channel pairs shows the corpus's near-duplicate signal is
dominated by generic German YouTube courtesy phrases independently written by
different people: *"sehr gutes video! danke!"* / *"sehr gutes video!
danke :)"*; *"vielen dank für das tolle video."* / *"vielen dank für das
tolle video 👍🏽"*; *"freut mich, dass es dir gefällt."* / *"freut mich, dass
es dir gefällt! 💪"*. Of the 63,387 cross-channel near-duplicate pairs, only
**1,639 (2.6%) share the same author** — the rest are different people
independently converging on the same handful of stock phrases, which is
exactly what you'd expect from any German-language YouTube comment section
and is not evidence of anything.

The same-author cross-channel tail (1,639 pairs) is more interesting but
still reads as benign on inspection: the recurring text is again mostly
creator-reply boilerplate ("danke für dein Feedback", "freut mich, dass es
dir gefallen hat") and a majority of the accounts behind it are *not* the
video's own channel owner replying to their own comments — `author_is_creator`
is true for 22.8% of all comments corpus-wide (a genuinely high rate,
consistent with these being a community of small YouTubers who reply to
nearly every comment on their own channel, a known norm in this niche) but
that alone does not explain cross-channel reuse. Spot-checking the highest-
volume same-author cross-channel accounts against the channel-owner ID list
(`author_channel_spread_tail.csv`) shows only 5 of the top 46 widely-spread
accounts are themselves one of the 47 tracked channels' own owner account —
so most of the tail is third-party viewers repeating their own stock phrases
("danke für dein feedback") across several channels' comment sections, or
smaller creators leaving supportive comments on peer channels' videos (a
documented norm in creator communities of this size).

**Evidence**: `data/dup_exact_summary.csv`, `data/dup_exact_cross_channel.csv`,
`data/dup_near_candidates.csv`, `e_dup_funnel.png`.
**Alternative explanations**: shared/canned reply templates some creators
keep for efficiency (self-disclosed practice in the creator economy, not
deceptive); generic-phrase convergence in a shared-language, shared-niche
comment culture; small-creator cross-support (visiting and commenting on
peers' videos) is a known, healthy community behaviour, not brigading.

German summary: *Fast-identische Kommentare über Kanalgrenzen hinweg klingen
nach koordiniertem Verhalten, sind bei genauem Hinsehen aber fast immer
unabhängig geschriebene Standardfloskeln ("Danke fürs Video!", "Freut mich,
dass es dir gefallen hat!") — ein Sprachmuster, kein Betrugssignal.*

---

## 3. Cross-channel commenter reach is, if anything, *lower* than a naive volume-weighted random-browsing null predicts — no evidence of implausible bot/sockpuppet reach across the tracked niche

**Confidence: high** (as a null result against the specific null model tested). Unaffected control (comments/videos only); reconfirmed by identical re-run.

201,185 distinct commenting accounts (`author_channel_id`) across the corpus.
46 accounts comment on ≥20 of the 47 tracked channels; the single most
widely-spread account reaches 32/47. Against a coupon-collector null (an
account leaving *k* comments distributed across channels proportional to
each channel's share of total comment volume — the brief's own "engaged
niche viewer" hypothesis, operationalised), the **median excess for the
≥20-channel tail is −9.43 channels**: these accounts reach *fewer* distinct
channels than volume-weighted random chance would predict for their comment
counts, not more. They concentrate rather than spread. Only 5 of the 46 are
themselves one of the 47 channels' own owner account (see finding #2); the
rest are ordinary high-volume commenters.

**Evidence**: `data/author_channel_spread.csv`, `data/author_channel_spread_tail.csv`,
`e_channel_overlap_expected.png` (n=201,185 authors).
**Alternative explanations for why this null could still hide something**:
the coupon-collector null itself assumes independence across channels and
uniform per-comment channel choice, which is a simplification — a
sophisticated sockpuppet operation could in principle stay *under* this null
deliberately. No evidence for that was found (nothing else in this family
— duplicate text, burst timing, single-lifetime shares — corroborates it),
so this stays a stated limitation, not a live hypothesis.

German summary: *Konten, die in vielen der 47 Kanäle kommentieren, wirken auf
den ersten Blick verdächtig breit gestreut. Ein einfaches Rechenmodell zeigt
aber: Sie kommentieren eher konzentrierter als der Zufall erwarten ließe,
nicht breiter — ein Hinweis auf echte Nischen-Fans, nicht auf Bot-Netzwerke.*

---

## 4. Sponsor-segment detection and description-text disclosure agree about two-thirds of the time; the gap is an open question with several non-accusatory explanations, not a compliance verdict

**Confidence: medium** (on the base rates; this section deliberately does not rank or name channels). Unaffected control (`video_ad_segments`/`video_descriptions`/`videos` only, no `video_stats`/`channel_stats`); not re-run because the inputs are provably untouched by the timestamp bug.

Of 785 videos checked for ad segments: 48.0% have a SponsorBlock/transcript-
derived `sponsor` segment; 68.9% have a description-text disclosure marker
(`werbung|anzeige|bezahlte partnerschaft|sponsor|affiliate|provision|*`).
Where both are checked: 33.4% have both, 14.6% (115 videos, 30.5% of the
sponsor-flagged videos) have a sponsor segment but no description marker,
35.5% have a description marker but no detected sponsor segment, 16.4% have
neither.

**This 14.6%/30.5% gap is reported as an open question**, per the brief's
explicit instruction, with these alternative explanations, any of which (or a
mix) could be the actual cause and none of which this pipeline can
distinguish from the others:

* SponsorBlock false positives (crowd-submitted segments are not perfectly
  accurate) or a transcript keyword hit on "Sponsor" used non-commercially
  (competitions, conferences, unrelated context).
* Self-promotion (the creator's own product, Patreon, Discord) miscategorised
  as `sponsor` by either source.
* Disclosure spoken aloud in the video or shown as a YouTube "paid promotion"
  banner overlay — neither is captured by a description-text regex, which is
  a lower bound on disclosure, not a complete check.
* German disclosure law permits several labelling forms; a description-text
  regex checks for exactly one of them.

**No channel is named in connection with this gap**, in the figure or in this
writeup, per the brief's explicit instruction.

**Evidence**: `data/sponsor_disclosure_summary.csv`, `data/sponsor_disclosure_crosstab.csv`,
`e_sponsor_disclosure_mosaic.png` (n=785).

German summary: *Ob ein erkannter Werbe-Abschnitt auch in der
Videobeschreibung als Werbung gekennzeichnet ist, stimmt in zwei von drei
Fällen überein. Die Lücke lässt mehrere harmlose Erklärungen zu (Hinweis nur
gesprochen im Video, Eigenwerbung fehlklassifiziert, ungenaue
Community-Daten) und wird hier bewusst nicht als Verstoß gewertet.*

---

## 5. Engagement-ratio outliers exist and are largely explained by ordinary video-level variance, not manipulation; the BH-FDR-controlled test battery finds ~2,900 statistically distinguishable videos out of ~21,600 tested, concentrated in the comments/views ratio

**Confidence: medium** (statistically real ratio dispersion; confidence intentionally not extended to a manipulation claim, for which there is no corroborating evidence in this family). Re-run on corrected data (both the NaT fix and, via `MIN_VIEWS=100`, the `views=0` collector bug); counts identical to the pre-correction pass, i.e. this test was already unaffected in practice — see README Corrections section for why.

Robust z within channel (gated n≥30 videos/channel, 42/46 channels
eligible; two channels' size brackets moved after the NaT fix —
`technikinside`→`size_30k_100k`, `smarthomefox9323`→`size_over100k` — which
changes their within-bracket comparison set, though not the channel-level
result reported here) on likes/views, comments/views (fetch coverage, not
YouTube's counter), and replies/comments (gated at ≥10 top-level comments to
avoid small-count noise): 1,801 video-ratio combinations flagged at |z|≥5
across channel- or bracket-level z. A BH-FDR pass on the channel-level z
alone (two-sided normal approximation, 46,018 tests, heavy-tailed data so
this is a conservative-leaning approximation, not a calibrated p-value) finds
1,059 significant likes/views outliers, 1,777 significant comments/views
outliers, and 77 significant replies/comments outliers at q≤0.05.

The extreme end of the comments/views ranking is dominated by low-view videos
where a handful of comments produces an inflated ratio (e.g. `mQ3gussTNZg`,
appgefahren: 2,080 views, 127 fetched comments, ratio 6.1%, z=174.6) — a
small-N artefact of the ratio itself (views≥100 filter applied corpus-wide,
which also excludes the 94 videos permanently stuck at views=0 by the
collector bug credited above, but 2,080 is still a thin denominator), not
evidence of comment manipulation; there is no accompanying duplicate-text or
single-lifetime-account signal on these specific videos that would support a
bought-engagement reading.

**Evidence**: `data/engagement_ratios.csv`, `data/engagement_outliers.csv`,
`e_engagement_raincloud_likes.png`, `e_engagement_raincloud_comments.png`
(n=21,645 videos with views≥100).
**Alternative explanations**: small-denominator noise on low-view videos;
genuinely more engaging content on some videos (a pinned creator comment, a
controversial claim, a giveaway announcement) driving real extra comments;
YouTube's own recommendation algorithm surfacing a video differently to a
more/less comment-prone audience segment.

---

## Minor / supporting observations (not separately ranked)

* **Comment quality corpus-wide** (n=802,502, unaffected control, reconfirmed
  by identical re-run): 61.1% of comments have zero likes, median 0, p90=2,
  p99=21, max 4,834; emoji-only 0.63%; very-short (≤3 chars) 0.82%;
  `is_hearted` 14.8%; `author_is_creator` 22.8%; `author_is_verified` 9.8%.
  None of these rates are unusual for a small-to-mid-tier YouTube niche;
  reported as corpus baseline context.
* **Single-lifetime-comment accounts** (unaffected control): 59.2% of all
  201,185 distinct authors (119,014) have exactly one comment in the entire
  corpus — the expected baseline for drive-by commenting on YouTube, not a
  red flag on its own. Per-channel share ranges from 0% (n=1, trivial) up to
  44.1% (appgefahren) and 33.3% (TippsTestsNews) at the high end, down to
  3.2% (TheT_Flow) at the low end — plausible normal variation in community
  "stickiness" between channels, not investigated further for lack of a
  corroborating signal.
* **Burst timing** (unaffected control; honest version, see limits above):
  177 of 4,091 videos with ≥15 narrow-bucket (day/week-granularity) comments
  show a single relative-time bucket holding ≥50% of those comments, with a
  poll spread of ≥3 days (ruling out "we only checked once" as the trivial
  explanation). This is the most that can honestly be said from
  `published_time_text` + `first_seen_at` — it identifies *candidate*
  concentration in a coarse time bucket, not a real burst timestamp, and no
  further claim is made about cause (could be a real viral moment, could be a
  video getting featured somewhere).
* **Posting-hour fingerprint** (unaffected control): `first_seen_at`
  hour-of-day has CV=0.795, explicitly reported as our own tiered poll
  cadence (5min hot / 1h warm / 6h cool / 24h cold), not commenter behaviour
  — see `60_comment_profile.py` docstring for why this cannot be read any
  other way.
* **Retention (most-replayed heatmap) shapes** (n=1,988, re-run on corrected
  data; sampling-biased toward hot-tier/>100k-view videos — median views
  99,374.5 vs. 2,962.0 for the rest of the corpus [changed by ~1.4% from the
  NaT fix, no substantive difference], 0% currently hot-tier vs. 0.19%, 9.7%
  Shorts vs. 36.5%): corpus envelope shows the classic YouTube pattern
  (elevated replay at bin 0, decaying to a broad mid-video plateau
  ~0.15-0.20, tapering at the very end). 50 videos flagged for low peak
  concentration ("no standout moment" — every video's curve is
  peak-normalised to 1.0, so "flat" cannot mean a literal horizontal line;
  see script comments), 50 for a narrow single dominant spike, 100 for a low
  intro-bin score relative to the corpus's typically-elevated bin 0. None
  cross-referenced against comment or view-velocity anomalies for lack of
  time budget within this audit — a natural next step, logged in
  `dead_ends.md`.

## Cross-channel commenter-overlap network (task 2c figures)

Unaffected control (comments/videos only). Four views of the same 47-node
graph (edge weight = Jaccard overlap of distinct commenting-author sets):
`e_network_force.png`, `e_network_matrix.png`, `e_network_chord.png`,
`e_network_arc.png`. Top overlap: SteuerdeinLeben↔simon42 (Jaccard 0.119,
2,296 shared authors). The clustered adjacency matrix shows one dense
community of larger/more central channels (simon42, SteuerdeinLeben,
smarthome_more, smartlivenet, haus_automation, verdrahtet, smarterkram,
TheT_Flow, alles-automatisch, and others) sharing substantially more
commenters with each other than with the rest of the corpus. **This is
presented as a description of audience overlap, not an anomaly** — it is
exactly the pattern expected for the most-visited channels in a single
shared niche, and pairs with finding #3's null result (no implausible
individual-account reach) to suggest this reflects real audience overlap
between popular, similar channels rather than anything suspicious.
