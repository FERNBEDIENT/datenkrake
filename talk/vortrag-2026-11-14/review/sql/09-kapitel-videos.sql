-- kapitel-videos: number of videos and Shorts of the 39 visible channels (chapter card line)
SELECT count(*) AS videos, sum(is_short::int) AS shorts, count(DISTINCT channel_id) AS channels FROM vv;
-- same over all 47 channels, to see that hidden channels are not in the total
SELECT count(*) AS videos_all47, sum(is_short::int) AS shorts_all47 FROM videos;
