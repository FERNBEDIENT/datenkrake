# B025 + I045: two-word title openings; Star Citizen at Tipps, Tests & News; TTN history
import duckdb, re, sys, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df=con.execute("select v.id,v.title,c.title ch,v.published_at,v.is_short from videos v join channels c on c.id=v.channel_id").df()
def op(t):
    w=re.findall(r"[\wÄÖÜäöüß\-]+", t.lower())
    return ' '.join(w[:2])
df['op']=df.title.map(op)
print(df.op.value_counts().head(8))
sc=df[df.op=='star citizen']; print('SC', len(sc), sc.ch.value_counts().to_dict(), sc.published_at.min(), sc.published_at.max())
anysc=df[df.title.str.contains('star citizen',case=False)]; print('any SC in title', len(anysc), anysc.ch.value_counts().to_dict(), anysc.published_at.min(), anysc.published_at.max())
ttn=df[df.ch=='Tipps, Tests & News'].sort_values('published_at'); print('TTN videos', len(ttn), ttn.iloc[0][['id','title','published_at']].to_dict())
rx=re.compile(r'smart ?home|home assistant|alexa|\bhue\b|zigbee|shelly|homematic|matter\b|fritz|switchbot|smarthome', re.I)
first=ttn[ttn.title.str.contains(rx)].iloc[0]; print('first SH kw', first[['id','title','published_at']].to_dict())
before=ttn[ttn.published_at<first.published_at]; print('before', len(before), 'SC before', before.title.str.contains('star citizen',case=False).sum())
print(ttn[ttn.title.str.contains(rx)].head(5)[['id','title','published_at']])
print((ttn.published_at.max()-ttn.published_at.min()).days/365.25, 'years span; first->firstSH', (first.published_at-ttn.published_at.min()).days/365.25)
print(con.execute("select c.title, max(s.subscribers) from channel_stats s join channels c on c.id=s.channel_id where s.observed_at>'2026-10-17' group by 1 order by 2 desc limit 3").df())
# --- second pass: openings with real words only; TTN pre-Oct-2024 titles with broader smart-home words
def op2(t):
    w=[x for x in re.findall(r"[\wÄÖÜäöüß\-]+", t.lower()) if re.search(r'[a-zäöüß0-9]',x)]
    return ' '.join(w[:2])
print(df.title.map(op2).value_counts().head(4))
print('long-form only', df[~df.is_short].title.map(op2).value_counts().head(3))
pre=ttn[ttn.published_at<'2024-10-09']; print('TTN before 2024-10-09', len(pre))
broad=re.compile(r'smart|alexa|echo dot|google home|\bhue\b|steckdose|saugroboter|staubsauger|thermostat|tado|ring |überwachungskamera|zigbee|homekit|nuki|türschloss|wlan steckdose|lampe', re.I)
hits=pre[pre.title.str.contains(broad)]; print('broad smart-ish hits before', len(hits))
print(hits[['published_at','title']].tail(40).to_string())
# --- third pass: exact counts
print(ttn[ttn.id=='TStGaXJl7x0'][['title','published_at']].to_string())
print('before TStGa (strict <):', (ttn.published_at<ttn[ttn.id=='TStGaXJl7x0'].published_at.iloc[0]).sum())
print('before first thermostat 2023-11-13:', (ttn.published_at<'2023-11-13 07:00').sum())
print('TTN shorts share', ttn.is_short.mean())
print(ttn[ttn.title.str.contains('INKBIRD|Steckdose|WeLock', case=False) & (ttn.published_at<'2024-10-09')][['id','title','published_at']].to_string())
print('before Smarte Steckdose 2024-08-03:', (ttn.published_at<pd.Timestamp('2024-08-03 03:00:31')).sum(), 'years', round((pd.Timestamp('2024-08-03')-ttn.published_at.min()).days/365.25,1))
