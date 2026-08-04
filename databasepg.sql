-- PostgreSQL version of the schema
--
-- Run this once to create the tables (create the database itself first):
--   createdb post_system
--   psql -U your_user -d post_system -f database.sql
--
-- Unlike MySQL, PostgreSQL can't CREATE DATABASE and then switch into it
-- inside the same script (no USE statement), so create the database with
-- `createdb` (or `CREATE DATABASE post_system;` from psql) first, then run
-- this file against it.

-- ---- Enum types ----
-- PostgreSQL doesn't support inline ENUM(...) columns like MySQL; the
-- idiomatic equivalent is a named enum type, created once and reused.
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE user_status AS ENUM ('active', 'blocked');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE user_gender AS ENUM ('male', 'female', 'other');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE post_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE media_type AS ENUM ('photo', 'video');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ---- Trigger helper ----
-- MySQL's "ON UPDATE CURRENT_TIMESTAMP" has no direct equivalent in
-- PostgreSQL; a trigger that stamps updated_at on every UPDATE does the
-- same job. Defined once, attached to each table that needs it below.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---- users ----
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  status user_status NOT NULL DEFAULT 'active',

  -- Profile fields
  phone VARCHAR(30),
  profile_image VARCHAR(255),
  bio TEXT,
  education VARCHAR(255),
  age INT,
  gender user_gender,
  address VARCHAR(255),
  occupation VARCHAR(255),

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---- posts ----
CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(200),
  content TEXT,              -- text body, or caption for photo/video posts
  status post_status NOT NULL DEFAULT 'pending',
  admin_note VARCHAR(255),   -- optional reason on reject, shown to user
  reviewed_by INT,           -- admin id who approved/rejected
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

DROP TRIGGER IF EXISTS trg_posts_updated_at ON posts;
CREATE TRIGGER trg_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- One post can have any number of attached photos/videos
CREATE TABLE IF NOT EXISTS post_media (
  id SERIAL PRIMARY KEY,
  post_id INT NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  media_type media_type NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);
