-- Sanity check of the review basis: 39 visible channels, all keyed, the deck's channel list
SELECT count(*) AS n_visible, count(key) AS n_keyed FROM vch;
SELECT channel_id, deck_title FROM k_ch WHERE NOT visible ORDER BY 2;
SELECT count(*) AS videos_visible, sum(is_short::int) AS shorts, count(*) - sum(is_short::int) AS long_form,
       min(published_at) AS first, max(published_at) AS last FROM vv;
SELECT count(*) AS with_stats FROM vv JOIN vlast l ON l.video_id = vv.id WHERE l.views IS NOT NULL;
