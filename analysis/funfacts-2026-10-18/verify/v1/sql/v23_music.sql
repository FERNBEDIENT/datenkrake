-- L165 chart hits in music credits
select count(*) n_all, count(*) filter (where artist<>'') n_artist from music_tracks;
select m.video_id, c.title ch, v.title vt, v.is_short, m.title, m.artist from music_tracks m join videos v on v.id=m.video_id join channels c on c.id=v.channel_id
where regexp_matches(lower(m.artist), 'mariah|oimara|mozart|daft punk')
