# Neue Karten — Vorschläge (2026-09-15)

Reference: Wörter-Karte (analysis/woerter-karte). Prompt: IDEAS_PROMPT.md.
Extra tables found in the schema that the prompt did not list and that several ideas use:
`analysis_video` (12,711 rows: topTrigrams/topQuadgrams, catchphrases, opener/closer, sponsorSamples, longestWords, pauseStats),
`video_descriptions` (links, affiliate codes), `packages/analysis/src/brands.ts` (brand lexicon + aliases).
Comment reply structure: YouTube reply ids are `<parent_id>.<suffix>`, so `split_part(id,'.',1)` gives the thread root.

---

## 1. Produkte-Karte

**Pitch.** The whole hardware shelf of the scene in one picture: ecosystems as continents (Zigbee, WLAN/Shelly, Matter, KNX, PV) and the products that bridge them.

**Node.** One product or brand: lexicon brands + aliases, LLM `products` (analysis_llm_video), and capitalized tokens from `analysis_video.topCapitalized` that survive a min-channel filter. Roughly 2,000–4,000.

**Edge.** Co-mention inside the same 2-minute transcript window (not the whole video, otherwise a 40-minute video links everything to everything). Weight = PMI over windows. Keep each node's 20 strongest edges, drop PMI < 1.

**Size.** number of channels mentioning × sqrt(number of videos). Channel breadth keeps one channel's pet product from dominating.

**Colour.** Lexicon category (Hub, Licht, Sensor, Aktor, Energie/PV, Saugroboter, Software, Netzwerk, Cloud-Assistent) for lexicon entries; Louvain colour for uncategorised tokens, which also proposes lexicon additions.

**Label.** Product name; zoomed out only nodes seen on ≥ 8 channels.

**Reveals.** (a) Shelly sits between the WLAN and the PV continent, not inside Zigbee. (b) Matter forms a bridge between Apple/Google/Amazon assistants and Home Assistant, with almost no edges into KNX. (c) Roborock/Dreame form an island touching the rest only through "Home Assistant".

**Build.** transcripts.segments → 120 s windows → match brands.ts aliases + LLM products (normalised) per window → PMI per pair → networkx, top-20 backbone → Louvain for uncategorised → FA2 (LinLog) → label-adjust from the existing renderer.

**Risks.** "Amazon", "Google", "Apple" are hubs that pull everything together; fix with PMI instead of raw counts and a hub-degree cap. Alias collisions ("Hue" vs "Hue Bridge") need the lexicon's alias table, not regex.

**Effort.** M.

---

## 2. Antworten-Karte

**Pitch.** Who actually talks to whom: a dozen creator-centred stars and a thin web of people who answer questions on every channel.

**Node.** One commenter (author_channel_id) who has ever received or written a reply. About 60,000–120,000; prune to those with ≥ 2 reply interactions (~30,000).

**Edge.** A replied to B's comment (thread root via `split_part(id,'.',1)`), plus `@Name` mentions in the text. Weight = number of replies, log-damped. Keep mutual edges and each node's 15 strongest; drop edges of weight 1 between two nodes that both have degree 1.

**Size.** replies received (log). Creators (author_is_creator) get a ring.

**Colour.** Louvain community; the legend tells you which channel each community is centred on. Nodes whose community differs from their most-commented channel are the interesting ones.

**Label.** author_name; zoomed out only creators and the 300 most-replied-to commenters.

**Reveals.** (a) Most channels are stars: 80 % of reply edges go to or from the creator. (b) A group of ~50 "Antwortgeber" bridges five or more channel communities. (c) Some channel pairs share a reply community even though they share few video topics.

**Build.** comments: parent = split_part(id,'.',1) → join root author → edge (replier, root author) → add @-mention edges via regex against author_name → networkx, prune → Louvain → FA2 with strong gravity → render.

**Risks.** Creator hubs make everything a starburst; fix by capping creator edge weight (or laying out with creators removed and re-inserting them). Reply fetch coverage is partial (fetchedReplies only on 430 videos), so state coverage on the poster.

**Effort.** M.

---

## 3. Videos-Karte

**Pitch.** Every video as a dot placed by what is said in it; you see which channels share ground and which ones live alone.

**Node.** One video with a transcript (~22,000, shorts included but flagged).

**Edge.** Cosine similarity of transcript embeddings (multilingual sentence-transformer, mean over 512-token chunks). Keep mutual k-nearest neighbours, k = 10. Optional "who was first" mode: keep only edges between videos published within 60 days, direction = older → newer.

