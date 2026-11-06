-- Migration: SparkX Feature Expansion
-- Add new tables for: Freemium Keys, Community Moderation, Announcements
-- Adds columns to profiles table

-- ─── Activation Keys ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS activation_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_hash TEXT UNIQUE NOT NULL,
  display_prefix TEXT,
  expires_days INT DEFAULT 365,
  is_used BOOLEAN DEFAULT false,
  used_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  note TEXT
);

-- RLS: only owners can read/write keys
ALTER TABLE activation_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_full_access_keys" ON activation_keys
  USING (auth.uid() IN (SELECT unnest(owner_ids())));

-- ─── Chat Moderation ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  strike_count INT DEFAULT 0,
  last_violation_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chat_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_read_flags" ON chat_flags FOR SELECT
  USING (auth.uid() IN (SELECT unnest(owner_ids())));
CREATE POLICY "user_own_flags" ON chat_flags FOR ALL
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS chat_bans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  banned_until TIMESTAMPTZ,
  is_permanent BOOLEAN DEFAULT false,
  reason TEXT,
  banned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chat_bans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_full_bans" ON chat_bans FOR ALL
  USING (auth.uid() IN (SELECT unnest(owner_ids())));
CREATE POLICY "user_read_own_ban" ON chat_bans FOR SELECT
  USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS chat_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  circle_id UUID REFERENCES groups(id) ON DELETE SET NULL,
  message_content TEXT,
  violation_type TEXT DEFAULT 'bad_word',
  severity INT DEFAULT 1,
  reviewed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE chat_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_full_reports" ON chat_reports FOR ALL
  USING (auth.uid() IN (SELECT unnest(owner_ids())));
CREATE POLICY "user_insert_report" ON chat_reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ─── Announcements ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_exam TEXT DEFAULT 'all',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_full_announcements" ON announcements FOR ALL
  USING (auth.uid() IN (SELECT unnest(owner_ids())));
CREATE POLICY "all_read_active_announcements" ON announcements FOR SELECT
  USING (is_active = true);

-- ─── Profiles additions ────────────────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS chat_rules_accepted_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS premium_tier TEXT DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS premium_expires_at TIMESTAMPTZ;

-- ─── app_config seed: freemium OFF by default ──────────────────────────
INSERT INTO app_config (key, value, updated_at)
VALUES ('freemium_enabled', 'false'::jsonb, NOW())
ON CONFLICT (key) DO NOTHING;
