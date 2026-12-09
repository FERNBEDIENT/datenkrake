# Dead ends, theme C (thumbnails)

- Face on the thumbnail vs views at 72 h, within channel (long-form, 2026-06-08 to 08-20, n = 380, 42 channels): +0.18 log views, se 0.17. Not significant. Pooled it is 0.00. Text words: −0.014, se 0.012. Nothing to tell. sql/90_deadend_face_views_fe.py
- Text-vs-face trade-off across channels (do faceless channels write more?): Spearman −0.20, p = 0.20 over 42 channels. Not a pattern.
- Face share vs brightness across channels: Spearman −0.24, p = 0.12. Nothing.
- Raw "most reused thumbnail" list: the top hashes (1818181818181818, 3c3c3c3c18181818, ...) are Shorts pillarbox shapes, not shared images. Became candidate "black bars of Shorts" instead.
- Shorts brightness (0.24 vs 0.46 for long-form): an artefact. 61 % of 1280 px Shorts thumbnails are a vertical frame between black bars. Do not report Shorts as "darker".
- Thumbnail changes without an A/B row, first pass: 454 videos had a successive-hash distance >= 18 with no thumbnail test. 361 are Shorts (360 -> 1280 px, YouTube replacing the placeholder frame), and most long-form ones are 1280 -> 480 px size changes, where the letterboxed 480x360 copy can move the hash a lot. Only same-size changes are clean (13 videos).
- Timing of those "swaps" (median 35 days after upload, none within 24 h): it follows the serving size switch, not the creator. Unusable.
- video_variants as an A/B marker: 7 779 of 8 229 videos with a variants row have exactly one thumbnail and one title. A row means "we saw a bundle", not "test". Used count(distinct thumbnail_id) >= 2 or thumbnails.custom_slot instead.
- Feature-level A/B analysis (does the variant with a face win?): thumbnail_features holds only the current thumbnail, so the other variants have no features.
- Colourfulness superlative: capped at 1.0, 64 thumbnails tie. Dropped.
- Most faces (14, Techpool keyboard unboxing PGz-Us3QSzM) and most text words (286, pixeledi 6SrTzvShKoU): with biggestFaceFrac 0.001 the 14 "faces" are almost certainly key caps; 286 words is a terminal screenshot read by OCR. Listed as superlatives with that warning, not as facts.
- textWords comes mostly in even numbers (medians 2, 4, 6, ...). Some counting quirk in the OCR step; averages are fine, claims about single words are not.
- Average colour by year for the whole corpus: it drifts with which channels exist in each year. Only per-channel strips are meaningful (figure).
