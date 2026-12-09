# J048: top phrases / entities in the comment analyses of simon42, smart home & more, smarterkram
import duckdb, json, sys
sys.stdout.reconfigure(encoding="utf-8")
con = duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True)
for title in ["simon42", "smart home & more", "smarterkram | Olli"]:
    d = json.loads(con.execute("select a.data from analysis_comments_channel a join channels c on c.id=a.channel_id where c.title=?", [title]).fetchone()[0])
    print("==", title, "total", d["totalComments"], "creatorReplies", d["creatorReplies"], "videoCount", d["videoCount"], "withComments", d["videosWithComments"])
    print(" phrases", d["topBrandPhrases"][:6])
    print(" entities", d["topEntities"][:6])
d = json.loads(con.execute("select a.data from analysis_comments_channel a join channels c on c.id=a.channel_id where c.title='simon42'").fetchone()[0])
ph = d["topBrandPhrases"]; print("n phrases", len(ph)); print(sorted(ph, key=lambda x: -x["total"])[:8])
print([p for p in ph if "feedback" in p["phrase"] or "grüße" in p["phrase"]])