**Size.** log(peak views from video_stats); shorts capped so they do not dominate.

**Colour.** Channel (47 colours grouped by hue family per Louvain community so neighbouring channels share a hue).

**Label.** The title's two most distinctive words (TF-IDF against the corpus); zoomed out only local view-maxima per cluster.

**Reveals.** (a) A large "Home Assistant Einsteiger" cluster shared by 20+ channels vs. channel-exclusive islands (vlogs, livestreams). (b) In the 60-day mode, the same few channels are systematically the older end of edges. (c) Livestreams and shorts form their own regions regardless of channel.

**Build.** transcripts → chunk → embed (sentence-transformers) → mean per video → faiss/sklearn kNN → mutual-kNN graph → FA2 → colour by videos.channel_id → size from video_stats max(views).

**Risks.** Embeddings of auto-captions cluster by speaker style, not topic (each channel becomes a ball). Knob: remove each channel's mean vector before kNN, or use TF-IDF on nouns only. Verify with a held-out topic label from analysis_llm_video.topics.

**Effort.** L.

---

## 4. Zeit-Fluss-Karte

**Pitch.** The vocabulary of the scene laid out as a river from 2015 to 2026: words are born on the left, "Matter" and "Balkonkraftwerk" arrive as floods.

**Node.** One word, same vocabulary as the Wörter-Karte (~1,700; extend to ~4,000 with a lower frequency cutoff).

**Edge.** Co-occurrence in the same video, but weighted by co-occurrence in the same quarter, so words that rose together stay together. Backbone: top 20 per node.

**Size.** Peak quarterly document frequency.

**Colour.** The Wörter-Karte community colour, so the two posters can be read side by side.

**Label.** Word; zoomed out the top 3 per quarter column.

**Reveals.** (a) A visible discontinuity in late 2022 when "Matter" and "Thread" enter and pull "Apple Home" words towards Home Assistant words. (b) "Balkonkraftwerk" words appear in one quarter and stay. (c) Words that died (e.g. old hub names) are visible as dead-end branches on the left.

**Build.** transcripts + video_titles + comments joined to videos.published_at → word × quarter counts → first quarter with ≥ 3 docs = x → co-occurrence edges → FA2 with x frozen (only y moves, strong gravity to y = 0) → render with quarter grid lines.

**Risks.** The catalogue thins out before 2019, so early words are noisy; fix by using the quarter of the 5th document instead of the 1st. If x-frozen FA2 leaves nodes stacked, run label-adjust with x locked and only y free.

**Effort.** M.

---

## 5. Thumbnail-Karte

**Pitch.** 19,000 thumbnails from 47 channels in one picture; the dot is the picture, and the poster shows the whole scene's visual clichés.

**Node.** One thumbnail (thumbnails, ~19,000 with features). Drawn as a 24 px image; zoomed in, full size.

**Edge.** CLIP image-embedding cosine similarity (open_clip ViT-B/32), mutual kNN k = 8; plus a hard edge for phash Hamming ≤ 8 (near-duplicates and A/B siblings).

**Size.** log(peak views).

**Colour.** Outline ring = channel; the fill is the image itself. Alternative fill: avgHex from thumbnail_features for the zoomed-out level.

**Label.** None at the top level (the images are the labels); channel name on each cluster's centroid; title on hover/zoom.

**Reveals.** (a) A "Gesicht + Produkt + Pfeil" super-cluster shared by most channels; a few channels never enter it. (b) A/B variants of one video land as tight pairs, showing how small the tested difference usually is. (c) Some channels have a template so rigid that their thumbnails form a single ball with no edges outward.

**Build.** thumbnails files → open_clip embeddings → kNN → add phash edges from thumbnail_features → FA2 → render via the existing tiler with image sprites instead of circles.

**Risks.** Image nodes overlap badly; the label-adjust pass must treat the sprite box as the label box. CLIP groups by "person present" first; if that is all you see, lower k or use the colour/face features as a second embedding.

**Effort.** L.

---

## 6. Sponsoren-Karte

**Pitch.** Who pays whom: generic sponsors (VPN, hosting, insurance) span the whole scene, hardware sponsors stick to their niche.

**Node.** Three kinds: sponsors (analysis_llm_sponsor brands + video_ad_segments sponsor names + affiliate domains from video_descriptions), channels (47), promoted products. Roughly 600–1,500.

