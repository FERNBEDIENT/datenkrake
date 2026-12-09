# Prompt: more maps like the Wörter-Karte

Paste everything below the line into a fresh LLM session.

---

You are helping me invent new "maps" for a data project. Read the context, then propose ideas in the exact output format at the end.

## What I already built (the reference)

A Spiegel-Mining-style **Wörter-Karte** (word map) of the German smart-home YouTube scene, rendered as a 27000 px poster and served as a zoomable tile map (OpenSeadragon). It works like this:

- **Node** = a word that occurs in enough video titles, transcripts and comments.
- **Edge** = the two words occur in the same document (title, transcript or comment), weighted by Jaccard overlap of their document sets; only each word's strongest 28 links are kept (backbone).
- **Node size** = sqrt(document frequency × weighted degree). Label size follows node size.
- **Colour** = Louvain community (about 15 topic groups: Zigbee/Shelly/Hue devices, Home Assistant itself, Linux/server, Strom/PV/Akku, Saugroboter, review talk, ...).
- **Layout** = ForceAtlas2 (LinLog) then a label-adjust pass so no dot or label overlaps another.
- **Look** = white background, small coloured dots, big lowercase labels, thousands of thin curved translucent edges coloured like their source node. Large hub words read from across the room, the tail only when you zoom in.

It is one picture that shows the whole vocabulary of a scene, its topic clusters and how they bridge. I want more maps with the same qualities: one poster, thousands of nodes, real structure you can read at every zoom level, labels on the nodes, colour = group, size = importance, edges = a real relation.

## The data I have (Postgres, snapshot 2026-09-12)

About 47 German smart-home / tech YouTube channels, tracked since spring 2026 with 5-minute polling for new videos.

| table | rows | what it holds |
|---|---|---|
| channels | 47 | channel metadata, subscriber counts |
| videos | 22,410 | every video incl. shorts and ended livestreams, publish time, duration |
| video_stats | 3.8 M | views / likes / comments per video over time (5-min to daily cadence) |
| channel_stats | 1.0 M | subscriber and view totals over time |
| video_titles | 23,413 | title history incl. A/B title tests |
| video_variants | 8,534 | title + thumbnail A/B bundles YouTube rotated per video |
| thumbnails, thumbnail_features | 23,599 / 19,379 | stored thumbnails; perceptual hash, colour, face/text features |
| transcripts | 22,407 | auto-caption transcripts with timestamps |
| comments | 802,502 | text, author, like count, reply structure, timestamps |
| comments_meta | 22,410 | per-video comment totals |
| video_heatmap | 1,988 | YouTube "most replayed" curves |
| video_storyboard | 1,354 | storyboard frame strips (visual timeline) |
| video_ad_segments | 785 | sponsor / self-promo segments (SponsorBlock + transcript) |
| video_music | 253 | detected music |
| channel_posts | 437 | community-tab posts |
| analysis_llm_video | 890 | Claude summaries: topic, products, sponsor, tone per video |
| analysis_llm_sponsor | 201 | sponsor deals extracted by an LLM |
| analysis_comments_video / _channel | 2,004 / 47 | comment sentiment / theme aggregates |
| analysis_network | 147 | cached graphs (see below) |

A curated brand lexicon (Home Assistant, Shelly, Philips Hue, Zigbee, Matter, KNX, Roborock, ...) with aliases exists. A commenter's name and channel id are stable across channels, so the same person can be found commenting on many channels.

## Maps that already exist (do not propose these again)

- Word co-occurrence map (the reference above).
- Channel network: channels linked by shared commenters.
- Commenter map: 100k+ commenters placed by which channels they comment on ("find yourself").
- Per-channel brand map and per-channel transcript-term map.
- Per-channel thumbnail similarity map (perceptual hash).

## What I want from you

Propose **12 to 20 new maps**. Go wide first (people, products, time, visuals, money, behaviour, language) and then include a few deliberately strange ones. Every idea must be computable from the tables above with standard tooling (SQL, Python, networkx, Louvain, ForceAtlas2, maybe embeddings). Prefer maps that reveal something a table or a bar chart cannot. Prefer maps with 500 to 50,000 nodes. Think about what the audience (German smart-home YouTube viewers and creators, at a hacker conference) would enjoy finding themselves or their favourite products in.

For each idea give exactly these fields:

1. **Name** (German, short, in the style of "Wörter-Karte").
2. **One-sentence pitch**: what you see when you step back from the poster.
3. **Node**: what one dot is, and roughly how many there are.
4. **Edge**: the relation between two dots, how it is weighted, and how to prune it so the map is not a hairball.
5. **Size**: what makes a dot big.
6. **Colour**: what the groups are (community detection, or a real attribute like channel, year, product category).
7. **Label**: what text sits on the dot, and which dots get labels when zoomed out.
8. **What it reveals**: the two or three concrete findings you would expect, phrased as claims someone could verify.
9. **Build sketch**: the SQL / processing steps in 3 to 6 lines. Name the tables.
10. **Risks**: why it might turn into mush, and the knob that fixes it.
11. **Effort**: S / M / L.

Rules:
- No maps that are just a scatter plot with two numeric axes; the position must come from relations (force layout) or from a meaningful embedding.
- Do not repeat the existing maps with a different filter.
- German labels are fine; write the rest in English.
- Do not pad. If an idea is weak, drop it rather than fill the field with generic text.
- After the list, add a short section **"Top 3 to build first"** with one line each on why, and one line on which two ideas would combine into a single richer map.

## Seeds to react to (extend, twist or reject them)

- Products as nodes, linked when mentioned in the same video; size = how many channels mention them; colour = category. Would show which ecosystems live together.
- Commenters as nodes, linked when they reply to each other; colour = the channel where they are most active. Would show if there is one community or many.
- Videos as nodes, linked by transcript similarity (embeddings); colour = channel. Would show which channels copy each other's topics.
- Time as structure: words as nodes, positioned by first-appearance month, linked by co-occurrence, so the map reads left to right as a history of the scene.
- Thumbnails as nodes across all channels, linked by perceptual-hash similarity; the dot is the thumbnail itself.
- Sponsors as nodes, linked to the channels and products they appear with.
