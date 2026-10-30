# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/verify-1/sql/02_k02_edits.py
# K02: description edits after upload, own implementation.
# Watched = video of the 39, published 2026-05-29 .. snapshot-14d, first description seen
# within 24 h of publishing and a description still seen >= 7 d after publishing.
# Edited = more than one distinct description text, ignoring whitespace-only differences
# and A-B-A toggles back to the first text (final text == first text).
import sys, pathlib, re, collections, statistics, random, difflib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
import run_sql, duckdb
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
snap = pathlib.Path("data/csv-2026-10-30b")
ts = run_sql.snapshot_ts(snap)
con = duckdb.connect(str(snap / "datenkrake.duckdb"), read_only=True)
con.execute("SET memory_limit='2GB'"); con.execute("SET threads=4")
pre = (run_sql.SCRIPTS / "sql" / "_prelude.sql").read_text(encoding="utf-8")
pre = pre.replace("{SNAPSHOT_UTC}", ts.strftime("%Y-%m-%d %H:%M:%S")).replace("{KEYS_CSV}", (run_sql.SCRIPTS / "channel_keys.csv").as_posix())
for st in run_sql.statements(pre):
    con.execute(st)

rows = con.execute("""
  select v.id, v.key, v.short, v.published_at, d.description, d.first_seen_at, d.last_seen_at
  from v join video_descriptions d on d.video_id = v.id
  where v.published_at >= timestamp '2026-05-29' and v.published_at < (select ts from snap) - interval 14 day
  order by v.id, d.first_seen_at""").fetchall()
vers = collections.defaultdict(list); meta = {}
for vid, key, short, pub, text, fs, ls in rows:
    vers[vid].append((fs, ls, text or "")); meta[vid] = (key, short, pub)
norm = lambda s: re.sub(r"\s+", " ", s).strip()
URL = re.compile(r'https?://[^\s<>"\'\)\]]+', re.I)
watched = {}
for vid, vs in vers.items():
    key, short, pub = meta[vid]
    f = min(x[0] for x in vs); l = max(x[1] for x in vs)
    if f < pub + __import__("datetime").timedelta(days=1) and l >= pub + __import__("datetime").timedelta(days=7):
        watched[vid] = vs
print(f"snapshot {snap.name}; watched videos: {len(watched)}")
res = {}
for vid, vs in watched.items():
    texts = [norm(x[2]) for x in vs]
    raw_n = len(vs)
    distinct = len(set(texts))
    edited_any = distinct > 1
    edited_net = texts[-1] != texts[0]
    toggled = edited_any and not edited_net
    first_change_h = None
    if edited_any:
        for i in range(1, len(vs)):
            if texts[i] != texts[0]:
                first_change_h = (vs[i][0] - meta[vid][2]).total_seconds() / 3600; break
    ua, ub = set(URL.findall(vs[0][2])), set(URL.findall(vs[-1][2]))
    res[vid] = dict(raw=raw_n > 1, any=edited_any, net=edited_net, toggled=toggled, h=first_change_h,
                    link=bool(ua ^ ub), link_added=bool(ub - ua))
for short in (False, True):
    sel = [v for v in watched if meta[v][1] == short]
    n = len(sel)
    raw = sum(res[v]["raw"] for v in sel); anye = sum(res[v]["any"] for v in sel); net = sum(res[v]["net"] for v in sel)
    tog = sum(res[v]["toggled"] for v in sel)
    chs = {meta[v][0] for v in sel}; che = {meta[v][0] for v in sel if res[v]["any"]}
    print(f"{'Shorts' if short else 'long'}: watched {n} on {len(chs)} ch; >1 raw version {raw} ({raw/n:.1%}); "
          f"edited ignoring whitespace {anye} ({anye/n:.1%}) on {len(che)} ch; net change first->last {net} ({net/n:.1%}); A-B-A toggles {tog}")
long_ed = [v for v in watched if not meta[v][1] and res[v]["any"]]
hs = [res[v]["h"] for v in long_ed]
print(f"long edited: first changed text seen after median {statistics.median(hs):.1f} h; <1 h {sum(h<1 for h in hs)}, <24 h {sum(h<24 for h in hs)}, >=168 h {sum(h>=168 for h in hs)}")
net_ed = [v for v in watched if not meta[v][1] and res[v]["net"]]
print(f"long with net change: {len(net_ed)}; any URL set change first->last: {sum(res[v]['link'] for v in net_ed)} ({sum(res[v]['link'] for v in net_ed)/len(net_ed):.1%}); URL added: {sum(res[v]['link_added'] for v in net_ed)} ({sum(res[v]['link_added'] for v in net_ed)/len(net_ed):.1%})")
# per channel
pc = collections.Counter(meta[v][0] for v in watched if not meta[v][1]); pe = collections.Counter(meta[v][0] for v in long_ed)
top = pe.most_common(1)[0][0]
sel = [v for v in watched if not meta[v][1] and meta[v][0] != top]
print(f"long without biggest editor ({top}): {sum(res[v]['any'] for v in sel)} of {len(sel)} ({sum(res[v]['any'] for v in sel)/len(sel):.1%})")
print("per channel edited/watched (long):", ", ".join(f"{k} {pe[k]}/{pc[k]}" for k in sorted(pc, key=lambda k: -pe[k])))
big = [k for k in pc if pc[k] >= 9]
print(f"channels with >=9 watched long: {len(big)}, with >=1 edit: {sum(pe[k]>0 for k in big)}, median share {statistics.median(pe[k]/pc[k] for k in big):.1%}")
# Shorts: how often were they read? (detection opportunity)
for short in (False, True):
    sel = [v for v in watched if meta[v][1] == short]
    print(f"{'Shorts' if short else 'long'}: median versions {statistics.median(len(watched[v]) for v in sel)}")
