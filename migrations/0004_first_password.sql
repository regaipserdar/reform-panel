ALTER TABLE users ADD COLUMN mustChangePassword INTEGER NOT NULL DEFAULT 0 CHECK(mustChangePassword IN (0,1));
