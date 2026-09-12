# View-delivery shape — the purchased-view screen the first pass missed

![delivery shape](../../figures/gl_delivery_shape.png)

Produced by `scripts/05_delivery_shape.py`. Table:
[`channel_delivery_shape.csv`](channel_delivery_shape.csv). Snapshot
`data/csv-2026-09-12/`, export timestamp `2026-09-12 13:44:47.079252+00`.

## Why this exists

The first pass screened for purchased views by looking for views YouTube **removes**
(`forensics/E-anomaly/`, `forensics/B-monotonicity/`). That only catches views the platform
invalidates. Views it never catches leave no decrement at all — their signature is the
**shape** of the delivery instead:

> Organic views decay hard after launch day. Purchased or paid-promoted views are delivered
> at a roughly constant rate, which shows up as a near-linear, non-decaying view curve.

Two gaps let this through the first time, and both are worth recording:

* Family C fitted **exponential vs power-law** decay and never tested the **linear** case —
  the one that matters here.
* Family E's outlier screen used robust-z **within channel**, which by construction cannot
  detect a channel whose entire catalogue is inflated. Every video is compared to its own
  channel's baseline, so a uniformly raised baseline is invisible.

## The measure

**persistence** = (mean views/hour over days 2–7) ÷ (mean views/hour over days 0–1).

Windows, sample minima (≥6 samples in days 0–1, ≥12 in days 2–7) and the per-channel claim
gate (≥6 videos) were fixed before looking at any ranking. Only videos **observed from
publication** qualify — for back-catalogue videos the early window does not exist in our
data, which is why n is 1,388 videos (260 long-form) rather than 22,410. The 207-hour
blackout is masked out.

## The format control is the finding's backbone

| format | n | median persistence |
|---|---:|---:|
| Short | 858 | **0.047** |
| long-form upload | 260 | **0.153** |
| livestream VOD | 266 | **0.221** |

Shorts are fed for weeks and livestream VODs keep accruing after the stream ends, so **both
legitimately look like drip delivery**. Restricting to long-form uploads is what separates a
real signal from a format artefact — and it retired two of the three channels this screen
first flagged:

* `steckerchecker` — median persistence 1.707, but **8 of 8** flagged videos are livestream
  VODs. Not a signal.
* `WeLoveTechDE` — median persistence 0.721, but **56 of 61** are livestream VODs. Not a
  signal. (The same control also explains its view-removal concentration: **100%** of its
  154 large removal events are on livestream VODs, which is live→VOD counter
  reconciliation. See `../../FINDINGS.md` §3, now retracted.)

## What survives the control

One channel, on four independent measures:

| measure | `TippsTestsNews` | corpus long-form |
|---|---:|---:|
| median persistence (n=27 long-form) | **1.347** | 0.153 |
| median linearity R² of the days 2–7 segment | **0.992** | — |
| near-perfectly linear segments (R² ≥ 0.995) | **6 of the corpus's 7** | — |
| median like rate, long-form >1k views | **0.0041** (n=669) | 0.0153 |

A persistence above 1.0 means the video was accruing views **faster a week after
publication than on launch day**, sustained, as the channel's typical behaviour rather than
on an occasional video. Combined with a like rate 3.7× below the corpus median — second
lowest of 47 channels — and 395,000 subscribers producing a median 6,878 views per
long-form upload.

### Per video, not just per channel

![per video](../../figures/gl_delivery_shape_pervideo.png)

A median can be dragged by a few videos, so the check that matters is the distribution
behind it — every long-form video as one dot
([`video_delivery_shape.csv`](video_delivery_shape.csv)). The separation is close to total:

| | persistence ≥ 1.0 (no decay at all) | in the drip corner (persistence ≥ 1.0 **and** R² ≥ 0.99) |
|---|---:|---:|
| `TippsTestsNews` | **25 of 27 (93%)** | **15** |
| all other channels | **4 of 233 (1.7%)** | **0** |

Median persistence **1.347 vs 0.138** — a 9.7× difference, Mann–Whitney one-sided
p = 1.1×10⁻¹⁶. This is not one channel sitting at the tail of a continuum: its entire
long-form catalogue sits on the far side of a line that 98.3% of every other channel's
videos fall short of, and **every** video in the joint corner belongs to it.

That strengthens the *measurement* considerably. It does not touch the attribution problem
below, which is unaffected by how clean the separation is.

## What this cannot establish, and it is the whole question

**Paid YouTube promotion produces this exact curve.** Running ads on your own uploads gives
steady, non-decaying, near-linear view delivery with depressed engagement ratios, because
ad-sourced viewers like and comment less. That is an ordinary marketing expense. Purchased
views from a view-seller look **identical in counter space**.

Separating them requires traffic source and watch time, which are **not public** and are not
in this database at any price. So:

* the delivery-shape signature is **real** and, after format controls, **specific to one
  channel** — confidence **medium-high** on the measurement;
* what produced it is **not determinable from this data** — confidence **none** on any
  attribution, and no conclusion is drawn.

Other explanations that cannot be excluded: sustained external referral (an aggregator,
newsletter or deal site sending steady traffic), evergreen search traffic — though that does
not normally produce R² = 0.997 linearity within days 2–7, nor exceed the launch-day rate —
and a very high upload cadence (2,143 videos) where new uploads continuously resurface older
ones. Note also that `appgefahren` has an even lower like rate (0.0023, n=1,152) **without**
the persistence signature, so depressed engagement alone is not the signature; the
combination is.

## Kurzfassung

Der erste Durchgang hat nach Aufrufen gesucht, die YouTube **entfernt**. Aufrufe, die
YouTube nicht beanstandet, hinterlassen aber keine Lücke — sie verraten sich nur durch die
*Form* der Kurve: echte Aufrufe brechen nach dem ersten Tag stark ein, zugekaufte oder
bezahlt beworbene tröpfeln gleichmäßig weiter.

Genau das zeigt ein Kanal, nachdem man Shorts und Livestream-Aufzeichnungen herausrechnet
(die sehen von Natur aus so aus): bei `TippsTestsNews` läuft die Aufrufrate in den Tagen
2–7 im Mittel **höher** als am Erscheinungstag — 1,35 gegen 0,15 im Korpus — bei fast
perfekt gerader Kurve und einer Like-Rate, die 3,7-mal unter dem Durchschnitt liegt.

Wichtig: **bezahlte YouTube-Werbung erzeugt exakt dieselbe Kurve**, und das ist völlig
legitim. Um beides zu unterscheiden, bräuchte man Zugriff auf Wiedergabedauer und
Trafficquellen — die sind nicht öffentlich. Der Befund ist also ein belastbares Muster
ohne belastbare Ursache, und mehr behaupten wir hier nicht.
