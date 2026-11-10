-- Migration 0006: Refer & Earn (Beta) + Bazaar Overrides
-- Adds referrals tracking table, profile referral_code column, and default app_config seeds.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS referral_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_referral_code_unique
  ON profiles (UPPER(referral_code))
  WHERE referral_code IS NOT NULL;

CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  code_used TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'qualified', 'revoked')),
  referee_focus_seconds INT NOT NULL DEFAULT 0,
  referrer_gift JSONB,
  referee_gift JSONB,
  qualified_at TIMESTAMPTZ,
  rewarded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT referrals_no_self_referral CHECK (referrer_id <> referee_id)
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON referrals (referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals (status);

ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "owner_full_access_referrals" ON referrals;
CREATE POLICY "owner_full_access_referrals" ON referrals
  FOR ALL
  USING (auth.uid() IN (SELECT unnest(owner_ids())));

DROP POLICY IF EXISTS "users_read_own_referrals" ON referrals;
CREATE POLICY "users_read_own_referrals" ON referrals
  FOR SELECT
  USING (auth.uid() = referrer_id OR auth.uid() = referee_id);

-- Seed default referral_config if absent
INSERT INTO app_config (key, value, updated_at)
VALUES (
  'referral_config',
  '{
    "enabled": true,
    "beta_badge": true,
    "headline": "Refer a Study Partner, Both Get Rewarded",
    "description": "Share your invite link. Once your friend signs up and finishes their first focus session, both of you unlock rewards automatically!",
    "min_focus_minutes": 5,
    "max_rewards_per_user": 50,
    "referrer_gift": { "orbs": 50, "pro_days": 0, "item_id": "", "custom_label": "" },
    "referee_gift": { "orbs": 50, "pro_days": 0, "item_id": "", "custom_label": "" }
  }'::jsonb,
  NOW()
)
ON CONFLICT (key) DO NOTHING;
