# Live slides: what moves during a 40-minute talk

Measured on the 30.10. snapshot (export 2026-10-30 03:09:50 UTC) by replaying past Saturday
evenings, plus seven test requests against the open API on 30.10. between 03:30 and 03:45 UTC.
Queries: `sql/L01` to `sql/L04`, `sql/M01`.

## Recommendation in short

Three live slides, in order of reliability. Each polls only while it is on screen.

| slide | what it shows | request | poll | expected in 40 min (good hour) | slow hour |
|---|---|---|---|---|---|
| 1. Die Krake arbeitet mit | new measurements since the talk started | count of `video_stats` rows since T0 | 30 s | about 800 to 2,600 rows, 20 to 65 per minute, changes on every poll | about 450 rows, 11 per minute, still moves |
| 2. Andreas' Video von heute Morgen | views and likes of the newest Spiel und Zeug video, "+N seit Vortragsbeginn" | newest video with its latest stats row | 60 s | about +2,800 views and +50 likes; a new value every 6 to 10 minutes | may sit still for up to about 70 minutes |
| 3. Aufrufe im Raum seit Vortragsbeginn | summed views of the room's videos from the last 7 days, per creator | room videos with their latest stats row | 60 s | median +5,500 (3,200 to 12,700); the number changes in 4 to 18 of the 40 minutes; Andreas' video is most of it | median +75, practically frozen |

Do not run a live subscriber ticker. Show subscribers as static sensors from the snapshot
(see "Subscribers" below).

**Timing matters more than anything else.** The collector writes about half as many
measurements in every hour that starts at 0, 3, 6, ..., 21 UTC (746 against 1,499 rows per
hour in October, and getting worse: 0,38 of the normal rate in the week of 26.10.). On
14.11. (CET) that is **19:00 to 20:00 and 22:00 to 23:00 Uhr Berlin**. Inside those hours
slides 2 and 3 barely move. Options, in this order:

1. Put the live slides outside those hours (20:00 to 22:00 Uhr is the best window).
2. Ask Linus whether the 3-hourly map recompute can be switched off for the evening
   (`MAPS_ENABLED=0` and a worker restart; the scheduler's only 3-hour job is that block in
   `apps/worker/src/scheduler.ts`). That is an ops decision, not something the deck should assume.
3. Rely on slide 1, which moves in every hour.

## The numbers behind it

### Slide 1: new measurements per 40 minutes (sql/L04, query 1)

Saturdays 12.09. to 24.10.2026, 40 minutes from 19:00 UTC (= 20:00 Berlin on 14.11.) and from
18:00 UTC (slow hour, = 19:00 Berlin on 14.11.), all 47 channels because the collector polls
them all.

| | video_stats rows in 40 min | plus channel_stats | per minute (both) |
|---|---|---|---|
| good slot, 7 Saturdays | 781 to 2,592, median 1,968 | 29 to 155 | 20 to 68 |
| slow slot, 7 Saturdays | 395 to 476 | 10 to 26 | 10 to 12 |

October was at the low end (Oct 3: 805, Oct 17: 1,536, Oct 24: 781 video rows in the good slot),
so plan with about 800 to 2,000. With a 30 s poll the counter goes up by roughly 5 to 30 every time.

### Slide 2: Andreas' video of the morning (sql/L03, sql/L04 query 2)

Spiel und Zeug publishes on Saturdays at 09:00 (92 of 95 Saturdays since January 2025, including
the first Gastspiel day). By the evening that video is in the hot tier.

- Gain between the last poll before 18 UTC and the last poll before 21 UTC, 8 Saturdays
  29.08. to 24.10.: 3,052 to 6,496 views per hour, median 4,250 (about 71 per minute);
  likes 56 to 123 per hour, median 75.
- In the 19 to 20 UTC hour it was the fastest video of all 39 channels on all 5 Saturdays with
  clean data, 5 to 15 times the second one (second place 454 to 789 views per hour).
- It got 6 to 10 polls in that hour, so a new value every 6 to 10 minutes.
- If there is no video from that day: the newest older one moved about 13 views per minute
  (one Saturday with clean data, a 2-day-old video), so the slide would look dead. Then skip
  slide 2 and fold its line into slide 3.

Past Saturdays were in summer time, so 19 UTC was 21:00 there; on 14.11. it is 20:00. The
audience at 20:00 and 21:00 is similar enough for this estimate, not more.

### Slide 3: the room's views since the talk started (sql/L01)

Replay of what the slide would have shown: at each checkpoint, the newest stats row per video
(exactly what the API returns), summed over the room's 15 channels' videos published in the
7 days before the start (21 to 26 videos, 116 in IFA week).

| minutes after start | good slot (19 UTC): median, range | slow slot (18 UTC): median, range |
|---|---|---|
| 5 | +19 (−15 to 4,264) | 0 (0 to 32) |
| 10 | +1,335 (0 to 7,268) | 0 (0 to 88) |
| 20 | +2,500 (227 to 10,903) | 0 (0 to 88) |
| 40 | +5,538 (3,245 to 12,661) | +75 (0 to 271) |

