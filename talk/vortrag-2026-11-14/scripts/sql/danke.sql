-- method: Absichten laut Kommentar-Auswertung der Kanäle (analysis_comments_channel.intentsTotal, Schlagwortsuche: gezählt werden Treffer, ein Kommentar kann mehrere haben), über die 39 Kanäle summiert; Antworten der Creator zählen mit. Korrektur = Formulierungen wie „stimmt nicht“, „kleiner Fehler“, „kleine Korrektur“.
CREATE TEMP TABLE _i AS
SELECT ch.key, (a.data->>'totalComments')::BIGINT AS comments, u.k AS intent, (a.data->'intentsTotal'->>u.k)::BIGINT AS hits
FROM analysis_comments_channel a JOIN ch USING (channel_id),
     unnest(json_keys(a.data->'intentsTotal')) AS u(k);
-- @rows
SELECT intent, sum(hits) AS hits, sum(hits) * 100.0 / (SELECT sum(comments) FROM (SELECT DISTINCT key, comments FROM _i)) AS per_100_comments,
       CASE intent WHEN 'gratitude' THEN 'Dank' WHEN 'disappointment' THEN 'Enttäuschung' WHEN 'praise' THEN 'Lob'
                   WHEN 'howToQuestion' THEN 'Wie-Frage' WHEN 'contentRequest' THEN 'Videowunsch' WHEN 'purchaseIntent' THEN 'Kaufabsicht'
                   WHEN 'comparison' THEN 'Vergleich' WHEN 'productInquiry' THEN 'Produktfrage' WHEN 'affiliation' THEN 'Treue'
                   WHEN 'correction' THEN 'Korrektur' END AS label
FROM _i GROUP BY 1 ORDER BY hits DESC, intent;
-- @values
SELECT (SELECT sum(hits) FROM _i WHERE intent = 'gratitude') AS gratitude,
       (SELECT sum(hits) FROM _i WHERE intent = 'disappointment') AS disappointment,
       (SELECT sum(hits) FROM _i WHERE intent = 'praise') AS praise,
       (SELECT sum(hits) FROM _i WHERE intent = 'correction') AS correction,
       (SELECT sum(hits) FROM _i WHERE intent = 'gratitude') / (SELECT sum(hits) FROM _i WHERE intent = 'disappointment') AS gratitude_per_disappointment,
       (SELECT sum(comments) FROM (SELECT DISTINCT key, comments FROM _i)) / (SELECT sum(hits) FROM _i WHERE intent = 'correction') AS comments_per_correction,
       (SELECT sum(hits) FROM _i WHERE intent = 'gratitude') / (SELECT sum(hits) FROM _i WHERE intent = 'correction') AS gratitude_per_correction,
       (SELECT sum((a.data->>'creatorReplies')::BIGINT) FROM analysis_comments_channel a JOIN ch USING (channel_id)) AS creator_replies,
       (SELECT sum((a.data->>'heartedCount')::BIGINT) FROM analysis_comments_channel a JOIN ch USING (channel_id)) AS hearts,
       (SELECT sum(comments) FROM (SELECT DISTINCT key, comments FROM _i)) AS n;
