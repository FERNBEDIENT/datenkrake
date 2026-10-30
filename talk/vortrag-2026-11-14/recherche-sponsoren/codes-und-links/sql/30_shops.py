# .venv-analysis/Scripts/python.exe -I talk/vortrag-2026-11-14/recherche-sponsoren/codes-und-links/sql/30_shops.py
# Where do the shop links in today's descriptions go? Current (last seen) description per video
# of the 39 channels. Each link is assigned a shop from its domain; short links and the creators'
# own redirect domains are assigned only from the words on the same line (".. bei Amazon: link",
# haus-auto.com/p/amz/...). Nothing is fetched. Counts are per video and per channel.
import sys, pathlib, re, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from _db import connect
sys.stdout.reconfigure(encoding="utf-8")
con = connect()
rows = con.execute("""
  select v.key, ch.title, v.id, arg_max(d.description, d.last_seen_at), v.short, year(v.pub_local)
  from video_descriptions d join v on v.id = d.video_id join ch on ch.key = v.key group by all""").fetchall()

URL = re.compile(r'https?://[^\s<>"\'\)\]]+', re.I)
def dom(u):
    d = re.sub(r'^https?://', '', u, flags=re.I).split('/')[0].split('?')[0].lower()
    return re.sub(r'^www\.', '', d)

DOMAIN_SHOP = [  # (regex on domain, shop)
    (r'^(amzn\.(to|eu|com)|amazon\.[a-z.]+|link\.amazon|amzlink\.to|amazon\.flotomation\.com|smile\.amazon\.de)$', 'Amazon'),
    (r'(^|\.)aliexpress\.(com|us)$|^s\.click\.aliexpress\.com$', 'AliExpress'),
    (r'^ebay\.(us|de|com)$', 'eBay'),
    (r'(^|\.)tink\.de$', 'tink'),
    (r'^ts\.la$|(^|\.)tesla\.com$', 'Tesla (Empfehlung)'),
    (r'(^|\.)conrad\.de$', 'Conrad'), (r'(^|\.)reichelt\.de$', 'reichelt'),
    (r'(^|\.)otto\.de$', 'OTTO'), (r'(^|\.)mediamarkt\.de$', 'MediaMarkt'), (r'(^|\.)galaxus\.de$', 'Galaxus'),
    (r'(^|\.)joybuy\.(de|com)$|^joybuy\.pxf\.io$', 'Joybuy'),
    (r'(^|\.)(sonoff\.tech|itead\.cc)$', 'SONOFF'), (r'(^|\.)shelly\.(com|cloud)$', 'Shelly'),
    (r'(^|\.)ecoflow\.com$', 'EcoFlow'), (r'^(ankerfast\.club|ankersolix\.tech)$|(^|\.)anker\.com$', 'Anker'),
    (r'(^|\.)(switch-bot\.com|switchbot\.vip)$', 'SwitchBot'), (r'(^|\.)reolink\.com$', 'Reolink'),
    (r'(^|\.)meross\.com$', 'Meross'), (r'(^|\.)aqara\.com$', 'Aqara'), (r'(^|\.)zendure\.(de|com)$', 'Zendure'),
    (r'(^|\.)stromleser\.de$', 'Energieleser'), (r'(^|\.)nuki\.io$', 'Nuki'),
]
# words on the line that name the shop behind a short or own redirect link
LINE_SHOP = [(r'(?i)\bamazon\b|\bamzn\b', 'Amazon'), (r'(?i)ali ?express', 'AliExpress'), (r'(?i)\bebay\b', 'eBay'),
             (r'(?i)\btink\b', 'tink'), (r'(?i)\bconrad\b', 'Conrad'), (r'(?i)\breichelt\b', 'reichelt'),
             (r'(?i)\botto\b', 'OTTO'), (r'(?i)media ?markt', 'MediaMarkt'), (r'(?i)\bgalaxus\b', 'Galaxus')]
