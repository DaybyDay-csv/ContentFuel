-- Upload y resultado de publicación; un claim sin callback queda para revisión.
ALTER TABLE contentfuel_launch ADD COLUMN r2_key TEXT NOT NULL DEFAULT '';
ALTER TABLE contentfuel_launch ADD COLUMN caption TEXT NOT NULL DEFAULT '';
ALTER TABLE contentfuel_launch ADD COLUMN claimed_at TEXT NOT NULL DEFAULT '';
ALTER TABLE contentfuel_launch ADD COLUMN posted_at TEXT NOT NULL DEFAULT '';
ALTER TABLE contentfuel_launch ADD COLUMN permalink TEXT NOT NULL DEFAULT '';
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0010_contentfuel_launch_media.sql');