The sum moves in steps: in a good hour 23 to 68 new rows arrive for these videos, in 4 to 18
distinct minutes. A small negative step is possible (YouTube's counters wobble; −15 once);
clamp the displayed delta at its running maximum. Most of the movement is Andreas' video,
so slides 2 and 3 can also be one slide: an HA energy-dashboard style bar per creator,
"Aufrufe seit 20:00 Uhr".

### Subscribers: not live (sql/L02 queries 2 and 3, sql/M01)

- In a 40-minute Saturday window at most 1 of the 39 channels showed a different subscriber
  number at the end than at the start (7 Saturdays: 0, 1, 1, 1, 1, 1, 1).
- channel_stats got 0,6 to 3,2 rows per channel in those 40 minutes, so one poll every 12 to 70
  minutes per channel, and YouTube shows
  three significant digits. Time per visible step at the current pace: Richard Polzer about
  2,7 h (exact counts below 1,000), Carsten's world 8 h, simon42 53 h, Spiel und Zeug 264 h.
- Counts also flicker: Smartzeug jumped 42,000 -> 43,400 -> 41,900 -> 43,800 -> 42,000 between
  24 and 28 October. A live sensor could jump by 1,700 on stage.
- Use them as static HA sensors with "zuletzt geändert" instead. That gives a joke for free:
  `sensor.haus_automation_abonnenten` = 137.000, zuletzt geändert vor über drei Monaten
  (26,625 polls, one change).

## Requests (tested 30.10.2026, 03:30 to 03:45 UTC)

Base: `https://open.datenkrake.gastspiel.rath.li/api`. CORS: every response carries
`Access-Control-Allow-Origin: *`; the preflight allows the `Prefer` header. No auth.
Limit: 10 requests per second per IP, burst 40 (nginx), answered with `429` above that.

Slide 1, count since T0 (T0 = ISO time in UTC of the first successful poll after the talk starts):

```
GET /api/video_stats?select=video_id&observed_at=gte.2026-11-14T19:00:00Z
Prefer: count=exact
Range: 0-0
-> 206, header Content-Range: 0-0/<count>      tested: 0,18 s (115 rows for 10 minutes)
```

Uses the `video_stats_observed_idx` index on `observed_at`, so it stays cheap for 40 minutes of rows.

Slide 2, Andreas' newest long-form video with its latest row:

```
GET /api/videos?select=id,title,published_at,video_stats(observed_at,views,likes)
    &channel_id=eq.UCM1jNA8DM90LE4ywxBe8RmA&is_short=eq.false
    &order=published_at.desc&limit=1
    &video_stats.order=observed_at.desc&video_stats.limit=1
```

Check `published_at` is from today (after 23:00 UTC of the day before); otherwise treat it as
"no video today". The latest row comes from the primary key `(video_id, observed_at)`.

Slide 3, the room's videos of the last 7 days with their latest row (channel ids from
`deck/data/anwesend.json`, only the toggled-on creators):

```
GET /api/videos?select=id,channel_id,title,published_at,video_stats(observed_at,views,likes)
    &channel_id=in.(UCM1jNA8DM90LE4ywxBe8RmA,UCiU--5PKQOMdfMTG7dTKc7g,...)
    &published_at=gte.2026-11-07T19:00:00Z
    &video_stats.order=observed_at.desc&video_stats.limit=1
    &order=published_at.desc
-> tested with 15 channels and 3 days: 11 videos, 4,7 KB, 0,16 s
```

Static subscriber sensors, if wanted live at the start of the talk (one request, not polled):

```
GET /api/channels?select=id,title,channel_stats(observed_at,subscribers)
    &id=in.(...)&channel_stats.order=observed_at.desc&channel_stats.limit=1
-> tested: 15 channels, 2,3 KB, 0,10 s
```

Budget: at most one request every 30 s for slide 1 and every 60 s for slides 2 and 3, and only
the visible slide polls: under 3 requests per minute. Everyone at the venue shares one public IP,
so leave the headroom; on `429` keep the last value and wait two minutes.

## Baseline and fallback

- Baseline: store the first successful response after T0 (values and its `observed_at`) in
  localStorage, keyed by date, so a reload during the talk does not reset "seit Vortragsbeginn".
  The deck can set T0 by a key press or take the time the first live slide is shown.
- Show what the API says and when it was measured, like an HA sensor: the value, "zuletzt
  aktualisiert vor 4 Minuten" from the row's `observed_at`. No interpolation between polls; an
  invented counter would be the one thing on stage that is not data.
- Request timeout 5 s (AbortController). On any error, 429 or timeout: keep the last good value
  and its time. If there never was one, show the snapshot value from `deck-data.json` with its
  timestamp in the same card ("Stand 12.11., 03:10"), never a spinner or an error.
- Snapshot values to precompute on 12.11. for the fallback:
  slide 1: rows per minute on Saturday evenings (L04) and the total row count of the snapshot;
  slide 2: the median Saturday-evening rate of Andreas' morning video (L04 query 2, currently
  about 70 views per minute) and the latest views of his newest video;
  slide 3: the replayed median (+5,500 in 40 minutes, L01).
- Test with the network unplugged and with the API answering 429 (e.g. by pointing the base
  URL at a closed port).

## Things that can go wrong

- Andreas uploads nothing on 14.11.: slide 2 has nothing to show; use slide 3 only.
- The talk falls into 19 to 20 or 22 to 23 Uhr Berlin: slides 2 and 3 freeze (see timing).
- The replica lags: it was seconds behind the collector during the test, but a long query on
  the primary can stall it. The "zuletzt aktualisiert" line makes that visible instead of wrong.
- `was_livestream` and premieres do not matter here; Shorts do: the room query includes Shorts,
  which are polled hourly at best (warm tier). That is fine for a sum, not for a per-video ticker.
