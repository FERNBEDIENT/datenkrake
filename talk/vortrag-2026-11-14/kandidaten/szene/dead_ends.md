# Dead ends and corrections (theme: scene, calendar, farm, live)

Snapshot `data/csv-2026-10-30/`, export 2026-10-30 03:09:50 UTC, 39 kiosk channels.

## Corrections for Jan's drafts

- **"PURE Community Liebe" is not about the Gastspiel.** v2 slide 30 ("Die Datenkrake war schon
  mal auf dem Hof") quotes smarterkram's title "DAS ist PURE Community Liebe!" as being about the
  first Gastspiel. The video (1zY6GQdNZn0, 26.02.2026) is the recap of the Home Assistant Community
  Meetup in Hürth; its description says "Home Assistant Community Meetup in Hürth – unser Recap".
  The Gastspiel comes up in it only in passing ("Dafür warst du beim Gastspiel, da war ich nicht").
  `sql/G01_gastspiel_mentions.sql` query 7.
- **Flo's longest video** (oP75qmBA19s, 7,155 s, 1 h 59 min) is confirmed as his longest, but it
  is a livestream with four topics in the title; the Gastspiel part starts about 22 minutes in.
  "Sein Rückblick darauf" overstates it a little; "sein längstes Video, unter anderem über das
  Gastspiel" is accurate. G01 query 8.
- **"Traktoren in 49 Videos"** (v2 slide 30, kiosk term trend): in the transcripts, most
  "Traktor" hits are YouTube's speech recognition mishearing "Aktor/Schaltaktor"; only three of
  17 are real tractors. If the kiosk trend counts transcripts, the number is inflated by that.
  `sql/G02_traktor_in_transcripts.sql`.
- **The first Gastspiel was in Düsseldorf**, on 25.10.2025 (Spiel und Zeug: "Lass uns am
  25. Oktober in Düsseldorf treffen"; "heute mal aus ungewohnter Umgebung in Düsseldorf"). The farm
  is this year's venue ("14.11. bei Braunschweig" in a SmartHütte description). Any "back on the
  farm" line should not imply the first one was on a farm.

## Tried, null or too weak

- **November as the busiest month.** Raw counts say November 2025 had the most long-form uploads
  of any month (172), but within a year the channel set grows, so later months win by
  construction. Channel-balanced (each channel-year with at least 24 long-form uploads, share per
  month, 2019-2025): December 9,4 %, November 8,9 %, September 8,8 % against 8,3 % expected; per
  day only 6 to 10 % above average. Not a fact. `sql/X01_dead_ends_november_farm.sql` queries 1 and 2.
- **"Christmas starts earlier every year."** No: the median Christmas title has been on 8 to 12
  December since 2019 and before November there is at most one per season (`sql/S02`, `sql/S04`).
  Became part of the Christmas candidate instead.
- **A Gastspiel effect on uploads.** On 25.10.2025 only one room channel uploaded (Spiel und Zeug).
  But 8 of the 52 Saturdays of 2025 had exactly one room channel uploading, so this is not unusual.
  `sql/S01_spiel_und_zeug_saturdays.sql` queries 3 to 5.
- **Farm vocabulary.** "Bauernhof" 7 segments in 5 videos, "Scheune" 6, "Gülle" 1, "Hühnerklappe" 1
  in 17 Mio. words. "Mist" about 200 segments in about 160 videos, but that is the exclamation.
  "Stall", "Pferd", "Schwein" are mostly parts of other words. `sql/X01` query 3. Jan already has the chicken line from the
  kiosk term trend. Nothing beyond the tractor candidate. DuckDB `\b` next to umlauts does not
  work (known trap), so `\bhuhn\b` style counts are unusable.
- **Subscriber milestones in the two weeks.** Crossed between 18.10. and 30.10.: Stecker Checker
  60,000, Carsten's world 3,000, Niels Maseberg 4,000 (none in the room). simon42 +5,000 in 11
  days is the biggest absolute gain but the "simon42 gets the new subscribers" story is already in
  the fun facts (A002).
- **New records in the two weeks.** Biggest 24-hour gain is still Spiel und Zeug's KW1zuOAfiaQ
  (203,808 views within its first 24 h); simon42's 25.10. video is 8th by first-day views (109,891)
  but 1st by first-day likes (candidate). Nothing else in SUPERLATIVES.md moved.
- **Smartzeug's subscriber count** jumped by +1,500 within an hour on 01.10. and flickered by
  1,400 to 1,900 between 24 and 28 October (42,000 / 43,400 / 41,900 / 43,800 / 42,000). Looks
  like YouTube-side counting, not growth. Not a fact, and a reason not to show subscribers live.
  `sql/M01_subscriber_polls_vs_changes.sql` query 5.
- **Live subscriber ticker.** At most one of 39 channels changes its displayed number in a
  40-minute Saturday window. `sql/L02` query 2.
- **Live sum over all 39 channels' recent videos.** Not much more movement than the room alone
  (the median 40-minute delta is +5,930 against +5,538 for the room), because most recent videos
  are warm tier and get one poll every few hours in practice. `sql/L01`.
- **Hot tier as a set.** At the snapshot only 18 long-form videos were `hot`, some of them stale
  since June (the tier is refreshed only while a video is on the channel's first listing page). A
  "all hot videos" live slide would include old videos and miss Shorts. Select by `published_at`
  instead.
- **Live slide in the 18 UTC hour** (19:00 Berlin on 14.11.): replayed median +75 views in 40
  minutes for the room. Frozen. See LIVE.md.
- **Adventskalender as a candidate.** Steuer dein Leben posted a Home Assistant advent calendar
  as daily Shorts on 1 to 24 December in 2024 (23) and 2025 (24), Meine smarte Welt in 2022 (24).
  True and cute, but no room creator; kept as a side line in the Christmas candidate.
  `sql/S04` query 1.
- **Black Friday as what fills November.** Black Friday titles are 4 to 9 % of November uploads
  in 2024 and 2025. They are a visible wave, not the bulk.
