# E: Sponsors and money, candidates (snapshot 2026-10-18 22:08 UTC)

SponsorBlock coverage: 932 videos checked (video_ad_segments), 285 sponsor segments in 257 videos, 261 of them from c't 3003 and Spiel und Zeug. LLM fields (analysis_llm_video, analysis_llm_sponsor) are model output on a subset (5 074 videos, 276 brands).

### The end of the ad is the most replayed moment
- fact: In 117 of 231 videos with a SponsorBlock sponsor segment and a heatmap (50.6 %), the single most replayed marker sits at the end of the sponsor read (marker containing end_ms ±1); chance would be about 3 %. For self-promotion it is 2 of 32, for like/subscribe reminders 0 of 9.
- de: In jedem zweiten Video mit Werbeblock ist die meistwiederholte Stelle genau das Ende der Werbung, also der Punkt, an dem die Leute nach dem Vorspulen landen.
- number: 117 / 231 = 50,6 % (c't 3003 69/112 = 61,6 %, Spiel und Zeug 46/104 = 44,2 %); median score in the 5 s after the end = 1,0 | n: 231 videos | window: all (heatmaps captured to 2026-10-18)
- source: ad_segments, heatmap_markers | sql: sql/01_peak_at_ad_end.sql, sql/01_peak_at_ad_end_figure.py | figure: figures/mit-hinweisen/werbung-ende-replay.png, figures/ohne-hinweise/werbung-ende-replay.png
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 2 = 10
- caveat: "Most replayed" counts seek landings; the mechanism (manual skip or SponsorBlock auto-skip, which by default skips only the sponsor category) is inferred, not observed. The kiosk's per-channel repeat curve with ad overlay may already show the spike.
- verdict: 

### Like-and-subscribe reminders are skipped harder than the ads
- fact: Inside SponsorBlock "interaction" segments (like/subscribe reminders) the replay score drops to 0.44 of the surrounding 60 s, deeper than inside sponsor reads (0.63) and self-promotion (0.79); in the 30 videos that have both, the reminder dips deeper than the ad in 21.
- de: Die Bitte um Like und Abo wird stärker übersprungen als die Werbung selbst: Im selben Video fällt die Wiederholungskurve bei der Abo-Bitte in 21 von 30 Fällen tiefer als beim Sponsor.
- number: median ratio inside/around: interaction 0,44 (n 70), sponsor 0,63 (n 242), selfpromo 0,79 (n 63); paired 21 of 30 | n: 30 paired videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Interaction segments are short (median 10 s, about one heatmap marker) and often near the end of the video, where the curve falls anyway; the 60 s window controls only partly for that.
- verdict: 

### c't 3003 runs the ad in the first minute and a half, Spiel und Zeug in the middle
- fact: 78.1 % of c't 3003's sponsor reads start in the first 10 % of the video (median start 75 s, half of them between 60 and 94 s), against 8.3 % for Spiel und Zeug (median start 361 s, 31 % into the video).
- de: Bei c't 3003 kommt die Werbung fast immer nach gut einer Minute, bei Spiel und Zeug erst nach sechs Minuten mitten im Video.
- number: c't 3003 78,1 % in first 10 %, median 75 s (n 128 segments); Spiel und Zeug 8,3 %, median 361 s (n 133); all channels 41,8 % / 54,4 % middle / 3,9 % last 10 % (n 285) | n: 285 segments, 257 videos | window: all
- source: ad_segments, videos, channels | sql: sql/04_ad_placement_per_channel.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 1 = 8
- caveat: Only two channels have enough SponsorBlock data; "per channel preference" beyond them is n < 15.
- verdict: 

### Six channels, one brand, three days: Aqara at the Prime Deal Days
- fact: Between 4 Oct 2026 21:10 and 7 Oct 2026 13:49 UTC six channels (T-Flow Smart Home, SmartHome yourself, simon42, smartrev, Tristans Smartes Heim, Alex Kly) published a video naming Aqara as sponsor in the description, the widest one-week sponsor wave in the LLM subset; the next widest is four channels (Anker, Ecovacs).
- de: Zu den Prime Deal Days im Oktober hatten sechs Kanäle innerhalb von drei Tagen Aqara als Sponsor in der Videobeschreibung.
- number: 6 channels in 2 days 16 hours | n: 2 045 LLM videos with a sponsor entry | window: 2026-10-04 to 2026-10-07
- source: analysis_llm_video (description.sponsors), videos, channels | sql: sql/07_brand_waves.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: LLM subset only; videos outside it (for example Jan Pörtner's and Smart-Live's Aqara videos the same week) are not counted, so the wave may be larger. "Sponsor" is the LLM's reading of the description.
- verdict: 

### The most generous code: 87 % off Internxt
- fact: The highest discount attached to a creator code is 87 % on Internxt cloud storage, spoken or listed by simon42, Daniel Klozbücher / IT-ION GmbH and c't 3003 (each with its own code).
- de: Der großzügigste Rabattcode im ganzen Datensatz bringt 87 % Rabatt, und zwar auf Cloud-Speicher von Internxt, bei drei verschiedenen Kanälen.
- number: 87 % | n: 12 current descriptions on 3 channels, 4 videos spoken in transcripts | window: 2025-12-07 to 2026-09-13 (LLM subset dates)
- source: transcript_segments, video_descriptions, analysis_llm_video | sql: sql/05_internxt_87.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Higher numbers exist but are not codes: "über 90 % Rabatt" on a Refoss trial device (Alles Automatisch) and "90 % günstiger" as a price comparison (CTech&Media). The 87 % is on a first plan or lifetime tariff, not on everything.
- verdict: 

### One e-bike insurance link in 516 descriptions since 2020
- fact: The sponsor link bit.ly/helden-bike (Helden E-Bike-Versicherung) is in the current description of 516 Tipps, Tests & News videos, published from 11 Mar 2020 to 18 Oct 2026; in the LLM subset Helden is the most frequent sponsor of all (147 of 323 analysed videos of the channel).
- de: Der häufigste Sponsor im Datensatz ist kein Smart-Home-Hersteller, sondern eine E-Bike-Versicherung, die bei Tipps, Tests & News seit 2020 in 516 Videobeschreibungen steht.
- number: 516 descriptions, 1 channel, 6,5 years | n: 2 282 descriptions of the channel, 21 399 overall | window: 2020-03-11 to 2026-10-18
- source: video_descriptions, analysis_llm_video | sql: sql/09_helden_link.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: A link in a description template is not a spoken ad read; the channel may have pasted it into old descriptions in bulk.
- verdict: 

### Jan Pörtner's descriptions carry 56 links each
- fact: Jan Pörtner - Smart Home | Heimnetzwerk | Technik has the most links per description (median 56 for long videos, against 6 across all descriptions); his "Jans Netzwerk News #3" holds the record with 79 links in 4 988 characters.
- de: Bei Jan Pörtner stehen in einer Videobeschreibung im Mittel 56 Links, beim Rekordvideo sind es 79.
- number: median 56 links (n 191 long videos), record 79 (elPoCEJrubI); runner-up Smartzeug median 35 | n: 21 399 descriptions | window: all, current description
- source: video_descriptions, videos, channels | sql: sql/13_description_links.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: Counts every http(s) link, affiliate and own-shop links alike; descriptions are capped at 5 000 characters (7 descriptions hit the cap exactly).
- verdict: 

### c't 3003 viewers skip the ad harder than Spiel und Zeug viewers
- fact: Inside sponsor reads the replay score is 0.55 of the surrounding minute for c't 3003 (n 115) but 0.73 for Spiel und Zeug (n 108); the spike at the end of the ad is also higher at c't (59 of 112 vs 46 of 104 videos have their peak there).
- de: Das Publikum von c't 3003 spult deutlich häufiger über die Werbung als das von Spiel und Zeug.
- number: 0,55 vs 0,73 median ratio; 61,6 % vs 44,2 % peak at ad end | n: 115 / 108 videos | window: all
- source: ad_segments, heatmap_markers | sql: sql/02_replay_dip_inside_segments.py, sql/01_peak_at_ad_end.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 1 visual 1 = 6
- caveat: Placement differs (c't at 75 s, Spiel und Zeug at 6 min), and the heatmap is normalised per video, so part of the gap may be position, not audience.
- verdict: 

### 10 % is the standard discount
- fact: 10 % is the most common discount, both in the description codes (263 of 702 LLM-subset videos with a percentage, on 22 channels) and spoken as "<n> % Rabatt" in transcripts (66 videos, ahead of 20 % with 40).
- de: Der typische Rabattcode bringt 10 %, das steht in Beschreibungen und wird im Video gesagt öfter als jede andere Zahl.
- number: 10 %: 263 videos (descriptions), 66 videos (spoken) | n: 702 / 5 074 LLM videos, all transcripts | window: all
- source: analysis_llm_video (description.affiliateOrDiscountCodes), transcript_segments | sql: sql/06_code_percentages.py | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Percentages in the code field include store sales (50 %, 60 % deals) that are not creator codes.
- verdict: 

### About a minute of ad per sponsored video
- fact: A video with a SponsorBlock sponsor segment spends a median 70 s on it, 5.7 % of its runtime; at Spiel und Zeug it is 7.0 %, at c't 3003 4.6 %. Across all 932 checked videos it is 1.8 %.
- de: Wenn ein Video Werbung hat, dauert sie im Mittel 70 Sekunden, das sind knapp 6 % der Laufzeit.
- number: median 70 s per video, 65,5 s per segment, 5,72 % of sponsored runtime, 5,1 hours in total | n: 257 videos, 285 segments | window: all
- source: ad_segments, video_ad_segments | sql: sql/10_sponsor_runtime_share.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: SponsorBlock covers mostly two channels and depends on volunteer submissions; "1,8 % of all checked runtime" is a floor, not a rate.
- verdict: 

### Three in four sponsor brands appear on only one channel
- fact: Of 562 sponsor brands named in descriptions (LLM subset), 416 (74 %) appear on a single channel; Ugreen and SwitchBot reach the most channels, 16 each, ahead of Anker, Aqara and Reolink with 13.
- de: Drei von vier Sponsoren tauchen nur bei einem einzigen Kanal auf, Ugreen und SwitchBot dagegen bei 16 Kanälen.
- number: 416 / 562 = 74 %; Ugreen 16 (55 videos), SwitchBot 16 (51 videos) | n: 2 045 videos, 41 channels | window: all (LLM subset)
- source: analysis_llm_video (description.sponsors) | sql: sql/12_brand_spread.py | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Brand names are normalised to their first word; LLM "sponsors" include affiliate and product-loan mentions. Amazon (21 channels) is left out as an affiliate store.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Longest single SponsorBlock sponsor segment | 220,3 s (starts at 605 s of 2 379 s) | ANR74_6UY2Y (simon42) | Dieses Dashboard ist bestimmt nicht perfekt, aber es ist verdammt nah dran 🤫 | sql/11_selfpromo_vs_sponsor.sql |
| Shortest SponsorBlock sponsor segment (likely a fragment) | 1,2 s at 0 s | oi5u0ca7Rzo (Spiel und Zeug) | Ambilight Altenative in der Praxis – Govee TV Backlight T2 ausprobiert | sql/11_selfpromo_vs_sponsor.sql |
| Highest share of one video's runtime as sponsor read | 14,9 % (117,6 s of 787 s) | v5QFTFtqD3w (Spiel und Zeug) | Erstmals in unserem neuen Haus | sql/10_sponsor_runtime_share.sql |
| Most SponsorBlock sponsor segments in one video | 3 (76,4 s total) | YBZ8nEqh4RU (Spiel und Zeug) | Smarthome für die ganze Familie | sql/14_multi_sponsor.sql |
| Videos with 2 or more sponsor segments | 27 of 257 (26 with 2, 1 with 3) | | | sql/14_multi_sponsor.sql |
| Most brands in one description.sponsors (LLM, gift guide) | 15 | oOyzzgdvy_w (Spiel und Zeug) | 40.000€ Weihnachtsgeschenke | sql/14_multi_sponsor.sql |
| Best community verdict (overallScore, brands with ≥ 3 videos, ≥ 30 comments) | +8 (23 videos, 150 comments) | brand Reolink | | sql/08_sponsor_verdicts.sql |
| Worst community verdict, same filter | −4: NordVPN (20 videos), Incogni (20), EcoFlow (16) | brands | | sql/08_sponsor_verdicts.sql |
| Most sceptical audience (skepticismLevel 5, the only three) | 5 | brands Tado, NordVPN, Incogni | | sql/08_sponsor_verdicts.sql |
| Highest creator discount code | 87 % (Internxt) | simon42, Daniel Klozbücher / IT-ION GmbH, c't 3003 | | sql/05_internxt_87.sql |
| Most frequent sponsor link | bit.ly/helden-bike in 516 descriptions | Tipps, Tests & News | | sql/09_helden_link.sql |
| Most links in one description | 79 | elPoCEJrubI (Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik) | Cloudflare down, Sicherheitslücke bei UniFi Access, Black Friday Deals 2025 \| Jans Netzwerk News #3 | sql/13_description_links.sql |
| Longest descriptions (median, ≥ 30 long videos) | 4 242 characters | Jan Pörtner - Smart Home \| Heimnetzwerk \| Technik | | sql/13_description_links.sql |
| Sponsor vs self-promotion time (SponsorBlock) | 18 505 s sponsor vs 2 691 s selfpromo vs 1 253 s interaction (6,9 : 1 : 0,5) | | | sql/11_selfpromo_vs_sponsor.sql |

## Notes

- All SQL is run with `sql/` scripts against `data/csv-2026-10-18/datenkrake.duckdb` read-only from the repo root. `.sql` files hold several statements separated by `;` (no `;` inside comments). `.py` files run directly with `.venv-analysis/Scripts/python.exe`.
- Candidate 1 is the strongest result. Narrowing the window to the end marker and the one before (change `e.eidx+1` to `e.eidx` in the file) still gives about 42 %. The figure aligns 238 segments on end_ms and shows a median score of 1,0 in the 5 s after the end and about 0,08 inside the ad. That self-promotion and interaction segments show no such spike fits SponsorBlock's default (auto-skip for sponsor only), but this is an interpretation.
- The audit (FINDINGS #27) already covered sponsor segment vs description disclosure agreement; not repeated here.
- The kiosk sponsor quiz uses analysis_llm_sponsor; the verdict superlatives (Reolink, NordVPN, Incogni) may already be visible there. NordVPN and Incogni are c't 3003 sponsors almost exclusively, so their −4 is mostly the c't comment section.
- Only 44 of 276 analysis_llm_sponsor brands meet the ≥ 3 videos and ≥ 30 comments filter.
- LLM brand normalisation (first word before " (") merges "Helden" and "Helden E-Bike Versicherung" correctly but would merge e.g. "Philips Hue" into "philips"; top brands were checked by hand.
- The within-channel likes-per-view comparison asked for in the brief did not have enough data; see dead_ends.md.