**Edge.** Sponsor → channel: one sponsored video (weight = count, half-life 12 months). Sponsor → product: promoted in the same ad read. Keep all sponsor–channel edges (the bipartite structure is the point), prune product edges to top 5 per sponsor.

**Size.** Sponsors: number of sponsored videos × distinct channels. Channels: share of videos with a sponsor.

**Colour.** Sponsor category (VPN/Security, PV/Energie, Smart-Home-Hardware, Hosting/Software, Finanzen/Versicherung, Sonstiges). Channels grey.

**Label.** Sponsor name; zoomed out the ones on ≥ 3 channels.

**Reveals.** (a) A handful of sponsors reach 15+ channels; they are all non-hardware. (b) Hardware brands sponsor competitors' channels (the same brand on channels that review each other's rivals). (c) Two or three channels have near-identical sponsor portfolios.

**Build.** video_ad_segments.segments (sponsor kind) + analysis_llm_video.description.sponsors + video_descriptions URL domains → normalise sponsor names via brands.ts → bipartite graph with channels → FA2 → render.

**Risks.** Fewer than 1,000 nodes is thin for a poster; add the affiliate URLs as small nodes (see Links-Karte) or accept a smaller poster. Sponsor detection has only 785 ad-segment rows, so also use `analysis_video.sponsorSamples` (12,711 videos) with a regex on "gesponsert/Sponsor/Werbung".

**Effort.** M.

---

## 7. Links-Karte

**Pitch.** Every link ever put in a description: the Amazon spine, the GitHub canon, and each channel's own shop corner.

**Node.** One URL target, normalised: domain + path for GitHub/docs/shops, ASIN for Amazon, domain only for social. Estimated 10,000–30,000.

