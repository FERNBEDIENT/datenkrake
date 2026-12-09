# K network: candidates

All numbers from `analysis_network` (generated 2026-10-18 21:06 to 21:42 UTC) and the tables named, snapshot 2026-10-18 22:08 UTC. Channel-graph numbers count commenters in the comments we collected, not YouTube's counters. Run any file from the repo root with `.venv-analysis/Scripts/python.exe analysis/funfacts-2026-10-18/K-network/run_sql.py <prefix>`.

### The biggest channel has the most isolated audience
- fact: Tipps, Tests & News has the most subscribers of all 47 channels (437,000) but at most 4.3 % of its 5,439 commenters also commented on any single other channel (c't 3003, 232 people), the lowest share of all; at the other end, 60.5 % of T-Flow Smart Home's commenters also commented at simon42; it also has only 1.2 % commenters per subscriber and 4.9 comments per video, against 235 at c't 3003.
- de: Tipps, Tests & News ist mit 437.000 Abonnenten der größte Kanal im Datensatz, aber von seinen Kommentierenden tauchen höchstens 4,3 % bei irgendeinem anderen Kanal wieder auf.
- number: 4.3 % (232 / 5,439); 60.5 % (838 / 1,384) for T-Flow Smart Home at simon42; 0.0124 commenters per subscriber; 4.9 comments per video | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes + edges) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Comment coverage is uneven per channel (908 of 2,301 Tipps videos have any collected comment); the share is about the people we saw commenting, and a news-style audience that comments rarely will look isolated for that reason alone.
- verdict: 

### The most common noun in the transcripts is a caption tag
- fact: The most frequent capitalized term across all transcripts is "Musik" (4,254 videos), because YouTube's auto captions write "[Musik]": the tag appears in 3,901 of 13,321 transcripts (10,810 segments), while the word is spoken outside the tag in only 605 videos.
- de: Das häufigste Hauptwort in allen Transkripten ist „Musik“, aber nur, weil die automatischen Untertitel in 3.901 Videos „[Musik]“ einblenden, gesprochen wird das Wort nur in 605.
- number: 4,254 videos with term "Musik"; 3,901 with "[Musik]"; 605 with spoken "Musik" | n: 13,321 transcripts | window: all
- source: analysis_network (scope transcript_terms), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/12_transcript_term_musik.sql | figure: none
- score: surprise 2 concreteness 2 robustness 2 tellability 2 visual 0 = 8
- caveat: "Spoken" is a regex for "Musik" as a standalone word outside brackets; compounds like "Musikstreaming" are not counted, and 12,711 of the transcripts are ASR anyway.
- verdict: 

### Steuer dein Leben is the closest audience neighbour of nine channels
- fact: Measured by jaccard overlap of commenters, Steuer dein Leben (38,500 subscribers) is the nearest neighbour of 9 of the 47 channels, more than any other channel (next: T-Flow Smart Home with 4), although the three biggest channels each have about seven to eleven times its subscribers; only 6 of the 47 nearest-neighbour relations are mutual.
- de: Für neun der 47 Kanäle ist Steuer dein Leben der Kanal mit dem ähnlichsten Kommentar-Publikum, obwohl er nur 38.500 Abonnenten hat.
- number: 9 of 47; next best 4; 6 mutual pairs | n: 47 channels, 1,019 edges | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, edges.jaccard) | sql: analysis/funfacts-2026-10-18/K-network/sql/01_steuer_dein_leben_hub.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: Jaccard rewards channels of similar commenter count; by raw shared commenters the partner is almost always one of the big three instead (Spiel und Zeug 21 times, simon42 16, c't 3003 7, see sql/02). Steuer dein Leben and most of the nine were onboarded on 2026-05-25, so part of the overlap may be fetch timing.
- verdict: 

### Every fifth collected comment is from the creator
- fact: 182,916 of the 824,675 comments we collected (22.2 %) were written by the channel's own creator; at Smartzeug (46.8 %) and WeLoveTech (46.5 %, 21,361 comments) it is almost every second comment, at c't 3003 only 2.9 %.
- de: Fast jeder fünfte Kommentar, den wir gesammelt haben, kommt vom Kanal selbst, bei Smartzeug und WeLoveTech sogar fast jeder zweite.
- number: 22.2 % corpus; 46.8 % Smartzeug; 46.5 % WeLoveTech; 2.9 % c't 3003 | n: 824,675 comments, 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_comments_channel (data.creatorReplies, data.totalComments) | sql: analysis/funfacts-2026-10-18/K-network/sql/13_creator_comment_share.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 1 = 8
- caveat: creatorReplies counts comments flagged author_is_creator by YouTube, replies included; if our fetch caught replies more completely on some channels, their share is inflated. Also overlaps with the comments theme; check for duplicates.
- verdict: 

### On the word map, balcony solar is a bigger topic than Home Assistant
- fact: The largest of the 45 communities on the keyword map is "PV · DELTA · PowerStream" (balcony solar, EcoFlow, Wechselrichter) with 99 words, ahead of "Home Assistant · Assistant · Home" with 93, although "Home Assistant" itself appears in 25,010 documents and "PV" in 4,438.
- de: Auf unserer Wörter-Karte ist das größte Themengebiet nicht Home Assistant, sondern Balkonkraftwerk und Speicher, mit 99 Wörtern gegen 93.
- number: 99 vs 93 words; 25,010 vs 4,438 documents | n: 1,649 words, 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cohorts, terms, n) | sql: analysis/funfacts-2026-10-18/K-network/sql/04_keyword_largest_community.sql | figure: none
- score: surprise 2 concreteness 2 robustness 0 tellability 2 visual 1 = 7
- caveat: Community sizes come from Louvain at resolution 4 on a pruned backbone; a margin of 6 words can flip on the next rebuild. It says how many distinct words the topic has, not how often it is talked about.
- verdict: 

