"""K160: per-channel brand maps (analysis_network scope brands:<channel>) of the visible channels:
which brand has the largest weighted degree on each map, and on how many maps Home Assistant is a node."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from matplotlib.ticker import MaxNLocator
from _bars import hbar, label
from chartstyle import db, save, fmt_num, COLORS, HIDDEN_SQL

con = db()
maps = f"(select split_part(scope,':',2) cid, data from analysis_network where scope like 'brands:%' and split_part(scope,':',2) not in {HIDDEN_SQL})"
pres = con.sql(f"""with b as {maps}, nodes as (select cid, x->>'$.id' brand from b, unnest(from_json(data->'$.nodes','["JSON"]')) t(x))
select brand, count(*) maps, (select count(*) from b) of_maps from nodes group by 1 order by 2 desc limit 5""").df()
print(pres.to_string())
df = con.sql(f"""with b as {maps},
e as (select cid, x->>'$.source' s, x->>'$.target' t, (x->>'$.weight')::INT w from b, unnest(from_json(data->'$.edges','["JSON"]')) u(x)),
wd as (select cid, brand, sum(w) w from (select cid, s brand, w from e union all select cid, t, w from e) group by all),
wd2 as (select *, max(w) over (partition by cid) mw from wd),
top as (select cid, min(brand) brand from wd2 where w = mw group by cid having count(*) = 1)  -- maps with a tie for first place are left out
select brand as title, count(*) maps_most_central, (select count(distinct cid) from e) maps_with_edges, (select count(*) from top) maps_without_tie from top group by 1 order by 2 desc, 1""").df()
print(df.to_string())
ha = df.iloc[0]

f, ax, pos = hbar(df, "maps_most_central", accent=[ha.title],
                  xlabel=f"Auf so vielen der {ha.maps_with_edges} Marken-Karten ist sie die Marke mit den meisten Verbindungen", xpad=1.45, h=6.75)
ax.xaxis.set_major_locator(MaxNLocator(integer=True))


def ann(f):
    label(ax, pos[ha.title], ha.maps_most_central, f"{fmt_num(ha.maps_most_central)} von {fmt_num(ha.maps_with_edges)}")


save(f, "K-network", "marken-zentrum", "Die Marke im Zentrum",
     f"Auf den Marken-Karten der einzelnen Kanäle: welche Marke die meisten gemeinsamen Erwähnungen mit anderen Marken hat. "
     f"{ha.title} auf {fmt_num(ha.maps_most_central)} von {fmt_num(ha.maps_with_edges)} Karten; Karten mit Gleichstand auf Platz eins sind nicht gezählt. Grundlage sind die Transkripte.",
     annotate=ann, data=df)
