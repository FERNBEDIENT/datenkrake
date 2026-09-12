# Corrections

Bugs found **in this audit's own tooling** while the audit was running, what they
corrupted, and what changed once they were fixed. Recorded as a first-class document
rather than a footnote, because a reader deciding how much to trust the numbers needs to
know that the first draft of several of them was wrong, and because two of the three were
caught by the audit's own agents rather than by me.

Three of the four were in `scripts/dk.py`, the shared loader every analysis imports; the
fourth was inside one family's own scripts. Every family re-ran after the fixes, and each
family report carries its own "Corrections" section stating what did and did not move for
that family.

---

## 1. Timestamps silently coerced to NaT (the serious one)

**What broke.** Postgres `COPY … TO STDOUT WITH CSV` trims trailing zeros from fractional
seconds, so a single `timestamptz` column arrives in four different shapes:

```
2026-05-25 20:06:11.833+00      924,074 rows
2026-05-25 20:06:11.83+00        91,777 rows
2026-05-25 20:06:11.8+00          9,399 rows
2026-07-11 06:08:12+00              859 rows   <- no fractional part at all
```

`pd.to_datetime(..., errors="coerce")` infers a single format from the first value and
turns every non-matching shape into `NaT`. That silently deleted **3,592 `video_stats`
timestamps and 859 `channel_stats` timestamps**. The `errors="coerce"` was mine, and it
is exactly the kind of defensive-looking argument that converts a loud failure into a
quiet wrong answer.

**Why it mattered so much.** `NaT` sorts *last*. Every "sort by `observed_at`, take the
last row" aggregation — the idiom behind "latest views per video" and "current subscriber
count per channel" — therefore picked a `NaT` row instead of the real final sample:

* **All 47 channels' subscriber counts were wrong.** TippsTestsNews 308,000 → **395,000**;
  smarthomefox9323 99,700 → **129,000**; simon42 216,000 → **250,000**; carstensworld
  1,250 → **2,280**; FERN.BEDIENT 9 → **99**.
* **Two channels changed `grp_size`**, so a-priori group membership was wrong:
  `technikinside` → `size_30k_100k`, `smarthomefox9323` → `size_over100k`.
* **2,940 of 22,410 videos (13.1%), holding 8.6% of corpus views**, could have had the
  wrong sample selected as "latest".
* Worst of all, differenced series carried phantom transitions. Corpus-wide counter
  decrements went from **39,524 events / 6,545,699 views of magnitude** to
  **36,962 events / 736,872 views** — the magnitude had been inflated **8.9×**.

**The fix.** `format="ISO8601"`, which accepts all four shapes, plus a guard that *raises*
rather than coerces if the parse ever loses a value again:

```python
out = pd.to_datetime(s, utc=True, format="ISO8601")
if out.isna().any() and not s.isna().any():
    raise ValueError("timestamp parse lost values that were present in the source")
```

**What survived the re-run.** Every family re-ran end to end. The headline results held:

| family | outcome |
|---|---|
| A (digits) | Global first-digit MAD 0.0051 → 0.0049 for views; no global conformity band changed; 28 of 847 gated cells (3.3%) flipped band, all borderline. The subscriber digit-distinctness evidence was *structurally* immune — it pools every distinct value ever observed and never sorts by time. `duration_s` and `comment_likes` byte-identical, as predicted negative controls. |
| C (dynamics) | Flagship changepoint/edit co-occurrence **identical to the decimal** (+5.6pp, CI [0, +10.9], p=0.0705, n=55) — and the agent verified this rather than assuming it, confirming 25 of the 55 eligible videos genuinely had corrupted timestamps under the old parser. It survived because a daily-grid `groupby` drops `NaT` keys instead of misordering neighbours. "No 7-day periodicity" unchanged; exponential-decay share 79.79% → 79.80%. |
| E (anomaly) | Bought-view raw hits 84,062 → 83,770 (0.3%); the shortlist of surviving candidates was **1 before and 1 after**. |
| F2 (media) | Every affected number moved <0.2%; the phash, drift and storyboard work never reads `video_stats` and was unaffected. |
| G (collector) | The most exposed result — warm-tier cadence overshoot — moved 3.746× → **3.739×**, and `share_within_2x_target` was unchanged at 8.16%. Gap boundaries byte-identical. |
| groups | `grp_cluster` membership **byte-for-byte identical**; bootstrap stability ARI 0.66 → 0.68; the "no a-priori dimension explains the cluster" conclusion unchanged. |

