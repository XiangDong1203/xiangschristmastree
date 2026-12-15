CREATE TABLE letters (
  id TEXT PRIMARY KEY,
  author TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  owner_hash TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE send_limits (
  bucket TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  uses INTEGER NOT NULL
);
