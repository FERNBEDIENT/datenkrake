# When each channel "found its topic": first title with a smart-home keyword, how many uploads
# came before it, and a sample of the earlier titles. Run from the repo root.
import duckdb, re
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("select c.title ch, v.channel_id, v.id, v.published_at, v.title from videos v join channels c on c.id=v.channel_id order by v.channel_id, v.published_at").df()
pat = re.compile(r"smart ?home|smarthome|home ?assistant|alexa|homematic|hue\b|zigbee|homekit|iobroker|openhab|fhem|loxone|knx|shelly|tasmota|esphome|google home|z-wave|matter\b|smartes heim|smart-home|hausautomation|haus ?automation", re.I)
rows = []
for ch, g in df.groupby('ch'):
    g = g.sort_values('published_at').reset_index(drop=True)
    m = g[g.title.str.contains(pat)]
    i = m.index[0] if len(m) else None
    if i is None:
        print(f"== {ch}: never"); continue
    rows.append((ch, i, (g.published_at[i] - g.published_at[0]).days, g.id[i], g.published_at[i], g.title[i]))
    print(f"== {ch}: n={len(g)} first {g.published_at[0]:%Y-%m-%d} '{g.title[0]}'")
    print(f"   first smart-home title #{i} {g.id[i]} {g.published_at[i]:%Y-%m-%d} '{g.title[i]}' ({i} uploads before, {(g.published_at[i]-g.published_at[0]).days} days)")
    if i > 0:
        for t in g.title[:i].sample(min(6, i), random_state=1): print("     -", t)
firsts = df.sort_values('published_at').groupby('ch').title.first()
print("first video already smart home:", int(firsts.str.contains(pat).sum()), "of", len(firsts))
print("ranked by uploads before:", sorted([(r[1], r[0]) for r in rows], reverse=True)[:8])
sf = df[df.ch == "SmartHomeFox"]
print("SmartHomeFox vacuum titles:", int(sf.title.str.contains(r"(?i)sauge|saugrob|wischrob|mopp|staub").sum()), "of", len(sf))