Nothing in the audit's conclusions rests on the corrupted draft. But that is a result of
the re-run, not an assumption — and the decrement magnitude being 8.9× too high in the
first pass is a reminder of how wrong a "small" 0.09% row-level defect can make an
aggregate.

## 2. The Parquet read-cache was not process-safe

**What broke.** `load()` guarded cache construction with a `threading.Lock`, which is a
*thread* lock. The audit runs many agent processes concurrently, and several of them
built the same cache file at the same time. A third process reading mid-write got either
a hard failure (`Couldn't deserialize thrift: Invalid data`) or — far worse, because it is
silent — partially written rows.

**How it was caught.** By the channel-batch-4 agent, not by me. It found a video reported
as having **8 views and 1,862 likes**, a physically impossible combination, and instead of
writing it up as an anomaly it re-read the data and identified the torn cache. The true
values were ~62,000 views at a normal ~3% like rate. It then rewrote six channel
narratives that had been built on torn reads.

I made the same mistake in the other direction: I deleted the whole cache directory while
five agents were reading it, which corrupted the `comments` cache and forced a rebuild.

**The fix.** Write to a process-unique temp file and move it into place with `os.replace`,
which is atomic on Windows and POSIX alike, so a concurrent reader sees either the old
file or the new one and never half of either.

**Why it is worth recording.** Nothing in the final numbers depends on it — every cache
was rebuilt and verified afterwards — but a silent torn read is the single most dangerous
failure mode in an audit like this, because it manufactures exactly the kind of
"impossible dynamics" the audit is looking for. The only reason it did not become a
published finding is that an agent checked an implausible number instead of reporting it.

## 3. `duration_s` missingness described as random when it is structural

**What broke.** The plan, the data dictionary and the agent brief all said
`videos.duration_s` is "32.5% NULL (n=15,131 usable)", which invites the reader to treat
the non-null rows as a 67.5% random subsample. They are not.

**The truth**, found by the channel-batch-3 agent:

| | duration present | duration NULL |
|---|---:|---:|
| non-Shorts | 14,760 | **0** |
| Shorts | 371 | **7,279** |

The NULL effectively *is* the Shorts flag: 0% of long-form videos and 95.2% of Shorts.
So every duration-conditioned result in this audit is a **long-form** result, and any
comparison that drops NULL durations has silently dropped the format whose view, like and
comment dynamics differ most from the rest of the corpus.

**The fix.** Corrected in `PLAN.md` §0, `DATA_DICTIONARY.md`, `METHODS.md` §11 and
`scripts/AGENT_BRIEF.md`, with the crosstab stated explicitly so nobody re-derives the
wrong framing.

## 4. Non-reproducible RNG seeding in Family F1 (found and fixed by that family)

Not one of mine, and worth recording because the family caught it while verifying its own
re-run rather than being asked to. Six F1 scripts seeded bootstrap and permutation RNGs
with Python's built-in `hash()` applied to strings. `hash()` on `str` is randomised per
process under PYTHONHASHSEED, so those tests were **not reproducible** despite looking
seeded — a direct violation of the audit's own re-runnability requirement.

Fixed with a `zlib.crc32`-based `stable_seed()` helper (`scripts/f1_util.py`) and verified
bit-for-bit stable across two consecutive runs. The fix moved F1's BH-significant count
from 108 to **109 of 263** tests; that single-test delta comes from the seeding fix, not
from the timestamp defect, and is called out in F1's own report so the two are not
conflated.

---

## What this says about the audit

Four defects — three in shared tooling, three of the four found by subagents auditing
their own inputs rather than by the author of the code. The pattern is the same every
time: a convenience that turns a failure into a plausible-looking number.
`errors="coerce"` instead of an exception. A thread lock standing in for a file lock. A
percentage quoted without checking whether the missingness was random. `hash()` used as a
seed because it returns an integer.

That is the same failure mode the audit spends most of its pages warning about in the
*data*: a number that looks fine is not the same as a number that is right. Two of the
findings in `FINDINGS.md` are collector bugs of exactly this shape in the Datenkrake
pipeline itself — `poll-stats.ts` recording `views = 0` when the payload had no
`viewCount`, and `api_calls` never being written at all. It would be dishonest to report
those while hiding that the audit's own first draft had three of them.
