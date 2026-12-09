# Dead ends, theme K (network)

- Thumbnail graphs (`thumbnails:<channel>`): every one has 0 edges. The job (analyze-thumbnail-network.ts) writes a PCA scatter with 8 style clusters and no edges, so "densest / most self-similar graph" cannot be read from analysis_network. Not pursued with raw features (other theme).
- Channel with the most connections: a seven-way tie at 46 of 46 (Spiel und Zeug, c't 3003, SmarthomeAssistent, simon42, haus:automation, Jan Pörtner, Tristans Smartes Heim). No single winner. 22 more channels sit at 45 (sql/15).
- Highest jaccard pair: effectively a tie, smarterkram | Olli / T-Flow Smart Home 0.117435 vs Steuer dein Leben / simon42 0.117327. Not tellable as "the" pair without naming both.
- Symmetry of nearest neighbours: only 6 mutual pairs among 47 channels. True but dull on its own; folded into candidate "Steuer dein Leben hub".
- Channel communities: 6 Louvain communities, modularity 0.067 (weight) / 0.093 (jaccard), NMI against onboarding wave 0.28, size tercile 0.16, dominant format 0.17. Weak structure that tracks onboarding wave, as the audit said. Scored 5, kept in Notes only.
- Commenters per subscriber vs subscribers: Spearman −0.22, p = 0.13. No size effect to report.
- Comments per video vs subscribers: Spearman 0.62. Expected (bigger channel, more comments), not a fun fact.
- Brand pairs "always together": Home Assistant + ZHA linked on 16 of 16 maps where both appear, ESP32 + Home Assistant 22 of 23. Trivial, ZHA is a Home Assistant integration.
- transcript_terms per channel: the most frequent node is generic speech ("Kommentare" on 4 channels, "Seite" and "Problem" on 3 each); the term on the most channel maps is "vorteil"/"geräten" (40 of 47). Nothing tellable. Two channels' maps contain "assystem", an ASR mishearing of "Assistant"; too small.
- Keyword map most frequent node: "Videos" (31.223 documents), then "Home". Glue words, no story.
- Keyword map "islands": the map is one connected component (1.649 words, 12.704 edges), so there is no true island; "smallest island" is read as smallest community.
- SmartHütte has 2 commenters yet 7 edges. Explaining that would require looking at who those commenters are, which the brief forbids. Left alone.
- OPEN_DATA.md says the keyword map is built from titles and descriptions. The code (apps/worker/src/jobs/analyze-keyword-network.ts) uses canonical titles, transcripts and comments, and explicitly not descriptions. Not a fact, a doc bug.
