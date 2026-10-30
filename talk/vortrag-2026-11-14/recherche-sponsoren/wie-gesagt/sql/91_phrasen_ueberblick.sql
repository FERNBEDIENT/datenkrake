-- .venv-analysis/Scripts/python.exe -I -X utf8 talk/vortrag-2026-11-14/recherche-sponsoren/run_sql.py data/csv-2026-10-30b talk/vortrag-2026-11-14/recherche-sponsoren/wie-gesagt/sql/91_phrasen_ueberblick.sql --limit 60
-- Exploration: first count of phrase families over all transcripts of the 39 (one text per video). Source of several dead ends (unbezahlte Werbung, Link in den Kommentaren/Bio, keinen Cent, Werbeblocker).
CREATE TEMP TABLE _d AS
SELECT s.video_id, string_agg(lower(s.text), ' ' ORDER BY s.idx) AS doc, max(s.start_s + s.duration_s) AS end_s, count(*) segs
FROM transcript_segments s WHERE s.video_id IN (SELECT id FROM v) GROUP BY 1;
CREATE TEMP TABLE _p AS SELECT * FROM (VALUES
 ('beschreibung_any', 'beschreibung'),
 ('in_der_beschreibung', '(in|aus) (der|die|den|dem|meiner|meine) (video ?|info ?)?beschreibung'),
 ('videobeschreibung', 'video ?beschreibung'),
 ('infobox', 'info ?box'),
 ('link_in_beschreibung', 'links? (\S+ ){0,3}(in|aus) (der|die|den|dem) (video ?)?beschreibung'),
 ('link_any', 'links?\b'),
 ('verlinkt', 'verlink'),
 ('rabattcode', 'rabatt ?-?code'),
 ('rabatt', 'rabatt'),
 ('gutscheincode', 'gutschein ?-?code'),
 ('code', 'code'),
 ('affiliate', 'affiliate'),
 ('provision', 'provision'),
 ('werbung', 'werbung'),
 ('werbung_eigene_sache', 'werbung in eigener sache'),
 ('unbezahlte_werbung', 'unbezahlte werbung'),
 ('keine_werbung', 'keine werbung'),
 ('sponsor', 'sponsor'),
 ('sponser', 'sponser'),
 ('gesponsert', 'gesponsert'),
 ('partner', 'partner'),
 ('sponsor_heutigen', 'sponsor (des|vom|von dem) heutigen'),
 ('heutige_sponsor', 'heutigen? sponsor'),
 ('partner_heutigen', 'partner (des|vom|von dem) heutigen'),
 ('heutige_partner', 'heutigen? partner'),
 ('wird_unterstuetzt', 'video wird (\S+ )?unterstützt'),
 ('wird_praesentiert', '(video|folge|zusammenfassung) wird (\S+ )?präsentiert'),
 ('zur_verfuegung', 'zur verfügung gestellt'),
 ('zusammenarbeit', 'in zusammenarbeit mit'),
 ('werbepartner', 'werbepartner'),
 ('kooperation', 'kooperation'),
 ('adblock', 'adblock|ad block|werbeblock|pi-?hole|pi hole|adguard|ad guard'),
 ('kostet_dich_nichts', 'keine mehrkosten|keinen cent|nicht mehr kosten|kostet (dich|euch) (nichts|nix)|(ändert|verändert) sich (für (dich|euch) )?(nichts|nix|gar nichts) am preis|am preis (ändert|verändert) sich'),
 ('kommentar_link', 'link (\S+ ){0,3}(in den|im|in die) (angepinnten |ersten |oberen )?kommentar'),
 ('link_bio', 'link in (der|meiner) bio')
) t(id, re);
SELECT p.id, sum(len(regexp_extract_all(d.doc, p.re))) AS mentions, count(*) FILTER (WHERE regexp_matches(d.doc, p.re)) AS videos
FROM _p p, _d d GROUP BY 1 ORDER BY mentions DESC;
SELECT count(*) docs, sum(end_s)/3600 AS hours_end FROM _d;
