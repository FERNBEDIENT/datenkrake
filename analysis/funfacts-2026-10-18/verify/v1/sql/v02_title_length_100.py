# B005: most common title length among long-form videos
import duckdb, collections, sys
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df=con.execute("select v.id,v.title,c.title ch,v.is_short from videos v join channels c on c.id=v.channel_id").df()
lf=df[~df.is_short]
print('long-form', len(lf), 'with @', lf.title.str.contains('@').sum())
for label,d in [('all long',lf),('no @',lf[~lf.title.str.contains('@')])]:
    L=d.title.str.len()
    vc=L.value_counts()
    print(label, len(d), vc.head(6).to_dict(), 'over100', (L>100).sum())
    print(' channels with 100:', d[L==100].ch.nunique(), d[L==100].ch.value_counts().head(4).to_dict())
    d2=d[~d.ch.isin(['WeLoveTech','smartrev'])]; L2=d2.title.str.len()
    print(' without WLT/smartrev', L2.value_counts().head(4).to_dict())
    # per-channel: how many channels have 100 as their own mode
    modes=d.assign(L=L).groupby('ch').L.agg(lambda s:s.value_counts().idxmax())
    print(' channels whose mode is 100:', (modes==100).sum())
# all videos incl shorts
L=df.title.str.len(); print('all videos', L.value_counts().head(4).to_dict())
# current title vs all video_titles versions
vt=con.execute("select vt.title from video_titles vt join videos v on v.id=vt.video_id where not v.is_short").df()
print('video_titles versions long', vt.title.str.len().value_counts().head(4).to_dict())
