# I153: only about half of the channels started with smart home. Uploads before the first title with a
# smart-home keyword (regex from the explorer's 08_found_topic.py), per channel. Kiosk channels.
import sys, re; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/I-history/scripts")
from _i import *

PAT = re.compile(r"smart ?home|smarthome|home ?assistant|alexa|homematic|hue\b|zigbee|homekit|iobroker|openhab|fhem|loxone|knx|shelly|tasmota|esphome|google home|z-wave|matter\b|smartes heim|smart-home|hausautomation|haus ?automation", re.I)
VAC = r"(?i)sauge|saugrob|wischrob|mopp|staub"
con = db()
v = con.execute(f"""select v.id, v.title, v.published_at, c.title as channel, v.channel_id in {HIDDEN_SQL} as hidden
    from videos v join channels c on c.id = v.channel_id order by v.channel_id, v.published_at""").df()
v["sh"] = v.title.str.contains(PAT)


def found(d):
    rows = []
    for ch, g in d.groupby("channel"):
        g = g.sort_values("published_at").reset_index(drop=True)
        i = int(g.index[g.sh][0]) if g.sh.any() else len(g)
        rows.append(dict(channel=ch, uploads_davor=i, uploads=len(g), erster_smarthome_titel=g.published_at[i].date() if i < len(g) else None))
    return pd.DataFrame(rows)


a, r = found(v), found(v[~v.hidden])
print("all 47 started with smart home:", int((a.uploads_davor == 0).sum()), "of", len(a))
print("kiosk started with smart home:", int((r.uploads_davor == 0).sum()), "of", len(r))
sf = v[v.channel == "SmartHomeFox"]; print("SmartHomeFox vacuum titles", int(sf.title.str.contains(VAC).sum()), "of", len(sf),
                                             "| first", sf.published_at.min().date(), sf.sort_values("published_at").title.iloc[0])
r = r[r.uploads_davor > 0].sort_values("uploads_davor").reset_index(drop=True)
print(r.to_string())

f, ax = fig(12, 9); ax.set_axisbelow(True)
col = [COLORS["accent"] if c == "SmartHomeFox" else COLORS["muted"] for c in r.channel]
ax.barh(range(len(r)), r.uploads_davor, color=col, height=0.72)
ax.set_yticks(range(len(r))); ax.set_yticklabels([short_channel(c) for c in r.channel], fontsize=12)
ax.grid(axis="y", visible=False); ax.grid(axis="x", visible=True)
num_axis(ax.xaxis); ax.set_xlim(0, r.uploads_davor.max() * 1.15)
ax.set_xlabel("Uploads vor dem ersten Smart-Home-Titel")
ax.set_ylim(-0.7, len(r) - 0.3)
n_start = int((found(v[~v.hidden]).uploads_davor == 0).sum()); n_all = int(v[~v.hidden].channel.nunique())


def annotate(f_):
    i = r.index[r.channel == "SmartHomeFox"][0]
    ax.text(r.uploads_davor[i] + 3, i, f"{r.uploads_davor[i]}, vor allem Staubsauger", va="center", color=COLORS["accent"], fontsize=13)
    ax.text(r.uploads_davor.max() * 1.12, 1, f"{n_start} von {n_all} Kanälen fehlen hier:\nsie starteten gleich mit Smart Home",
            ha="right", va="bottom", color=COLORS["fg"], fontsize=13)


out = r.assign(channel=r.channel.map(short_channel))
save(f, THEME, "erst-andere-themen", "Viele Kanäle hatten vorher ein anderes Thema",
     "Uploads je Kanal vor dem ersten Titel mit einem Smart-Home-Stichwort (Smart Home, Home Assistant, Alexa, Zigbee, Matter u. a.); "
     "nur Kanäle, deren erstes Video kein solches Stichwort trägt. Nur Videos, die noch online sind.", annotate=annotate, data=out)
