# Within-channel trend of words per minute per publish year, auto captions only, long-form,
# restricted to transcripts from YouTube's old unpunctuated ASR (avgSentenceLengthWords >= 40).
# Run from repo root with .venv-analysis/Scripts/python.exe
import duckdb, statsmodels.formula.api as smf
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
df = con.execute("""
select v.channel_id ch, year(v.published_at) y, (a.data->>'$.wordsPerMinute')::double wpm,
       (a.data->>'$.avgSentenceLengthWords')::double asl
from analysis_video a join videos v on v.id=a.video_id join transcripts t on t.video_id=a.video_id
where not v.is_short and t.is_generated and (a.data->>'$.tokenCount')::int>=300 and (a.data->>'$.durationSeconds')::double>=120
""").df()
for name, sub in [("old ASR (unpunctuated)", df[df.asl >= 40]), ("new ASR (punctuated)", df[df.asl < 40]), ("all", df)]:
    m = smf.ols("wpm ~ C(ch) + y", data=sub).fit()
    print(f"{name}: n={len(sub)} slope={m.params['y']:.2f} wpm/year (se {m.bse['y']:.2f})")
print(df.assign(p=df.asl < 40).groupby('y').p.mean().round(2).tail(4).to_string())