### The most connected word on the map is "Unterseite"
- fact: On the keyword map the word with the most neighbours is "Unterseite" (183 neighbours, spread over 27 communities), followed by "wähle" (166) and "Lieferumfang" (149); unboxing and click-instruction words tie the topics together, not brand names.
- de: Das am besten vernetzte Wort auf unserer Wörter-Karte ist „Unterseite“, mit 183 Nachbarn, noch vor jedem Markennamen.
- number: 183 neighbours; 905 documents | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, es/et) | sql: analysis/funfacts-2026-10-18/K-network/sql/05_keyword_degree.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Degree is on the stored backbone (each word keeps its strongest 28 edges, and others may link to it); why these words connect so widely is not measured here.
- verdict: 

### The tightest word pair is one robot vacuum
- fact: Apart from "Assistant" + "Home Assistant", the strongest edge on the keyword map is "OZMO" + "950" (jaccard 0.47), the Ecovacs Deebot OZMO 950, ahead of "Herzlichen Glückwunsch" (0.30) and "Raspberry Pi" (0.27); 18 of the 25 canonical titles naming OZMO are SmarthomeAssistent's.
- de: Das engste Wortpaar auf der ganzen Karte ist kein Fachbegriff, sondern ein Saugroboter: „OZMO“ und „950“ stehen fast immer zusammen.
- number: jaccard 0.47 (ew 47); next non-trivial 0.30 | n: 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords, ew), video_titles | sql: analysis/funfacts-2026-10-18/K-network/sql/06_keyword_strongest_edges.sql | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 2 visual 0 = 7
- caveat: Documents include comments, so the pair is driven by comment threads under a few SmarthomeAssistent videos as much as by titles.
- verdict: 

### 94 % of all channel pairs share a commenter
- fact: 1,019 of the 1,081 possible channel pairs (94.3 %) share at least one commenter; without the two channels with the fewest collected commenters (SmartHütte 2, FERNBEDIENT 23) it is 981 of 990 (99.1 %).
- de: Von allen möglichen Kanal-Paaren teilen sich 94 % mindestens einen Kommentierenden, ohne die zwei kleinsten Kanäle sind es sogar 99 %.
- number: 94.3 %; 99.1 % | n: 47 channels, 1,081 pairs | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels) | sql: analysis/funfacts-2026-10-18/K-network/sql/03_pairs_connected.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 2 visual 0 = 7
- caveat: One shared commenter is a low bar; a creator commenting on a colleague's channel counts too.
- verdict: 

### The map's smallest topic is "positiv überrascht"
- fact: The three smallest communities on the keyword map have two words each: "Positiv / überrascht", "technisch / Optisch" and "schwer / fällt"; all three are review phrases from comments and speech, not products.
- de: Das kleinste Themengebiet auf unserer Wörter-Karte besteht aus genau zwei Wörtern: „positiv überrascht“.
- number: 2 words each (3 communities) | n: 45 communities | window: map generated 2026-10-18
- source: analysis_network (scope keywords, cl, terms) | sql: analysis/funfacts-2026-10-18/K-network/sql/07_keyword_smallest_communities.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: Three-way tie at 2 words; picking "positiv überrascht" is a choice. The map is one connected component, so these are communities, not islands.
- verdict: 

