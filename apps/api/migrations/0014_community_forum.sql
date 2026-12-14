PRAGMA foreign_keys = ON;

-- D1 Migration 0014: Community Hub (Exercises, Questions, Discussions & Threaded Comments)

CREATE TABLE IF NOT EXISTS community_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  post_type TEXT NOT NULL CHECK (post_type IN ('exercise', 'question', 'discussion', 'article')),
  title TEXT NOT NULL,
  body_md TEXT NOT NULL,
  hint_md TEXT NOT NULL DEFAULT '',
  solution_md TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT 'Chung',
  topic TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  tags_json TEXT NOT NULL DEFAULT '[]',
  image_url TEXT,
  context_type TEXT NOT NULL DEFAULT 'general' CHECK (context_type IN ('general', 'lesson', 'exam')),
  context_ref TEXT,
  context_title TEXT,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('student', 'teacher', 'admin')),
  author_class TEXT NOT NULL DEFAULT '',
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_locked INTEGER NOT NULL DEFAULT 0,
  is_solved INTEGER NOT NULL DEFAULT 0,
  accepted_comment_id TEXT,
  upvote_count INTEGER NOT NULL DEFAULT 0,
  comment_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS community_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES community_comments(id) ON DELETE CASCADE,
  comment_type TEXT NOT NULL DEFAULT 'comment' CHECK (comment_type IN ('comment', 'solution')),
  body_md TEXT NOT NULL,
  image_url TEXT,
  is_spoiler INTEGER NOT NULL DEFAULT 0,
  is_accepted INTEGER NOT NULL DEFAULT 0,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('student', 'teacher', 'admin')),
  author_class TEXT NOT NULL DEFAULT '',
  upvote_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS community_post_votes (
  post_id TEXT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS community_comment_votes (
  comment_id TEXT NOT NULL REFERENCES community_comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (comment_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_posts_feed
  ON community_posts(is_pinned DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_type_grade
  ON community_posts(post_type, grade, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_author
  ON community_posts(author_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_posts_context
  ON community_posts(context_type, context_ref);

CREATE INDEX IF NOT EXISTS idx_community_comments_post
  ON community_comments(post_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_community_comments_parent
  ON community_comments(parent_id, created_at ASC);