# how often is a description read in the first days? video_descriptions keeps only first/last seen per text,
# so read frequency is not visible here; compare first_seen - published as a proxy
for short in (False, True):
    sel = [v for v in watched if meta[v][1] == short]
    print(f"{'Shorts' if short else 'long'}: median hours publish->first read {statistics.median((min(x[0] for x in watched[v]) - meta[v][2]).total_seconds()/3600 for v in sel):.2f}")
# hand sample: 20 random edited long videos, unified diff of first vs last text (changed lines only, cut)
random.seed(7)
print("\n==== sample of 20 edited long videos: changed lines first -> last ====")
for vid in random.sample(long_ed, 20):
    vs = watched[vid]
    a, b = vs[0][2].splitlines(), vs[-1][2].splitlines()
    d = [l for l in difflib.unified_diff(a, b, lineterm="", n=0) if l[:1] in "+-" and not l.startswith(("+++", "---"))]
    print(f"-- {meta[vid][0]} {vid} versions={len(vs)} first_change_h={res[vid]['h']:.1f} net={res[vid]['net']}")
    for l in d[:6]:
        print("   ", l[:150])
    if len(d) > 6: print(f"    ... {len(d)-6} more changed lines")
# whitespace-only and toggles across the whole description table of the 39 (all videos)

# ---- break attempt: some versions were first seen BEFORE published_at (scheduled uploads / premieres).
# Count only changes that appear after publishing: text at publish = last version first seen
# at or before published_at (else the first version); edited after upload = a later version differs.
print("\n==== only changes first seen after published_at ====")
post = {}
for vid, vs in watched.items():
    pub = meta[vid][2]
    before = [x for x in vs if x[0] <= pub]
    base = norm((before[-1] if before else vs[0])[2])
    later = [x for x in vs if x[0] > pub and norm(x[2]) != base]
    post[vid] = (bool(later), (later[0][0] - pub).total_seconds() / 3600 if later else None, bool(before))
for short in (False, True):
    sel = [v for v in watched if meta[v][1] == short]
    e = [v for v in sel if post[v][0]]
    pre_seen = sum(post[v][2] for v in sel)
    print(f"{'Shorts' if short else 'long'}: watched {len(sel)} (seen before publish: {pre_seen}); edited after publish {len(e)} ({len(e)/len(sel):.1%}) on {len({meta[v][0] for v in e})} ch")
le = [v for v in watched if not meta[v][1] and post[v][0]]
hs = [post[v][1] for v in le]
print(f"long edited after publish: median first change {statistics.median(hs):.1f} h; <1 h {sum(h<1 for h in hs)}, <6 h {sum(h<6 for h in hs)}, <24 h {sum(h<24 for h in hs)}, >=168 h {sum(h>=168 for h in hs)}")
sel = [v for v in watched if not meta[v][1] and meta[v][0] != "alles_automatisch"]
print(f"long without alles_automatisch: {sum(post[v][0] for v in sel)} of {len(sel)} ({sum(post[v][0] for v in sel)/len(sel):.1%})")
# links among post-publish edits: URL set of text at publish vs last text
def urls(s): return set(URL.findall(s))
lk = 0; lka = 0
for v in le:
    vs = watched[v]; pub = meta[v][2]
    before = [x for x in vs if x[0] <= pub]; base = (before[-1] if before else vs[0])[2]
    a, b = urls(base), urls(vs[-1][2])
    lk += bool(a ^ b); lka += bool(b - a)
print(f"post-publish edited long: URL set changed {lk} ({lk/len(le):.1%}), URL added {lka} ({lka/len(le):.1%})")
# live/premiere share among the watched long videos
lv = con.execute("select id, live from v").fetchall(); live = dict(lv)
print(f"long watched that are premieres/streams: {sum(live[v] for v in watched if not meta[v][1])}; edited after publish among them {sum(live[v] and post[v][0] for v in watched if not meta[v][1])}")
