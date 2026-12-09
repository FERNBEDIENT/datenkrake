"""Shared helpers for the D-language kiosk charts. Tokenisation as in D-language/sql/:
lowercase, [sound tags] removed, split on non-letters/digits."""
import sys
sys.path.insert(0, "analysis/funfacts-2026-10-18/charts-kiosk")
from chartstyle import db, HIDDEN_SQL

TOK = r"""unnest(string_split_regex(regexp_replace(lower(s.text), '\[[^\]]{0,30}\]', ' ', 'g'), '[^a-zäöüß0-9]+'))"""


def word_counts(con, groups, visible=True):
    """Per channel: total words and counts for each named group of tokens.
    groups: dict name -> list of tokens. Returns a DataFrame with channel_id, channel, words, <name>..."""
    where = f"where v.channel_id not in {HIDDEN_SQL}" if visible else ""
    cols = ",\n".join(
        f"count(*) filter (where w in ({', '.join(repr(t) for t in toks)})) as \"{name}\""
        for name, toks in groups.items())
    sql = f"""
    with tok as (
      select v.channel_id, {TOK} as w
      from transcript_segments s join videos v on v.id = s.video_id {where})
    select t.channel_id, c.title as channel, count(*) filter (where w <> '') as words,
           {cols}
    from tok t join channels c on c.id = t.channel_id group by 1, 2"""
    return con.execute(sql).df()


from chartstyle import COLORS, fmt_num, fmt_pct, short_channel
from matplotlib.ticker import FuncFormatter


def rank_bars(ax, labels, values, colors, fmt=fmt_num, xlabel=""):
    """Sorted horizontal bars, first row at the top. labels/values/colors in display order."""
    ax.set_axisbelow(True)
    n = len(labels)
    y = list(range(n))[::-1]
    ax.barh(y, values, color=colors, height=0.72)
    ax.set_yticks(y)
    ax.set_yticklabels(labels)
    ax.set_ylim(-0.6, n - 0.4)
    ax.grid(axis="y", visible=False)
    ax.grid(axis="x", visible=True)
    ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: fmt(v)))
    ax.set_xlabel(xlabel)
    ax.tick_params(axis="y", length=0)
    return dict(zip(labels, y))


def label_color(ax, colored):
    """Colour the y tick labels of the named rows."""
    for t in ax.get_yticklabels():
        if t.get_text() in colored:
            t.set_color(colored[t.get_text()])
            t.set_fontweight("bold")
