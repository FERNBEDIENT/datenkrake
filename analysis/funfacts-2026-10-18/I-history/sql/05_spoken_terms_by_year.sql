-- Mentions per million spoken words, by publication year, in transcript_segments.
-- Case-insensitive except KI. Run with the shared runner or duckdb CLI (read-only).
with s as (
  select year(v.published_at) y, t.text, len(string_split(trim(t.text),' ')) w, v.channel_id
  from transcript_segments t join videos v on v.id=t.video_id where trim(t.text)<>''
)
select y, sum(w) words, count(distinct channel_id) channels,
  round(sum(len(regexp_extract_all(text,'(?i)\balexa\b')))*1e6/sum(w),0) alexa,
  round(sum(len(regexp_extract_all(text,'(?i)home ?assistant')))*1e6/sum(w),0) home_assistant,
  round(sum(len(regexp_extract_all(text,'(?i)\bmatter\b')))*1e6/sum(w),0) matter,
  round(sum(len(regexp_extract_all(text,'\bKI\b|(?i)künstliche intelligenz')))*1e6/sum(w),0) ki,
  round(sum(len(regexp_extract_all(text,'(?i)chat ?gpt')))*1e6/sum(w),0) chatgpt,
  round(sum(len(regexp_extract_all(text,'(?i)homematic')))*1e6/sum(w),0) homematic,
  round(sum(len(regexp_extract_all(text,'(?i)\bfhem\b')))*1e6/sum(w),0) fhem,
  round(sum(len(regexp_extract_all(text,'(?i)iobroker|io broker')))*1e6/sum(w),0) iobroker,
  round(sum(len(regexp_extract_all(text,'(?i)zigbee')))*1e6/sum(w),0) zigbee
from s group by y order by y