**Edge.** Two links appear in the same description. Weight = number of descriptions, Jaccard-normalised. Keep top 15 per node; drop the per-channel boilerplate (links present in > 60 % of one channel's descriptions become a single "Kanal-Standardlinks" node).

**Size.** Number of distinct channels linking it.

**Colour.** Link class: Amazon/Affiliate, Shop-Direkt, GitHub/Docs, Social, Eigene Domain, Sonstiges.

**Label.** Short form (repo name, product name from the URL slug or ASIN title if captured); zoomed out only nodes on ≥ 4 channels.

**Reveals.** (a) A set of GitHub repos (HACS integrations, ESPHome projects) shared by many channels: the de-facto canon. (b) Amazon ASINs cluster by kit ("Zigbee-Stick + Hub + Steckdosen" bundles), revealing what channels sell together. (c) Some channels link only their own shop and no external docs.

**Build.** video_descriptions.description → regex URLs → unwrap shortlinks by rule (amzn.to stays as its own node) → classify by domain → co-occurrence per description → Jaccard → backbone → Louvain within classes → FA2.

**Risks.** Boilerplate footers create cliques per channel; fix with the > 60 % boilerplate collapse above. Amazon links without ASIN text are unlabeled dots; mark them with the channel colour instead.

**Effort.** M.

---

## 8. Fragen-Karte

**Pitch.** Every question the audience keeps asking, grouped; you find your own question and see whether anyone ever answered it.

**Node.** One question cluster: comments with a "?" and howToQuestion/productInquiry intent, embedded and merged into clusters (HDBSCAN on embeddings). About 5,000–15,000 clusters from ~150,000 question comments.

**Edge.** Embedding kNN between cluster medoids, k = 8, mutual only.

**Size.** Number of comments in the cluster × number of channels where it was asked.

**Colour.** Answer status: answered by the creator (reply with author_is_creator), answered by someone else, unanswered. Alternative: Louvain topic.

**Label.** Medoid question, shortened to 8 words; zoomed out only clusters asked on ≥ 5 channels.

**Reveals.** (a) A short list of questions asked on nearly every channel ("Läuft das ohne Cloud?", "Welcher Zigbee-Stick?", "Geht das auch mit Homematic?"). (b) Unanswered clusters are concentrated in energy/PV topics. (c) Creators answer product questions more often than how-to questions.

**Build.** comments where text contains "?" → embed (multilingual MiniLM) → HDBSCAN (min_cluster_size 5) → medoid + counts → kNN graph → FA2 → answer status from replies via split_part(id,'.',1).

**Risks.** "Danke, welche Kamera?" style two-part comments pollute clusters; fix by splitting sentences and embedding only the question sentence. Reply coverage is partial; colour "unanswered" only where replies were fetched.

**Effort.** L.

---

## 9. Phrasen-Karte

**Pitch.** Each creator's idiolect as an island, and the shared YouTube-Deutsch core in the middle ("lasst gerne ein Abo da", "Link in der Beschreibung").

**Node.** One recurring phrase (3- and 4-grams from analysis_video.topTrigrams/topQuadgrams, plus creatorStyle.catchphrases, plus opener/closer strings). 5,000–15,000 after filtering to phrases used in ≥ 5 videos.

**Edge.** Two phrases used by the same channel, weighted by min(video counts) and normalised by channel activity; plus co-occurrence in the same video. Prune to top 15 per node.

**Size.** Number of videos using it.

**Colour.** Ownership: the channel that accounts for ≥ 70 % of its uses; grey-blue for shared phrases (no channel above 40 %).

**Label.** The phrase; zoomed out only phrases used in ≥ 50 videos.

**Reveals.** (a) Openers and closers are the most channel-specific phrases; the middle of the video is shared vocabulary. (b) A few phrases migrated from one channel to others over time (visible when combined with first-use date). (c) The shared core is almost entirely calls to action.

**Build.** analysis_video.data → explode phrases → count per channel and video → ownership share → channel–phrase bipartite → project to phrase–phrase → FA2 → render.

**Risks.** Auto-caption noise phrases ("äh also ich") dominate; fix with the fillers list from analysis_video.topFillers as a stoplist and a minimum of 3 content tokens.

**Effort.** S.

---

## 10. Werbeskript-Karte

**Pitch.** The language of the ad reads only: for each sponsor, the same briefing sentences come out of ten different mouths.

**Node.** One 4-gram spoken inside a sponsor segment (video_ad_segments sponsor/selfpromo spans cut from transcripts.segments; fallback: analysis_video.sponsorSamples). About 3,000–8,000.

**Edge.** Spoken in the same ad read. Weight = number of ad reads, Jaccard. Top 20 per node.

**Size.** Number of distinct channels that say it.

**Colour.** Sponsor brand (top 12 brands, rest grey).

**Label.** The 4-gram; zoomed out only those said on ≥ 3 channels.

**Reveals.** (a) Some sponsors have verbatim scripts: the same 4-grams appear on 5+ channels. (b) Others are free-form and their nodes scatter. (c) Self-promo (own shop, Patreon) has its own dialect separate from paid ads.

**Build.** video_ad_segments.segments → time spans → slice transcripts.segments by start/end → 4-grams → per-sponsor and per-channel counts → co-occurrence → FA2 → render.

**Risks.** Only 785 videos have ad segments; extend with `analysis_video.sponsorSamples` (start,text pairs on 12,711 videos) and with descriptions' sponsor lines. Ad-segment sponsor names need brands.ts normalisation.

**Effort.** M.

---

## 11. Replay-Karte

**Pitch.** Words coloured by whether the moment they are spoken gets rewatched or skipped: "Preis" glows, the sponsor read is a cold hole.

**Node.** One word, vocabulary from transcripts of the 1,988 videos with a heatmap (~3,000 words after a min-frequency cut).

**Edge.** Co-occurrence within the same 30-second transcript window across those videos, Jaccard, top 20 per node.

**Size.** Occurrences (log).

**Colour.** Diverging scale on the word's mean heatmap intensity, z-scored per video (each word inherits the "most replayed" value at its timestamp). Blue = skipped, red = replayed.

**Label.** Word; zoomed out only the 150 most replayed and 150 most skipped.

**Reveals.** (a) Replayed words are prices, model numbers, "Code", "Fazit", "Ergebnis". (b) Skipped words are ad-read vocabulary and "Unboxing/Verpackung". (c) Words at position 0–5 % of a video are always "replayed" because of the intro; hence the per-video z-score.

**Build.** video_heatmap.markers (interpolate intensity over time) × transcripts.segments (word, t) → per-word mean z-intensity → co-occurrence in 30 s windows → FA2 → colour by intensity, group hulls from Louvain for orientation.

**Risks.** Position bias (intros and endings dominate); fix by regressing out the video's mean curve by relative position before averaging. Only ~2,000 videos, so words with < 30 occurrences are noise; drop them.

**Effort.** M.

---

## 12. Tausch-Karte

**Pitch.** The clickbait thesaurus: what creators swap for what when they A/B-test titles ("Test" ↔ "Review", "krass" ↔ "unfassbar", "?" ↔ "!").

**Node.** One title token (or punctuation mark) that took part in a substitution. About 1,500–3,000.

**Edge.** Token A in one variant was replaced by token B in the sibling variant of the same video (video_variants → video_titles, diff of token multisets per pair). Weight = number of videos with that swap. Direction = A → B when B is the variant last seen (the survivor). Keep all edges with weight ≥ 2 plus each node's top 5.

**Size.** Number of swaps the token took part in.

**Colour.** Survivor rate: green if it wins most swaps, red if it usually loses, grey if balanced. Alternative: Louvain "synonym families".

**Label.** The token; zoomed out tokens with ≥ 5 swaps.

**Reveals.** (a) Emotional intensifiers form one dense synonym family. (b) Question marks lose to exclamation marks more often than not (verifiable count). (c) Brand names are rarely swapped; the swaps are almost entirely adjectives and punctuation.

**Build.** video_variants join video_titles → pairs of titles per video → token diff (added, removed) → all (removed × added) pairs when ≤ 3 tokens changed → aggregate → survivor from last_seen_at → networkx → FA2.

**Risks.** Multi-word swaps produce spurious cross pairs; restrict to variant pairs that differ in ≤ 3 tokens. Sample is small (8,534 variants); the map may be under 1,000 nodes, which is fine for a smaller poster.

**Effort.** S.

---

## 13. Stämme-Karte

**Pitch.** "Find yourself" by what you talk about: 50,000 commenters placed between the brands they mention, forming Home-Assistant, Homematic, Apple-Home and PV tribes.

**Node.** Commenters who mention ≥ 2 distinct lexicon brands (~40,000–60,000) plus the brands themselves (~300, drawn big).

**Edge.** Commenter → brand, weight = number of comments mentioning it (log). Brand–brand edges from co-mention inside one comment (thin, for structure). Commenters keep all their brand edges; nothing else.

**Size.** Commenters: total comments (log, small). Brands: distinct commenters.

**Colour.** Commenter: the tribe = the Louvain community of their strongest brands; brands the same.

**Label.** Brands always; commenters only when zoomed in (author_name).

**Reveals.** (a) Two clearly separated tribes around Home Assistant and Homematic with few people mentioning both. (b) A PV/Balkonkraftwerk tribe that is only loosely connected to the smart-home core. (c) "Fanboy" nodes: commenters who mention one brand 50+ times sit glued to it.

**Build.** comments.text → brands.ts alias match → commenter × brand counts → bipartite networkx → FA2 (brands with high mass) → Louvain on the brand projection for colour → render.

**Risks.** Home Assistant is mentioned by everyone and becomes a gravity well; fix with TF-IDF weighting per commenter (down-weight ubiquitous brands). Privacy: same rule as the existing commenter map (public names, no ids on the poster).

**Effort.** M.

---

## 14. Glocken-Karte

**Pitch.** The notification squads: the people who are always in the first minutes of a new video, and which squads overlap between channels.

**Node.** One commenter who appeared among the first 15 comments of ≥ 3 videos (~5,000–15,000), plus the 47 channels as anchors.

**Edge.** Both were in the first 15 of the same video (weight = count); commenter → channel weight = number of early appearances. Prune commenter–commenter edges to weight ≥ 2.

**Size.** Number of early appearances.

**Colour.** Channel of most early appearances; multi-channel squad members (≥ 3 channels) in a highlight colour.

**Label.** Channels always; commenters with ≥ 10 early appearances.

**Reveals.** (a) Each channel has a stable core of ~20 early commenters. (b) A few dozen people are early on 5+ channels (they sit between the anchors). (c) Squads of channels that upload at the same time of day overlap more.

**Build.** comments.first_seen_at, published_time_text ("vor X Minuten") and rank_snapshot → early = first observation within 30 min of videos.published_at or rank ≤ 15 at first snapshot → co-membership edges → FA2 with channels pinned on a circle → render.

**Risks.** Polling cadence (5 min for hot videos only) defines "early"; state the rule. If squads are tiny the map is sparse; lower to first 30 comments.

**Effort.** S.

---

## 15. Namen-Karte (strange)

**Pitch.** What smart-home commenters call themselves: the "Elektro-", "Technik-", "Papa" and birth-year clusters of 100,000 display names.

**Node.** One name token (split on case, digits, punctuation: "TechPapa1983" → tech, papa, 1983). About 5,000–10,000 tokens used by ≥ 3 accounts.

**Edge.** Co-occur in the same display name. Weight = accounts, Jaccard. Top 10 per node.

**Size.** Number of accounts using the token.

**Colour.** Louvain; expect groups: technology words, first names, years, gamer-tags, English words.

**Label.** The token; zoomed out tokens on ≥ 30 accounts.

**Reveals.** (a) Birth-year tokens peak in 1975–1990. (b) "Elektro/Technik/Smart/Home" compounds are a dense family; "Papa/Opa" attach to it more than "Mama". (c) Random-string names (YouTube defaults) form a separate grey mass.

**Build.** comments distinct author_channel_id, author_name → tokenize → co-occurrence → Jaccard → Louvain → FA2 → render.

**Risks.** Auto-generated "@user-abc123" names swamp the graph; drop tokens that look like hashes. Privacy: tokens only, never a full name on the poster.

**Effort.** S.

---

## 16. Zahlen-Karte (strange)

**Pitch.** The scene's number line as a network: watts, euros, gigahertz and volt, with "600 Watt" and "800 Watt" as the twin suns of 2024.

**Node.** One number-with-unit spoken in transcripts ("30 Euro", "800 Watt", "2,4 GHz", "24 Volt", "5 Prozent"). About 1,500–4,000 after normalisation and a min-frequency cut.

**Edge.** Co-occur within the same 60-second window; PMI; top 12 per node.

**Size.** Occurrences × distinct channels.

**Colour.** Unit (Euro, Watt/kWh, Volt/Ampere, GHz/MHz, Meter/cm, Prozent, Zeit).

**Label.** The number with unit; zoomed out the 200 most common.

**Reveals.** (a) The price ladder: "20 Euro", "30 Euro", "50 Euro", "100 Euro" form a chain with clear gaps. (b) "800 Watt" connects to PV words, "2,4 GHz" to WLAN failure words. (c) Round numbers dominate; odd prices ("29,99") occur mostly in ad reads (cross-check with ad segments).

**Build.** transcripts.segments → regex numbers + unit → normalise ("2,4 Gigahertz" → 2.4 GHz) → windows → PMI → FA2 → render.

**Risks.** Auto-captions mangle numbers ("zwei vier gigahertz"); add a spoken-number normaliser. Node count may be small; keep it as a companion poster.

**Effort.** S.

---

## 17. Fugen-Karte (strange)

**Pitch.** German compounds pulled apart: "Balkonkraftwerk", "Rollladensteuerung", "Zigbee-Koordinator" as chains of building blocks, showing which morphemes the scene builds with.

**Node.** One compound part (after compound splitting) plus the compounds themselves as small nodes. About 3,000 parts + 15,000 compounds.

**Edge.** Part → compound containing it. Weight = frequency. Parts additionally linked when they appear adjacent in a compound. Compounds keep only their part edges.

**Size.** Parts: number of distinct compounds; compounds: document frequency.

**Colour.** Parts by Louvain over the part–part adjacency graph; compounds inherit the head noun's colour.

**Label.** Parts always (zoomed out only those in ≥ 20 compounds); compounds zoomed in.

**Reveals.** (a) A few productive heads ("-steuerung", "-anlage", "-sensor", "-schalter") anchor the map. (b) English loan parts ("Smart-", "Cloud-", "Update-") attach to German heads in one region. (c) Longest compounds (analysis_video.longestWords) sit on the outer rim, each unique to one video.

**Build.** analysis_video.longestWords + transcript vocabulary → compound split (CharSplit or german-compound-splitter) → bipartite part–compound → FA2 → render.

**Risks.** Compound splitter errors ("Zigbee" → "Zig|bee"); protect lexicon brands from splitting. Compound nodes are numerous and faint; render them at minimum radius, or drop compounds and keep only the part–part adjacency graph.

**Effort.** M.

---

## Top 3 to build first

1. **Produkte-Karte (1)**: the audience knows every node, the lexicon exists, and it is the same pipeline as the Wörter-Karte with a different tokenizer.
2. **Tausch-Karte (12)**: small, cheap, nothing like it exists anywhere, and it gives a hacker audience a laugh with a verifiable claim per edge.
3. **Thumbnail-Karte (5)**: the visual centrepiece for a room; the tiler already exists and 19k images is exactly the right scale.

**Combine:** Produkte-Karte (1) + Stämme-Karte (13) into one map: brands laid out by creator co-mention, commenters dropped in by what they mention. The gap between where creators put a brand and where the audience puts it becomes visible as displacement.
