-- Shared setup, included at the top of every query file in this folder.
-- room: the 15 creators expected at the Gastspiel (anwesend.xlsx, 2026-10-30).
-- vis: the 39 channels visible in the kiosk (kiosk_channel_config.visible, read 2026-10-30).
SET TimeZone='UTC';
CREATE OR REPLACE TEMP TABLE room AS SELECT * FROM (VALUES
 ('UCM1jNA8DM90LE4ywxBe8RmA','Spiel und Zeug','Andreas'),
 ('UCiU--5PKQOMdfMTG7dTKc7g','simon42','Simon'),
 ('UCRDCsZvUg75Bibp9qYbHivw','haus:automation','Matthias'),
 ('UCYh0OOdITnYFgkO_vjuvupA','verdrahtet','Stefan'),
 ('UC9GhECy9pXpEnzedm_w07wA','Smartzeug','Ugur'),
 ('UCkwdS6Kc2yibIyjM04A0bFQ','smart home & more',NULL),
 ('UCd-TcFifNC20TrnEiESNumw','SmartHome yourself','Daniel'),
 ('UCvgSyOl0NdnpBEYF7fX7Y_A','Alex Kly','Alex'),
 ('UCmFmdM1ZMo0xJW-A4vMrcfw','Jan Pörtner','Jan'),
 ('UCM7eEwh4LABV-lnG2yRdVFA','smarterkram','Olli'),
 ('UCNvXHh8fiVdYo4NkbHph-9w','smartrev','Jörg'),
 ('UCe06G4hqXjUlYhB-rDmns4g','Tristans Smartes Heim','Tristan'),
 ('UCVYMlBWR5WRXQBRwWeFLn0A','T-Flow Smart Home',NULL),
 ('UCO7l1F-8kyiveCXyqlj96CA','Flotomation','Flo'),
 ('UCQFKC_zmRnhR3DcGL4JtWuQ','Richard Polzer','Richard')
) t(channel_id, name, person);
CREATE OR REPLACE TEMP TABLE vis AS
SELECT c.id AS channel_id,
       coalesce(r.name, c.title) AS name,
       r.channel_id IS NOT NULL AS in_room
FROM channels c
LEFT JOIN room r ON r.channel_id = c.id
WHERE c.id NOT IN (SELECT channel_id FROM kiosk_hidden_channels);
SELECT count(*) AS visible_channels, sum(in_room::int) AS in_room FROM vis;
