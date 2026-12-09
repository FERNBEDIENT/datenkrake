"""E140, kiosk edition. Which discount percentage is most common: (1) in the
description.affiliateOrDiscountCodes field of the LLM subset (each percentage counted once per
video), (2) spoken as '<n> % Rabatt' / '<n> Prozent Rabatt' in the transcripts (caption segment
plus the next one, once per video). Visible channels only. Drawn: the eight most common
percentages of each source, two panels side by side."""
import sys; sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk/E-sponsors/scripts")
from _common import *
import chartstyle
import matplotlib.pyplot as plt

c = db()
df = c.execute(f"""
select a.video_id, ch.title channel, (v.channel_id in {HIDDEN_SQL}) hidden,
       (a.data->'$.description.affiliateOrDiscountCodes')::varchar codes
from analysis_llm_video a join videos v on v.id = a.video_id join channels ch on ch.id = v.channel_id""").df()
pc = set()
for r in df.itertuples():
    if not isinstance(r.codes, str):
        continue
    for x in json.loads(r.codes):
        for m in re.finditer(r"(\d{1,3}(?:[.,]\d+)?)\s*(%|prozent)", x, re.I):
            pc.add((r.video_id, r.channel, r.hidden, float(m.group(1).replace(",", "."))))
p = pd.DataFrame(sorted(pc), columns=["video_id", "channel", "hidden", "pct"])
for nm, q in [("all 47", p), ("kiosk 39", p[~p.hidden])]:
    print(nm, "videos with a percentage:", q.video_id.nunique(), "10 %:", q[q.pct == 10].video_id.nunique(),
          "channels with 10 %:", q[q.pct == 10].channel.nunique())
desc = p[~p.hidden].groupby("pct").video_id.nunique().sort_values(ascending=False)
spoken = c.execute(f"""
with h as (select t.video_id, lower(t.text || ' ' || coalesce(lead(t.text) over (partition by t.video_id order by t.idx), '')) tx
           from transcript_segments t
           where t.video_id in (select video_id from transcript_segments where regexp_matches(lower(text), 'prozent|%')))
select regexp_extract(tx, '(\\d{{1,3}}) ?(%|prozent) rabatt', 1)::int pct, count(distinct h.video_id) videos
from h join videos v on v.id = h.video_id
where regexp_matches(tx, '(\\d{{1,3}}) ?(%|prozent) rabatt') and {VIS} group by 1 order by 2 desc""").df()
print("descriptions:", desc.head(6).to_dict()); print("spoken:", spoken.head(6).to_dict("records"))

top_d = desc.head(8)
top_s = spoken.head(8).set_index("pct").videos
chartstyle.setup()
f, axs = plt.subplots(1, 2, figsize=(12, 6.75), dpi=200)
for ax, s, lab in [(axs[0], top_d, "Videos mit diesem Rabatt\nin der Beschreibung"),
                   (axs[1], top_s, "Videos, in denen\n„… % Rabatt“ gesagt wird")]:
    s = s.iloc[::-1]
    cols = [COLORS["accent"] if k == 10 else COLORS["muted"] for k in s.index]
    ax.barh([fmt_pct(k, 0) for k in s.index], s.values, color=cols)
    num_axis(ax.xaxis); ax.set_xlabel(lab)
    hbar_style(ax)
f.tight_layout(w_pad=3)


def annotate(fig_):
    for ax, s in [(axs[0], top_d), (axs[1], top_s)]:
        ax.text(s[10] + s.max() * 0.02, len(s) - 1, fmt_num(s[10]), va="center", fontsize=13)
        ax.set_xlim(0, s.max() * 1.2)


out = pd.concat([top_d.rename("videos").reset_index().assign(quelle="Beschreibung (KI-Auswertung)"),
                 top_s.rename("videos").reset_index().assign(quelle="Transkript, gesprochen")])
save(f, THEME, "zehn-prozent-rabatt", "10 % ist der Standardrabatt",
     f"Die häufigsten Rabatt-Prozente: links in den Rabatt- und Partnerangaben der Videobeschreibungen "
     f"({p[~p.hidden].video_id.nunique()} Videos mit Prozentangabe, nur Videos mit KI-Auswertung), rechts gesprochen als "
     f"„… % Rabatt“ in den Untertiteln. Gezählt wird jedes Video einmal pro Prozentwert.",
     annotate=annotate, data=out)
