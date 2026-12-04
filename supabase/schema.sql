-- Supabase PostgreSQL schema for "Бажання" (woman-wishlist)
-- Run this script in Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Safe migration if `users` table already existed with NOT NULL email:
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_phone_unique'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_phone_unique UNIQUE (phone);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS wishlists (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  partner_name TEXT,
  occasion_note TEXT,
  edit_token TEXT NOT NULL UNIQUE,
  share_token TEXT NOT NULL UNIQUE,
  giver_email TEXT,
  giver_phone TEXT,
  giver_password_hash TEXT,
  giver_claimed_at BIGINT,
  created_at BIGINT NOT NULL
);

ALTER TABLE wishlists ADD COLUMN IF NOT EXISTS giver_email TEXT;
ALTER TABLE wishlists ADD COLUMN IF NOT EXISTS giver_phone TEXT;
ALTER TABLE wishlists ADD COLUMN IF NOT EXISTS giver_password_hash TEXT;
ALTER TABLE wishlists ADD COLUMN IF NOT EXISTS giver_claimed_at BIGINT;

CREATE TABLE IF NOT EXISTS gifts (
  id TEXT PRIMARY KEY,
  wishlist_id TEXT NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'product',
  category TEXT NOT NULL DEFAULT 'Інше',
  price INTEGER,
  currency TEXT NOT NULL DEFAULT 'UAH',
  url TEXT,
  image_url TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',
  note TEXT,
  status TEXT NOT NULL DEFAULT 'available',
  reserved_by_note TEXT,
  gifted_at BIGINT,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);
CREATE INDEX IF NOT EXISTS idx_gifts_wishlist_id ON gifts(wishlist_id);

-- Public storage bucket for uploaded gift photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('wishlist-images', 'wishlist-images', true)
ON CONFLICT (id) DO NOTHING;
