-- Migration 0004: Activation Key RPC and Moderation Helpers

-- ─── Key Activation RPC ────────────────────────────────────────────────
-- Atomically validates and redeems a single-use key
CREATE OR REPLACE FUNCTION activate_key(_raw_key TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _hash TEXT;
  _key_row RECORD;
  _user_id UUID;
  _expires_at TIMESTAMPTZ;
  _clean_key TEXT;
BEGIN
  _user_id := auth.uid();
  IF _user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'You must be signed in.');
  END IF;

  _clean_key := upper(trim(_raw_key));
  _hash := encode(digest(_clean_key, 'sha256'), 'hex');

  SELECT * INTO _key_row FROM activation_keys WHERE key_hash = _hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid activation key.');
  END IF;

  IF _key_row.is_used THEN
    RETURN jsonb_build_object('success', false, 'error', 'This activation key has already been used.');
  END IF;

  _expires_at := NOW() + (_key_row.expires_days || ' days')::interval;

  UPDATE activation_keys
  SET is_used = true, used_by_user_id = _user_id, used_at = NOW()
  WHERE id = _key_row.id;

  UPDATE profiles
  SET premium_tier = 'premium', premium_expires_at = _expires_at
  WHERE id = _user_id;

  RETURN jsonb_build_object('success', true, 'expires_at', _expires_at);
END;
$$;

-- Allow authenticated users to call activate_key
GRANT EXECUTE ON FUNCTION activate_key(TEXT) TO authenticated;

-- ─── Check Chat Status RPC ──────────────────────────────────────────────
-- Fast check if a user is currently banned or restricted
CREATE OR REPLACE FUNCTION check_chat_restriction(_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _ban RECORD;
BEGIN
  SELECT * INTO _ban FROM chat_bans
  WHERE user_id = _user_id
    AND (is_permanent = true OR banned_until > NOW())
  ORDER BY created_at DESC LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('is_restricted', true, 'banned_until', _ban.banned_until, 'is_permanent', _ban.is_permanent);
  END IF;

  RETURN jsonb_build_object('is_restricted', false);
END;
$$;

GRANT EXECUTE ON FUNCTION check_chat_restriction(UUID) TO authenticated;
