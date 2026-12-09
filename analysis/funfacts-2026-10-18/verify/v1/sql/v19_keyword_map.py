# K113, K161: keyword map degree and betweenness, plus where "Unterseite" and "wähle" come from. K053: Musik
import duckdb, json, sys, collections, networkx as nx, re
sys.stdout.reconfigure(encoding="utf-8")
con=duckdb.connect("data/csv-2026-10-18/datenkrake.duckdb", read_only=True); con.execute("SET memory_limit='3GB'")
d=json.loads(con.sql("select data::varchar from analysis_network where scope='keywords'").fetchone()[0])
print(list(d.keys()))
T=d['terms']; G=nx.Graph(); G.add_nodes_from(range(len(T))); G.add_edges_from(zip(d['es'],d['et']))
deg=sorted(G.degree, key=lambda x:-x[1])[:5]; print('words',len(T),'edges',G.number_of_edges(),[(T[i],k,d['n'][i]) for i,k in deg])
bc=nx.betweenness_centrality(G); top=sorted(bc.items(), key=lambda x:-x[1])[:4]; print([(T[i],round(b,4),G.degree(i)) for i,b in top])
ha=T.index('Home Assistant'); r=sorted(bc.values(),reverse=True).index(bc[ha])+1; print('HA full', round(bc[ha],4), 'rank', r, 'deg', G.degree(ha), 'df', d['n'][ha])
for w in ['Unterseite','wähle','HA']:
    q=con.execute(f"""select c.title, count(distinct v.id) n from videos v join channels c on c.id=v.channel_id where exists (select 1 from video_descriptions x where x.video_id=v.id and regexp_matches(x.description, '\b{w}\b')) or regexp_matches(v.title,'\b{w}\b') group by 1 order by 2 desc limit 4""").df()
    print(w, q.to_dict('records'))
# K053 Musik
print(con.execute(r"""select count(distinct video_id) filter (where text ilike '%[musik]%') tag_videos, count(*) filter (where text ilike '%[musik]%') tag_segs,
 count(distinct video_id) filter (where regexp_matches(regexp_replace(text,'\[[^\]]*\]','','g'), '\bMusik\b')) spoken_videos, count(distinct video_id) n from transcript_segments""").df())
tt=json.loads(con.sql("select data::varchar from analysis_network where scope='transcript_terms'").fetchone()[0])
print(sorted([(n.get('size'),n.get('label')) for n in tt['nodes']], reverse=True)[:4])
