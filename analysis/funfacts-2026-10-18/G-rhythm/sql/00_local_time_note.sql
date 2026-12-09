-- Shared convention for every file here: published_at is naive UTC.
-- DuckDB casts a naive TIMESTAMP to TIMESTAMPTZ using the session TimeZone, so set it to UTC
-- first, otherwise timezone('Europe/Berlin', ...) silently returns the UTC value unchanged.
SET TimeZone = 'UTC';
SELECT published_at AS utc, timezone('Europe/Berlin', published_at::TIMESTAMPTZ) AS berlin
FROM videos ORDER BY published_at LIMIT 3;
