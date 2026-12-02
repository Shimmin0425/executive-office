CREATE TABLE office_state (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, counters TEXT NOT NULL, avatar TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE office_records (owner TEXT NOT NULL, module TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(owner,module,id));
--> statement-breakpoint
CREATE TABLE office_revisions (owner TEXT NOT NULL, revision INTEGER NOT NULL, PRIMARY KEY(owner,revision));
