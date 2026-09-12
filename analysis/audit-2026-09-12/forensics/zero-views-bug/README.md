# The `?? "0"` bug — a missing viewCount is stored as zero views

Snapshot `data/csv-2026-09-12/`, export timestamp (DB clock) `2026-09-12 13:44:47.079252+00`. Produced by `scripts/03_zero_views_bug.py`.

**Confidence: high.** This is a live software defect with a named code path, and the data carries a logically impossible signature that the defect explains and nothing innocent does.

## The defect

`apps/worker/src/jobs/poll-stats.ts:18`:

```ts
const views = parseInt(d.viewCount ?? "0", 10);
```

When the InnerTube `/player` payload carries no `viewCount` field, the `?? "0"` fallback writes a hard **0** into `video_stats.views` instead of NULL. A zero in that column is therefore ambiguous: it can mean *genuinely zero views* or *we could not read the field*.

Two lines below, the same file handles the analogous failure correctly:

```ts
let likes: number | null = null;   // stays null when the /next fetch throws
```

So the codebase gets this right for `likes` and wrong for `views`, a few lines apart. That is what makes it a defect rather than a design decision.

## What it produced

![the bug](../../figures/fx_zero_views_bug.png)

**94 videos report `views = 0` at every single sample** — 12,819 samples, 0.34% of all of `video_stats`. The signature that gives the cause away: **73 of those 94 have a positive like count**, which is impossible for a video with zero views. You cannot collect 1616 likes on something nobody watched.

Three further properties say these are *access-restricted* videos rather than unwatched ones, which is why our anonymous client gets a payload with no `viewCount`:

- **91 of 94** have `comments_meta.comments_disabled = true` (corpus rate: 1.5%).
- Only **4** have a real transcript.
- **0** comments were ever fetched from any of them, in total.

Members-only videos are the most likely specific class: YouTube hides the view count and effectively blocks comment fetching for them, and an unauthenticated client sees exactly this degraded payload. That remains a hypothesis — the database does not record membership status — but the class of cause (restricted-access video, partial payload) is established by the evidence above.

Concentration by channel:

| channel | videos | samples |
|---|---:|---:|
| `spielundzeug` | 46 | 4,533 |
| `verdrahtet` | 16 | 345 |
| `pixeledi` | 14 | 3,385 |
| `alles-automatisch` | 4 | 1,528 |
| `smartrev` | 3 | 939 |
| `SmarthomeAssistent` | 2 | 3 |
| `meinesmartewelt` | 2 | 888 |
| `Techpool` | 2 | 32 |
| `CTechMedia` | 1 | 24 |
| `abereinfach` | 1 | 461 |
| `SteuerdeinLeben` | 1 | 23 |
| `smarterkram` | 1 | 566 |
| `smarthuette` | 1 | 92 |

## The transient case, and what it costs the decrement analysis

Beyond the permanently-stuck videos, **40,226 zero readings appear on 380 videos that do have real view counts**. Most are leading runs immediately after publication, where the payload was not yet complete. But **15 are positive→0 transitions**, and those manufacture counter decrements that never happened:

- implied total fake decrement: **1,753 views**
- largest single fake drop: **1,282 views**
- median fake drop: **2 views**

For scale, the snapshot holds 36,962 decrement events totalling 736,872 views of magnitude. The artefact is **0.0% of decrement events but 0.2% of the total magnitude** — negligible in count, material in size, and it will sit at the top of any "largest decrement" ranking. `forensics/B-monotonicity/` excludes these and reports them separately.

## Alternative explanations considered

1. **The videos genuinely have zero views.** Rejected: 73 of them have positive like counts, and a video with zero views cannot have likes. For the remaining 21, zero views is conceivable, but they share the same `comments_disabled` and no-transcript profile as the 73, so the same mechanism is the parsimonious explanation.
2. **A collector outage.** Rejected: the affected samples are spread across the whole window, not clustered in the flagged coverage gaps, and the videos were polled normally (~1,000 samples each) — the poller ran, it just could not read the field.
3. **Deleted or private videos.** Partially consistent, and probably true for some: a video that goes private returns a degraded payload. But most of these still return a thumbnail (64 of 94) and a like count, which a fully removed video would not.
4. **A parse error on very large counts.** Rejected: the values are exactly 0, not truncated or wrapped, and `parseInt` on a real count string does not yield 0.

## The fix

Distinguish the two cases at the source, the way the `likes` path already does:

```ts
const raw = d.viewCount;
const parsed = raw == null ? NaN : parseInt(raw, 10);
const views = Number.isFinite(parsed) ? parsed : null;   // null, not 0
```

That makes an unreadable payload visible instead of silently recording a wrong number ~1,000 times per affected video. It is also the only way the *rate* of unreadable `/player` payloads becomes measurable — which is the kind of thing a populated `api_calls` table would have surfaced years ago (see `../../global/G-collector/`). Historical rows cannot be repaired, but they can be identified with the query in `../../sql/02_monotonicity.sql` and the video list in `zero_views_videos.csv`.

## Kurzfassung

Ein Fehler im Sammler: wenn YouTube die Aufrufzahl nicht mitliefert, schreibt der Code eine **0** in die Datenbank statt „unbekannt". Betroffen sind 94 Videos mit 12,819 Messungen — 73 davon haben Likes, obwohl sie angeblich null Aufrufe haben, was nicht sein kann. Es handelt sich offenbar um Videos mit eingeschränktem Zugang, die unser anonymer Abruf nicht vollständig lesen kann. Der Fehler ist in den Zahlen unsichtbar, weil `?? "0"` stillschweigend funktioniert — genau das, was eine funktionierende Telemetrie-Tabelle aufgedeckt hätte.

