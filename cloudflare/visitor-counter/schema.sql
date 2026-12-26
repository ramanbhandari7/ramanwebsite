CREATE TABLE IF NOT EXISTS site_stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  page_views INTEGER NOT NULL DEFAULT 0 CHECK (page_views >= 0)
);

INSERT OR IGNORE INTO site_stats (id, page_views) VALUES (1, 0);
