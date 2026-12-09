# I153: channels whose first title has a smart-home keyword; sensitivity to the word list; SmartHomeFox and c't 3003
import duckdb, re, sys, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df=con.execute("select c.title ch, v.id, v.published_at, v.title from videos v join channels c on c.id=v.channel_id").df().sort_values('published_at')
narrow=re.compile(r"smart ?home|smarthome|home ?assistant|alexa|homematic|hue\b|zigbee|homekit|iobroker|openhab|fhem|loxone|knx|shelly|tasmota|esphome|google home|z-wave|matter\b|smartes heim|smart-home|hausautomation|haus ?automation", re.I)
broad=re.compile(narrow.pattern+r"|smarte[nrs]?\b|saugroboter|staubsauger|steckdose|thermostat|türschloss|smart ?lock|überwachungskamera|echo dot|fritz|wlan|tado|nuki|sonoff|tuya|aqara|ring\b", re.I)
first=df.groupby('ch').title.first()
print('narrow', first.str.contains(narrow).sum(), 'broad', first.str.contains(broad).sum(), 'of', len(first))
for ch in ['SmartHomeFox',"c't 3003"]:
    g=df[df.ch==ch].reset_index(drop=True)
    i=g.index[g.title.str.contains(narrow)][0]; j=g.index[g.title.str.contains(broad)][0]
    print(ch, 'first title', g.title[0], g.id[0], '| narrow idx', i, g.published_at[i].date(), g.title[i], '| broad idx', j, g.title[j])
sf=df[df.ch=='SmartHomeFox']; print('SHF videos', len(sf), 'vacuum titles', sf.title.str.contains(r'saug|wisch|robot|vorwerk|mopp|roborock|dreame|ecovacs|kobold', case=False).sum())
print(sf.head(180).title.str.contains(r'saug|wisch|robot|vorwerk|mopp|roborock|dreame|ecovacs|kobold', case=False).sum(), 'of first 178 are vacuum-ish', sf.published_at.iloc[0], sf.published_at.iloc[177])
# --- stricter vacuum regex
vac=r'sauger|saugroboter|saugwisch|wischroboter|wischsauger|staubsaug'
print('strict vacuum', sf.title.str.contains(vac,case=False).sum(), 'of', len(sf), '| first 178:', sf.head(178).title.str.contains(vac,case=False).sum(), '| after:', sf.iloc[178:].title.str.contains(vac,case=False).sum(), 'of', len(sf)-178)
print(sf.head(178).sample(25,random_state=2).title.to_string())
