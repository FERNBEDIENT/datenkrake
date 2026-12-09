# D009, D077, D081, D137: word counts per channel from transcript_segments
import duckdb, re, sys, collections, pandas as pd
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET memory_limit='3GB'")
df=con.execute("select s.video_id, c.title ch, s.text from transcript_segments s join videos v on v.id=s.video_id join channels c on c.id=v.channel_id").df()
tok=re.compile(r"[a-zäöüß0-9]+(?:[-'][a-zäöüß0-9]+)*")
targets={'letztendlich','letztlich','offenbar','schlussendlich','halt','natürlich','super','verdammt','mist','kacke','shit','scheiße','scheiss','scheiß','scheisse'}
tot=collections.Counter(); cnt=collections.defaultdict(collections.Counter); vids=collections.defaultdict(set); swear=collections.Counter(); vg=0
sw=re.compile(r"^(scheiße|scheiss|scheisse|scheiß.*|verdammt.*|mist|kacke|shit|fuck.*)$")
for vid,ch,text in df.itertuples(index=False):
    words=tok.findall(text.lower().replace('[musik]',' ').replace('[applaus]',' ').replace('[gelächter]',' '))
    tot[ch]+=len(words)
    for i,w in enumerate(words):
        if w in targets: cnt[w][ch]+=1; vids[(w,ch)].add(vid)
        if sw.match(w): swear[ch]+=1; cnt['_swear_'][w]+=1
        if w=='verdammt' and i+1<len(words) and words[i+1]=='gut': vg+=1
T=sum(tot.values()); print('total words', T, 'videos', df.video_id.nunique())
for w in ['letztendlich','letztlich','offenbar','schlussendlich']:
    c=cnt[w]; s=sum(c.values()); top=c.most_common(1)[0]; print(w, s, top, round(top[1]/s*100,1), 'word share of top ch', round(tot[top[0]]/T*100,2), 'videos', len(vids[(w,top[0])]))
for w,ch in [('halt','verdrahtet'),('natürlich','smartrev')]:
    a=cnt[w][ch]; rest=sum(cnt[w].values())-a; print(w,ch,a,'per1000',round(a/tot[ch]*1000,2),'rest',round(rest/(T-tot[ch])*1000,2),'1 in',round(tot[ch]/a),'words',tot[ch])
    # rank of that channel for that word
    rates=sorted(((cnt[w][c]/tot[c]*1000,c) for c in tot if tot[c]>50000), reverse=True)[:3]; print('  top rates', [(round(r,2),c) for r,c in rates])
s=sum(swear.values()); print('swear', s, 'one per', round(T/s), 'super', sum(cnt['super'].values()), 'verdammt gut', vg)
rates=sorted(((swear[c]/tot[c]*1e5,c,swear[c]) for c in tot if tot[c]>100000), reverse=True)[:4]; print(rates)
print('IT-ION', swear['Daniel Klozbücher / IT-ION GmbH'], tot['Daniel Klozbücher / IT-ION GmbH'])
print(cnt['_swear_'].most_common(10))
print('Jan Pörtner words', tot['Jan Pörtner'], 'smarterkram', [ (c,tot[c]) for c in tot if 'smarterkram' in c])
# --- T-Flow and Tristans breakdown, verdammt gut per channel
for chn in ['T-Flow Smart Home','Tristans Smartes Heim','SmartHütte']:
    c=collections.Counter(); vgc=0
    for text in df[df.ch==chn].text:
        words=tok.findall(text.lower())
        for i,w in enumerate(words):
            if sw.match(w): c[w]+=1
            if w=='verdammt' and i+1<len(words) and words[i+1]=='gut': vgc+=1
    print(chn, sum(c.values()), c.most_common(5), 'verdammt gut', vgc)
