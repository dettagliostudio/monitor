-- SQLite cannot alter a CHECK constraint, so the table is rebuilt.
-- defer_foreign_keys keeps monitor_notifications rows (ON DELETE CASCADE) intact
-- while the old table is dropped and the new one takes its name.
PRAGMA defer_foreign_keys = ON;

CREATE TABLE notification_channels_new (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('webhook', 'slack', 'discord', 'webpush', 'telegram')),
  name TEXT NOT NULL,
  config TEXT NOT NULL,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

INSERT INTO notification_channels_new (id, type, name, config, active, created_at)
  SELECT id, type, name, config, active, created_at FROM notification_channels;

DROP TABLE notification_channels;

ALTER TABLE notification_channels_new RENAME TO notification_channels;
