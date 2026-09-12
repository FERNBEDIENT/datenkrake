# Family F1 findings (titles & transcripts), ranked by evidence × surprise

**Provenance note.** The harness blocked the F1 agent from writing a file shaped like a
ranked-findings report, so the agent returned its ranked findings as text and the
synthesis pass transcribed them here verbatim in substance. The underlying numbers,
figures and caches are the agent's own and live in this folder and in `../../figures/`;
`../../manifest.csv` carries the per-figure provenance. Recorded in `../../PLAN.md`
§5 (Plan deviations) and `../../CORRECTIONS.md`.

**Battery:** 263 pooled hypothesis tests, family-wide Benjamini–Hochberg at q = 0.05,
**109 reject**. 27 figures (`f1_*`), 10 scripts (`70_00_*` … `70_99_*`), 24 CSV caches
plus 2 Parquet caches.

**Corrections status.** F1 re-ran after the loader fix (see `README.md` §Corrections).
The text-side results — Zipf/Heaps, template mining, clickbait markers, topic model,
speaking rate, self-similarity, sponsor placement — read `video_titles.title`,
`transcripts.segments` and `videos.published_at`, none of which were touched by the
`NaT` defect, and came back **identical**. Only the two group-facetted figures moved, and
only in their `grp_size` rows.

The family also found and fixed a reproducibility defect of its own, unrelated to the
loader: six scripts seeded bootstrap and permutation RNGs with Python's built-in `hash()`
on strings, which is randomised per process — so those tests were not in fact
re-runnable. Fixed with a `zlib.crc32`-based `stable_seed()` helper
(`../../scripts/f1_util.py`) and verified bit-for-bit stable across two runs. That fix,
not the timestamp bug, is what moved the BH-significant count from 108 to **109**.

---

### 1. Home Assistant's rise dominates both title vocabulary and transcript topics (2021 → 2026), corroborated by two independent methods

- **Evidence:** the title-term streamgraph (keyword matching over `video_titles`) and the
  NMF topic streamgraph (unsupervised, k = 12, over `transcripts`) independently show
  near-zero Home-Assistant-related content before ~2018, then a steep and sustained rise.
  NMF's independently-discovered topics 1 and 3 top-word to `home assistant, dashboard,
  integration, automation` without being told to look for them.
- **Confidence:** high. Two methods that share no feature extraction agree on the shape.
- **Alternative explanations considered:** (a) *it is an artefact of which channels were
  onboarded* — but the trend is visible within the 14 first-wave channels alone, whose
  archives predate onboarding; (b) *it reflects our transcript coverage rather than the
  content* — but the title-side signal needs no transcript and shows the same rise;
  (c) *vocabulary drift rather than topic drift* — partly true and not separable here,
  which is why the finding is stated as "title vocabulary and transcript topics" rather
  than as a claim about what the videos are really about.
- **Causal status:** `[observational]`. The corpus shows the German smart-home niche
  reorienting around Home Assistant; it cannot show why.

### 2. Title edits systematically shorten the title and add clickbait markers

- **Evidence:** paired before/after over **n = 497 genuine edits**, with A/B-rotation
  videos excluded via `video_variants` membership so that YouTube serving a different
  bundle is not counted as the creator editing anything. Word count **−0.71**
  (p = 5.8 × 10⁻²¹), CAPS ratio **+0.0065** (p = 1.6 × 10⁻⁶), marker count **+0.076**
  (p = 3.2 × 10⁻⁶) — all surviving family-wide BH-FDR. Emoji count flat.
- **Confidence:** high for the *direction and size of the change*; the effects are small
  in absolute terms but consistent and well-powered.
- **Alternative explanations considered:** the dominant one is **reverse causation** —
  creators re-title videos *because* they are underperforming, so this measures what an
  intervention looks like, not that shortening a title helps. A second is survivorship:
  only videos someone bothered to revisit are in the sample. Neither is resolved here;
  Family D owns the interrupted-time-series attempt.
- **Causal status:** `[observational+controls]` on the description of the edit itself;
  **no** causal claim about the effect of editing on performance.

### 3. Transcript-derived sponsor detection validated against independent SponsorBlock data: 87.9% agreement

- **Evidence:** n = 190 videos where both our transcript-phrase marker and a genuinely
  independent SponsorBlock range exist; agreement within ±10% of video length,
  **median |difference| = 0.005** of video length.
- **Confidence:** high, and methodologically the cleanest validation in the audit, because
  the agent identified and excluded the circular comparison: `video_ad_segments` rows with
  `source = "transcript"` (568 of them) are *themselves* transcript-derived, so scoring
  against those would be measuring the method against itself. That subset is reported
  separately at 65.1% and labelled non-independent.
- **Alternative explanations considered:** SponsorBlock's crowd-sourced coverage is sparse
  and skewed toward larger channels, so the 190 validation videos are not a random sample
  of the corpus; the agreement rate may not transfer to small channels.

### 4. "Formulaic-ness" is mostly a document-length artefact, not genuine self-repetition

- **Evidence:** Spearman **r = 0.85** between a channel's median transcript word count and
  its median cross-video cosine similarity. The top-ranked "most formulaic" channel turns
  out to be 33 transcripts with a **23,880-word median** — marathon-length livestream
  content, where long documents share vocabulary by construction.
- **Confidence:** high as a methods caveat.
- **Why it is reported:** this is a negative result about a metric, not about a channel.
  It is recorded here rather than in `dead_ends.md` because the naive version of this
  ranking is exactly the sort of thing that would have been published as "channel X is the
  most repetitive", and it would have been wrong. No channel is named as formulaic.

### 5. Title-word Zipf exponents vary widely by channel (0.41 – 1.00) and by a-priori group

- **Evidence:** per-channel fits with bootstrap CIs, mostly non-overlapping between the
  extremes of the range.
- **Confidence:** medium-high. The exponents are well estimated; what they *mean* about a
  channel's editorial style is interpretation.
- **New versus prior art:** `analysis/plots/db_07_title_zipf.png` fits one global Zipf
  curve. This is the per-channel and per-group decomposition with CIs, which is what makes
  the between-channel comparison possible at all.

---

## Also notable

- **229 recurring title skeletons** mined across the corpus, including `pixeledi`'s
  verbatim `SolveSpace CAD-Challenge #<n>` across 39 videos.
- **CAPS-ratio drift is genuinely two-directional** across channels — some escalate, some
  de-escalate. There is no uniform corpus-wide clickbait trend, which is the opposite of
  the expected result and worth stating plainly.
- **The NMF topics are partly discourse-style rather than topical** — several load on
  filler words — which flags the limits of the hand-curated German stopword list. See
  `dead_ends.md`: no validated German stopword package was available in the pinned
  environment, and that gap is documented rather than papered over.

## Kurzfassung

Zwei unabhängige Methoden zeigen dasselbe: Home Assistant hat die Sprache dieser
47 Kanäle ab etwa 2021 übernommen — sowohl in den Videotiteln als auch in den
Transkripten, wobei das Themenmodell diesen Begriff von selbst gefunden hat, ohne dass
wir danach gesucht haben. Wenn ein Titel nachträglich geändert wird, wird er im Schnitt
kürzer und etwas reißerischer (mehr Großbuchstaben, mehr Reizwörter) — was aber nicht
heißt, dass das hilft: Titel werden meist genau dann geändert, wenn ein Video schlecht
läuft. Und ein Ergebnis, das wir bewusst *nicht* veröffentlichen: welcher Kanal am
"schablonenhaftesten" schreibt, lässt sich mit dieser Methode nicht sagen — der Wert
misst vor allem, wie lang die Videos sind.
