# Dead ends, theme A (growth)

- Long-form videos still gaining > 1 % per week after 90 days: not measurable. No long-form video aged >= 90 days on 2026-09-15 has polls at both 09-13..15 and 10-13..15 (cold tier dead, cool tier behind). Only Shorts remain (sql/10).
- Time to 1 000 views for Shorts: Shorts are not hot-polled; only 3 Shorts have a crossing bracketed by polls <= 30 min apart. Long-form only (sql/04).
- Livestreams in time-to-1 000: published_at is the scheduled start, polls come before it, giving negative times. Excluded.
- Daily subscriber gains / "best subscriber day": display rounding moves channels above 100 000 in steps of 1 000, so single-day numbers are rounding steps, not growth (WeLoveTech shows -2 000 and +6 000 days).
- Hour of day of the best hour (mostly 19-22 UTC): confounded with upload time (best hour is ~7-8 h after upload, uploads cluster 14-18 UTC). Not a separate fact.
- Overtaken by a later video of the same channel: head starts are capped by the four-month window (max ~56 days), and newer videos overtaking stalled older ones within a day is normal. Best case (c't 3003, RTX Spark, 7 videos overtaken in 24 h) scores 5; kept only as a superlative.
- Half-life for channels with fewer than 8 qualifying videos, and per-side (pre/post 24 Aug) half-lives for small channels (n 1-4): too noisy to rank.
- Subscriber losers (Steuer dein Leben -500, TechLicious -100, SmarterAtHome -10): only Steuer dein Leben is larger than a display-rounding step; the others are noise.
- Biggest one-hour gain computed from consecutive poll pairs alone: the top rows are 45-minute gaps after which YouTube's counter caught up (e.g. IyzcgOAgRbY 20:57 -> 21:41). Replaced by a 55-75 min window per video (sql/02); same video on top, so the superlative holds, but the hour is lumpy.
- "Bought views" reading of the silent surges: not testable with public data (traffic source and watch time are not public; audit #11). Reported only as views vs likes.