### Intel and Reolink: on 20 channel maps, never together
- fact: Intel and Reolink are both nodes on 20 channels' brand maps but are never linked on any of them; across all transcripts Intel is named in 261 videos and Reolink in 195, together in only 2.
- de: Intel und Reolink kommen bei 20 Kanälen vor, aber praktisch nie im selben Video, von über 450 Videos nennen nur zwei beide.
- number: 20 maps, 0 edges; 261 / 195 / 2 videos | n: 47 brand maps, 13,321 transcripts | window: all
- source: analysis_network (scope brands:<channel>), transcript_segments | sql: analysis/funfacts-2026-10-18/K-network/sql/11_brand_never_together.sql | figure: none
- score: surprise 1 concreteness 2 robustness 2 tellability 1 visual 0 = 6
- caveat: A brand-map edge needs 2 co-mentioning videos of the same channel; the two are probably unrelated product worlds (processors vs cameras) rather than rivals, which makes this weaker than it sounds; I did not check what the Intel mentions are about.
- verdict: 

### Home Assistant is on 44 of 47 brand maps (from the audit, refreshed)
- fact: Home Assistant is a node on 44 of the 47 per-channel brand maps (missing only at TechLicious, FERNBEDIENT and SmarterAtHome) and is the most connected brand on 29 of the 46 maps that have edges; next is Alexa with 6.
- de: Home Assistant taucht auf 44 von 47 Marken-Karten auf und ist bei 29 Kanälen die Marke, um die sich alles dreht.
- number: 44 / 47; 29 / 46 | n: 47 brand maps | window: all transcripts
- source: analysis_network (scope brands:<channel>) | sql: analysis/funfacts-2026-10-18/K-network/sql/09_brand_maps.sql, analysis/funfacts-2026-10-18/K-network/sql/10_brand_most_central.sql | figure: none
- score: surprise 0 concreteness 2 robustness 2 tellability 2 visual 0 = 6
- caveat: Known direction (Home Assistant dominance is an audit finding); the brand lexicon is curated, so brands outside it cannot compete.
- verdict: 

### The bridge word is "HA", not "Home Assistant"
- fact: On the keyword map the word with the highest betweenness (the best bridge between topic groups) is the abbreviation "HA" (0.050, 93 neighbours in 17 communities), while the full name "Home Assistant" ranks only 72nd (0.007).
- de: Die wichtigste Brücke zwischen den Themen auf unserer Wörter-Karte ist die Abkürzung „HA“, der ausgeschriebene Name Home Assistant landet erst auf Platz 72.
- number: 0.0496 vs 0.007; rank 1 vs 72 | n: 1,649 words, 12,704 edges | window: map generated 2026-10-18
- source: analysis_network (scope keywords) | sql: analysis/funfacts-2026-10-18/K-network/sql/08_keyword_bridge.py | figure: none
- score: surprise 2 concreteness 2 robustness 1 tellability 1 visual 0 = 6
- caveat: Unweighted betweenness on the pruned backbone; "Home Assistant" is a curated brand node merged from aliases, "HA" is a plain token, so the two are built differently.
- verdict: 

### appgefahren has a commenter for every third subscriber
- fact: appgefahren has 6,188 distinct commenters in our data against 17,000 subscribers (0.36 per subscriber), the highest ratio of all channels; Tipps, Tests & News and Smart Dome are lowest at 0.012.
- de: Bei appgefahren kommt auf jeden dritten Abonnenten ein Mensch, der schon mal kommentiert hat, bei Tipps, Tests & News nur auf jeden achtzigsten.
- number: 0.364; 0.0124 | n: 47 channels | window: all collected comments up to 2026-10-18
- source: analysis_network (scope channels, nodes.commenters, nodes.subscribers) | sql: analysis/funfacts-2026-10-18/K-network/sql/02_share_of_commenters_elsewhere.sql | figure: none
- score: surprise 1 concreteness 2 robustness 1 tellability 2 visual 0 = 6
- caveat: appgefahren has 2,032 videos going back to 2010, so commenters accumulate over 16 years while subscribers are today's count (display-rounded); coverage differs by channel.
- verdict: 

## Superlatives

