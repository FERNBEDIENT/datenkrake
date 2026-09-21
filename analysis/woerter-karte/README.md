# Wörter-Karte

> Superseded for the web viewer: the site at woerter.datenkrake.gastspiel.rath.li is now built from
> `analysis/karten/` (ten maps behind one map switcher). This folder still renders the Wörter-Karte
> poster; its tiles are copied into `analysis/karten/site/woerter/`.

Spiegel-Mining-style poster of the Datenkrake keyword co-occurrence graph: every
word that appears in enough titles, transcripts and comments is a dot, two words
are linked when they occur in the same document, colour is the topic group.

    .venv-analysis/Scripts/python.exe analysis/woerter-karte/render_woerter_karte.py [scale]

`scale` is output pixels per layout pixel. Default 3 gives a 27000 x 27000 px
poster (about 10 minutes, several hundred MB per PNG); 1 gives 9000 px in about
three minutes. The poster is rasterised as scale x scale tiles and stitched, so
memory stays bounded regardless of the final size. Input is `data/keyword-graph-2026-09-12.json`, the
`keywords` row of `analysis_network` from the 2026-09-12 snapshot (the same JSON
`/netzwerk/woerter` renders). To refresh, export that row again and point `DATA`
at the new file.

## Output (`out/`)

| file | what |
|---|---|
| `woerter-karte.png` | 9000 x scale px square poster, white (27000 px at the default) |
| `woerter-karte-dunkel.png` | same map on dark |
| `woerter-karte-preview.png`, `-dunkel-preview.png` | 2000 px previews |
| `detail-*.png` | 1800 x 1200 layout px around the biggest word of the four largest groups, rendered at the same scale |
| `woerter-karte.gexf` | Gephi file with positions, sizes and colours baked in (open, done) |
| `gruppen.md` | the colour groups and their ten most important words |
| `knoten.csv` | one row per word: group, colour, x, y, radius, importance, documents |

Title, description and source are in the PNG metadata, not in the picture.

## How it is built

1. Isolated words are dropped (1 of 1679).
2. Groups: Louvain on the Jaccard-weighted graph, resolution 1.0, seed 7. Groups
   under 15 words are grey. Colours go to groups in order of size.
3. Importance = sqrt(document frequency x weighted degree). Pure degree promotes
   transcript filler ("unterseite", "weitermachen"); pure frequency promotes
   "selbst", "erst". The product puts home assistant, zigbee, shelly, linux,
   matter, strom at the top. Radius is linear in that score, 2.5..100 px, font size 8..160 px.
4. Layout: ForceAtlas2 (LinLog, gravity 1) for 400 iterations, starting from the
   positions stored in the JSON so the macro structure stays comparable to the
   dashboard map.
5. Label adjust: every word gets an axis-aligned box = union of its circle and its
   measured label (Segoe UI Semilight, 4 px padding). Overlapping boxes are pushed
   apart along the line between their centres, heavier boxes move less, until no
   pair overlaps. The script exits non-zero if any overlap remains.
6. Edges are quadratic curves, coloured like the source word (blended for cross-group
   links), opacity and width follow link strength.

Knobs are the constants at the top of the script (`CANVAS`, `R_MIN/R_MAX`,
`FS_MIN/FS_MAX`, `RESOLUTION`, `EDGE_BEND`, `PALETTE`).
