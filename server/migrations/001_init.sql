-- Accounts
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, display TEXT NOT NULL, pass TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'kid' CHECK (role IN ('kid','mod')), banned INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
-- One row per course, one immutable row per published version
CREATE TABLE courses (id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, descr TEXT NOT NULL DEFAULT '', display TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]', visibility TEXT NOT NULL CHECK (visibility IN ('private','unlisted','public')), status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live','unpublished','removed')), comments_on INTEGER NOT NULL DEFAULT 1, staff_pick INTEGER NOT NULL DEFAULT 0, latest INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX courses_board ON courses(visibility, status, created);
CREATE INDEX courses_owner ON courses(owner);
CREATE TABLE revisions (course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, n INTEGER NOT NULL, body BLOB NOT NULL, thumb BLOB NOT NULL, thumb_type TEXT NOT NULL, strip BLOB, strip_type TEXT, frames INTEGER NOT NULL DEFAULT 0, riders INTEGER NOT NULL, secs REAL NOT NULL, strokes INTEGER NOT NULL, schema INTEGER NOT NULL, physics INTEGER NOT NULL, title TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (course_id, n));
CREATE TRIGGER revisions_frozen BEFORE UPDATE ON revisions BEGIN SELECT RAISE(ABORT, 'published versions never change'); END;
-- What people do. Primary keys stop anyone counting twice.
CREATE TABLE plays (course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, who TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (course_id, who, day)) WITHOUT ROWID;
CREATE TABLE favs (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY (user_id, course_id));
CREATE INDEX favs_course ON favs(course_id);
CREATE TABLE stickers (course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (course_id, user_id, kind));
CREATE TABLE follows (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, target INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, PRIMARY KEY (user_id, target));
CREATE TABLE blocks (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, target INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (user_id, target));
CREATE TABLE comments (id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live','removed')), created INTEGER NOT NULL);
CREATE INDEX comments_course ON comments(course_id, created);