| what | value | video/channel id | title | sql file |
|---|---|---|---|---|
| Largest shared audience (shared commenters) | 6,192 (jaccard 0.065) | UC1t9VFj-O6YUDPQxaVg-NkQ + UCM1jNA8DM90LE4ywxBe8RmA | c't 3003 + Spiel und Zeug | sql/15_channel_superlatives.sql |
| Highest jaccard (tie, 0.0001 apart) | 0.117435 / 0.117327 | see sql | smarterkram \| Olli + T-Flow Smart Home / Steuer dein Leben + simon42 | sql/15_channel_superlatives.sql |
| Largest pair with no shared commenter (by smaller side) | 0 shared, 3,567 and 386 commenters | see sql | SmartHomeFox + Niels Maseberg | sql/15_channel_superlatives.sql |
| Channel pairs with no shared commenter | 62 of 1,081 | | | sql/03_pairs_connected.sql |
| Fewest connections | 7 of 46 (2 commenters) | see sql | SmartHütte | sql/15_channel_superlatives.sql |
| Most connections | 46 of 46, seven-way tie | | Spiel und Zeug, c't 3003, SmarthomeAssistent, simon42, haus:automation, Jan Pörtner, Tristans Smartes Heim | sql/15_channel_superlatives.sql |
| Highest share of own commenters at one other channel | 60.5 % (838 / 1,384 at simon42) | | T-Flow Smart Home | sql/02_share_of_commenters_elsewhere.sql |
| Most comments per video (collected) | 235.4 | UC1t9VFj-O6YUDPQxaVg-NkQ | c't 3003 | sql/02_share_of_commenters_elsewhere.sql |
| Highest creator share of comments | 46.8 % (9,673 / 20,689) | | Smartzeug | sql/13_creator_comment_share.sql |
| Keyword map: strongest edge overall | jaccard 0.51 | | Assistant + Home Assistant | sql/06_keyword_strongest_edges.sql |
| Keyword map: word with most neighbours | 183 | | Unterseite | sql/05_keyword_degree.sql |
| Keyword map: largest community | 99 words | cohort 0 | PV · DELTA · PowerStream | sql/04_keyword_largest_community.sql |
| Keyword map: smallest communities | 2 words (three-way tie) | cohorts 42, 43, 44 | schwer/fällt, technisch/Optisch, Positiv/überrascht | sql/07_keyword_smallest_communities.sql |
| Keyword map: top bridge (betweenness) | 0.0496 | | HA | sql/08_keyword_bridge.py |
| Brand in most channel maps | 44 of 47 | | Home Assistant | sql/09_brand_maps.sql |
| Channel with most brands on its map | 58 brands, 578 edges | see sql | simon42 | sql/16_brand_superlatives.sql |
| Channel with fewest brands | 2 brands, 0 edges | see sql | FERNBEDIENT | sql/16_brand_superlatives.sql |
| Strongest brand pair on any channel map | 111 videos | see sql | smartrev: Home Assistant + Matter | sql/16_brand_superlatives.sql |
| Most frequent transcript term | 4,254 videos | | Musik | sql/12_transcript_term_musik.sql |

## Notes

- Channel-graph communities (asked for in the brief, scored 5, so not a candidate): 6 Louvain communities of sizes 18, 14, 6, 5, 2, 2; modularity 0.067 on shared commenters, 0.093 on jaccard. Community 0 holds 9 of the 14 channels onboarded on 2026-05-25. Community 2 holds the big three (Spiel und Zeug, simon42, c't 3003) plus achNina, IT-ION and pixeledi (median 169,200 subscribers, against 14,700 and 26,100 in the two largest communities). The two near-pure livestream channels (Tech:Things 97 % live, Niels Maseberg 100 %) form their own pair, and so do the two latest, smallest additions (Richard Polzer, FERNBEDIENT, onboarded 2026-06-04 and 06-28). NMI vs onboarding wave 0.28, vs size tercile 0.16, vs dominant format 0.17: the communities follow onboarding wave and size, as in the audit. sql/14_channel_communities.sql; modularity and NMI: sql/14b_channel_communities_nmi.py.
- The channel graph counts the creator as a commenter too (analyze-network.ts selects distinct author_channel_id from comments), so shared commenters include creators commenting on each other's channels.
- Keyword map documents are canonical titles, transcripts and comments (not descriptions, despite OPEN_DATA.md). Keyword edge weight ew is jaccard × 100, rounded. The node field n is document frequency; size is weighted degree.
- Brand-map edges are full (not pruned): weight = videos of that channel whose transcript names both brands, minimum 2. transcript_terms edges are pruned to an 8-per-node backbone; keyword edges to 28 per node.
- Thumbnail graphs have no edges at all (PCA scatter), so the "densest thumbnail graph" question has no answer here; see dead_ends.md.
- SmartHütte (18 subscribers, 2 commenters) and FERNBEDIENT (103, 23) are too small for any ratio; FERNBEDIENT is the project's own channel.
- Shared commenters are a one-shot count over everything fetched; the comment fetch was sprint-like (audit §18), so all channel-graph facts should be told as "in the comments we collected".
