# Dead ends, theme F (most replayed)

- Longer videos do not have clearly later peaks: Spearman rho 0.11 (n 1 652 long-form), relative peak position 0,34 to 0,45 across duration quintiles with no monotone trend. Too weak to tell. sql/10_duration_vs_peak.sql
- Transcript-detected sponsor points (`ad_segments.source = 'transcript'`, no end time) in videos without SponsorBlock data: only 9 of 57 peaks fall within 120 s after the phrase. The point has no end, so the skip-landing effect cannot be located. Used SponsorBlock ranges only.
- SponsorBlock `selfpromo` and `interaction` segment ends do not attract the peak (1 of 71, 0 of 77, about 0,9 expected each). Kept as the control for candidate 1, not a fact on its own.
- Word lift at the peak marker vs. all other markers (916 long-form videos with transcript): "preis" 0,56x, "euro" 0,93x, "kostet" 0,84x, "test" 0,69x. Prices are not where people replay. "fazit" 3,2x and "wow" 8x rest on 10 and 3 peaks. Only "werbung" (17x, 39 peaks, 38 of them c't 3003) is solid, and that is candidate 2.
- c't 3003's early median peak (16,5 % of runtime) is not just the sponsor end: videos without a SponsorBlock sponsor peak at 15,5 %, those with one at 16,5 %.
- The spikiest curve in the corpus (5r5hggPLRr0, Gini 0,94, peak in the very last marker) has no transcript, so what is said there is unknown.
- "Fail" moments at the top peaks: 1 of the 50 sharpest peaks (TTy3vgLwh-c, talking about crashing the drone). Prices: 2 of 50 mention one. Too few for a fact.
- Absolute "most replayed second in the corpus" cannot be ranked: every curve is normalised to its own peak (score 1), so peaks are not comparable across videos.
- Shorts (204) peak at marker 0 in 80 % of cases. That is the loop start, not a replay moment. Excluded from all long-form numbers.