HAUS_AUTO = {'amz': 'Amazon', 'ali': 'AliExpress', 'con': 'Conrad', 'rei': 'reichelt', 'ebay': 'eBay', 'tink': 'tink'}
SHORT = re.compile(r'^(bit\.ly|tidd\.ly|tinyurl\.com|shorturl\.at|goo\.su|upf\.ai|shrsl\.com|prz\.io|dsh\.re|geni\.us|'
                   r'zeug\.cool|jp-ho\.me|go\.simon42\.com|go\.smarthomeassistent\.de|haus-auto\.com|amzn\.to|'
                   r'.*\.sjv\.io|.*\.pxf\.io|awin1\.com|s\.zeug\.shop)$')

def shops_of(text):
    out = set()
    for ln in text.splitlines():
        for u in URL.findall(ln):
            d = dom(u)
            if d == 'haus-auto.com':
                m = re.search(r'/p/([a-z]+)/', u)
                if m and m.group(1) in HAUS_AUTO:
                    out.add(HAUS_AUTO[m.group(1)]); continue
            hit = next((s for rx, s in DOMAIN_SHOP if re.search(rx, d)), None)
            if hit:
                out.add(hit); continue
            if SHORT.match(d):
                for rx, s in LINE_SHOP:
                    if re.search(rx, URL.sub(' ', ln)):
                        out.add(s); break
    return out

per_shop_v = collections.Counter(); per_shop_ch = collections.defaultdict(set)
n_any = 0; n_long = 0; n_long_amz = 0; yearly = collections.defaultdict(lambda: [0, 0])
ch_amz = set(); ch_all = set()
for key, title, vid, text, short, yr in rows:
    s = shops_of(text)
    ch_all.add(key)
    if s:
        n_any += 1
    for x in s:
        per_shop_v[x] += 1; per_shop_ch[x].add(key)
    if 'Amazon' in s:
        ch_amz.add(key)
    if not short:
        n_long += 1; n_long_amz += 'Amazon' in s
        yearly[yr][0] += 1; yearly[yr][1] += 'Amazon' in s
print(f"current descriptions: {len(rows)}; with a link to a known shop: {n_any}")
print(f"channels with an Amazon link somewhere: {len(ch_amz)} of {len(ch_all)}")
print(f"long videos: {n_long}, with an Amazon link: {n_long_amz} ({n_long_amz/n_long:.1%})")
print("\nshops by channels reached (videos with that shop in the description):")
for x, chs in sorted(per_shop_ch.items(), key=lambda kv: (-len(kv[1]), -per_shop_v[kv[0]])):
    print(f"  {x:22s} channels {len(chs):2d}  videos {per_shop_v[x]:5d}  ({per_shop_v[x]/len(rows):5.1%} of all descriptions)")
amz = per_shop_v['Amazon']; rest = sum(n for x, n in per_shop_v.items() if x != 'Amazon')
print(f"\nAmazon appearances vs all other shops together (video-shop pairs): {amz} vs {rest}")
print("\nlong videos with an Amazon link, by publication year (current description):")
for yr in sorted(yearly):
    n, a = yearly[yr]
    if n >= 50:
        print(f"  {yr}: {a}/{n} = {a/n:.1%}")

# conservative: Amazon and AliExpress by domain only (no line-text resolution of short links)
AMZ_D = re.compile(DOMAIN_SHOP[0][0]); ALI_D = re.compile(DOMAIN_SHOP[1][0])
n_amz_d = n_ali_d = 0; ch_amz_d = set(); n_long_d = 0
for key, title, vid, text, short, yr in rows:
    ds = {dom(u) for u in URL.findall(text)}
    a = any(AMZ_D.search(d) for d in ds)
    n_amz_d += a; n_ali_d += any(ALI_D.search(d) for d in ds)
    if a: ch_amz_d.add(key)
    if a and not short: n_long_d += 1
print(f"\ndomain only: Amazon in {n_amz_d} of {len(rows)} descriptions ({n_amz_d/len(rows):.1%}), long {n_long_d}/{n_long} "
      f"({n_long_d/n_long:.1%}), channels {len(ch_amz_d)}; AliExpress {n_ali_d}; ratio {n_amz_d/max(n_ali_d,1):.0f}x")
