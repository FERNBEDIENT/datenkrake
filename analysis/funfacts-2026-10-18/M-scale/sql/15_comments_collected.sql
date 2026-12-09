-- Comments collected (fetch coverage, not YouTube's counter) and videos with any.
select sum(total_fetched) as comments_collected, count(*) filter (where total_fetched > 0) as videos_with_comments,
       count(*) as videos from comment_counts;
