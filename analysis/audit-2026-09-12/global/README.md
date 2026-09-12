# Global — the corpus at a glance

Snapshot `data/csv-2026-09-12/`, export timestamp (DB clock) **`2026-09-12 13:44:47.079252+00`**. Produced by `scripts/02_global_overview.py`. Every figure is registered in `../manifest.csv` with its source tables, N and date range.

The analysis families write their own reports into `C-dynamics/`, `D-causal/`, `F1-text/`, `F2-media/` and `G-collector/`. This file is the structural picture they all rest on.

## The one thing to understand first

![archive vs window](../figures/gl_archive_vs_window.png)

The corpus holds **22,410 videos** published between **2008-01-02** and **2026-09-12**, but growth was only *observed* for the 110 days from 2026-05-25. **20,041 videos (89%) were published before tracking began** and were discovered by the onboarding backfill; we hold their current counters but never saw them grow. Only **2,369 videos** have an observed life from publication onward. Any sentence of the form "videos in this corpus grow like X" is a statement about those 2,369, not about the 22,410.

## Composition

![treemap](../figures/gl_treemap_videos.png)

47 channels, but the video count spans 9 (`smarthuette`) to 2,577 (`pixeledi`) — a factor of 286. Subscribers span 99 to 414,000, a factor of 24353. **Any pooled corpus statistic is dominated by a handful of channels**, which is why every family in this audit reports per-channel and per-group breakdowns rather than a single pooled number.

![waffle](../figures/gl_waffle_composition.png)

![marimekko](../figures/gl_marimekko_format.png)

The format mix is not uniform: some channels are almost entirely Shorts (`pixeledi` 2,070 of 2,577; `smarthomefox9323` 674 of 929), others almost entirely long-form, and several small channels are flagged as 100% livestream archives. Shorts, long-form uploads and livestream archives have different view, like and comment dynamics, so a channel's headline numbers partly just report its format mix.

## Inequality

![inequality](../figures/gl_inequality.png)

Views are extremely unequal: Gini **0.781** (95% bootstrap CI 0.775–0.787) over the 22,315 videos with a positive observed view count, and the top 10% of videos hold **66%** of all views. The Hill tail index over the top decile is **1.30**, consistent with a heavy power-law-ish tail. This part is not new — `apps/api/src/stats.ts` already computes Gini/Lorenz/Pareto/Hill corpus-wide, and `analysis/plots/db_01_view_tail.png` plots the tail. What is new here is the bootstrap CI and the per-channel decomposition below.

![gini forest](../figures/gl_gini_forest.png)

Inequality *inside* a channel varies a lot: the 43 channels with at least 30 videos run from Gini 0.439 (`smarterkram`) to 0.771 (`TippsTestsNews`). A low within-channel Gini means a channel whose videos all perform similarly; a high one means one or two videos carry the channel. The bootstrap CIs matter here — for channels with 30–60 videos the interval is wide enough that most pairwise differences are not resolvable.

![ecdf by group](../figures/gl_ecdf_by_group.png)

## Two confounders that sit under everything else

![sampling bias](../figures/gl_sampling_bias.png)

**Sampling density is a function of video age**, by design: the scheduler polls hot (≤48 h) videos every 5 minutes and cold ones once a day. So a fresh video has orders of magnitude more samples than an old one. Any observation of the form "older videos have smoother curves" or "we detect more changepoints in new videos" is at least partly this. Every family that differences a series resamples to a common grid first.

![collector pulse](../figures/gl_collector_pulse.png)

**The collector is not a uniform observer.** 7 days have zero samples. 91 low-coverage runs cover 466 hours (17.7% of the window), dominated by a 207-hour blackout from 2026-08-07 00:00 to 2026-08-15 14:00 UTC during which 214 samples were written against a 1,567/hour baseline. That window is masked out of every velocity, changepoint and decrement test in this audit. Because `api_calls` is empty, throughput is the only collector-health signal available — see `G-collector/` for the full reconstruction.

## Kurzfassung

Die Datenbank enthält 22,410 Videos von 47 deutschen Smart-Home- und Technik-Kanälen. Wichtig zu wissen: das Archiv reicht bis 2008 zurück, beobachtet haben wir aber nur 110 Tage — bei 89% der Videos kennen wir nur den aktuellen Zählerstand, nicht ihr Wachstum. Die Aufrufe sind extrem ungleich verteilt: die obersten 10 Prozent der Videos sammeln 66% aller Aufrufe ein. Und der Sammler selbst hatte eine Lücke von 207 Stunden im August 2026, die in allen Zeitreihen-Auswertungen herausgerechnet wird.

