# F1 (text) -- dead ends and things that could not be computed

What was tried and came back null, or couldn't be done at all, and why. Kept
here so the next person doesn't re-run the same thing.

## Could not compute / not attempted

- **No validated German stopword list.** No German stopword package ships
  with the approved environment (`nltk`, `stop-words`, `spacy` are not
  installed and AGENT_BRIEF.md says implement it yourself rather than
  pip-install). Both NMF (70_60) and the self-similarity TF-IDF (70_80) use a
  hand-curated ~180-word list. Consequence, documented in findings: 4 of 12
  NMF topics load on conversational filler ("irgendwie, glaube, sachen,
  tatsächlich") rather than subject matter -- the list under-removes spoken
  discourse markers. A proper German stopword list (or a frequency-based
  corpus-specific cutoff) would likely sharpen the topics; not done here.
- **No cross-language comparison.** All 12,711 usable transcripts are
  `lang=de`. There is no other language in this snapshot to compare speaking
  rate, Zipf exponent, or topic drift against, so any "is German different
  from X" framing is moot for this corpus.
- **No precision/recall validation for any regex-based marker list**
  (superlatives, curiosity-gap phrases, structural title categories, sponsor
  phrases). No ground-truth-labelled title/transcript sample exists to check
  false positive/negative rates against, so every marker count in this family
  is a lower bound on true incidence (regex lists are necessarily
  non-exhaustive) rather than a calibrated rate. Flagged inline in every
  script's docstring rather than silently treated as exact.
- **NMF k selection is a judgment call, not a statistical optimum.** No
  likelihood/perplexity criterion exists for NMF the way it does for LDA.
  `f1_nmf_k_selection.png` shows the reconstruction-error elbow and a
  topic-distinctness proxy (mean pairwise top-10-word Jaccard overlap, which
  stayed under 0.01 at every tested k from 6 to 25 -- i.e. topics never
  became noticeably less distinct as k grew, so the "distinctness gate" did
  no real work in this corpus and the choice reduces to the reconstruction-
  error elbow alone). Stated as such, not oversold as an optimal k.
- **Heaps' law per-channel exponents have no reported CI.** The cumulative
  vocabulary-growth curve is autocorrelated by construction (every point
  includes all previous tokens), so a naive OLS standard error or a
  title-level bootstrap would both understate true uncertainty. Point
  estimates only (`f1_heaps_beta_per_channel.png`), explicitly labelled as
  such rather than shipping a misleadingly tight interval.
- **Self-similarity ("formulaic-ness") is confounded by transcript length**
  (Spearman r=0.85 between median word count and median cosine similarity
  across channels, see findings #4) and this pass does not control for it.
  A length-normalised version (e.g. cosine on a fixed-length random excerpt
  per video, or partialling out log(word_count)) would be needed before the
  per-channel ranking could be read as a genuine content-repetition signal;
  out of scope for this pass, flagged rather than fixed.
- **Sponsor-phrase position uses only the earliest hit per video.** Videos
  that re-mention a sponsor later (outro "Link in der Beschreibung") are not
  captured as a second position; a full multi-mention timeline per video was
  not built. The single-earliest-hit choice is stated in the script
  docstring as a deliberate simplification, not an oversight.
- **No partial correlation / confound control on the clickbait-marker drift
  slopes** (70_30) beyond the permutation null on the slope itself -- video
  age, channel size, and upload-cadence changes over the same window are not
  partialled out. Family D's correlation-vs-causation pass is the intended
  home for that kind of control; this script reports the raw within-channel
  time trend only, tagged `[observational]`.

## Tested, came back null / not significant

- **Emoji count does not change after a title edit** (mean diff -0.004,
  Wilcoxon p=0.98, n=497). The only marker among the five tested in 70_40
  that shows no edit-driven shift.
- **Mean pairwise NMF topic-word overlap barely moves with k** (stayed
  <=0.007 across k in {6,8,10,12,15,20,25}) -- the corpus supports many
  roughly-equally-distinct topic counts; k selection had to fall back to the
  reconstruction-error elbow alone (see above).
- **video_variants title_id membership does not fully explain title churn**:
  497 of 715 multi-title videos (69.5%) have at least one title row never
  captured in an A/B bundle, i.e. most title-history churn in this snapshot
  is genuine editing, not A/B rotation leaking into the history table --
  worth knowing before assuming `video_titles` history ~= `video_variants`.
