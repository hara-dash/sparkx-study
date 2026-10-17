-- Migration: create streak_savers and receipts tables + grant RPC

CREATE TABLE IF NOT EXISTS streak_savers (
  user_id bigint PRIMARY KEY,
  credits int NOT NULL DEFAULT 0,
  last_free_grant timestamptz
);

CREATE TABLE IF NOT EXISTS streak_saver_receipts (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL,
  receipt_text text,
  monetag_status text,
  verified boolean DEFAULT false,
  ip text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- SECURITY DEFINER function to enforce monthly free grant when called with NULL receipt
CREATE OR REPLACE FUNCTION grant_streak_saver(
  _user_id bigint,
  _receipt_text text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  now_ts timestamptz := now();
  existing_row streak_savers%ROWTYPE;
  monthly_limit_interval interval := interval '1 month';
BEGIN
  -- ensure row exists
  INSERT INTO streak_savers (user_id, credits)
    VALUES (_user_id, 0)
    ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO existing_row FROM streak_savers WHERE user_id = _user_id FOR UPDATE;

  IF _receipt_text IS NULL THEN
    -- free monthly grant
    IF existing_row.last_free_grant IS NOT NULL AND existing_row.last_free_grant + monthly_limit_interval > now_ts THEN
      RETURN false;
    END IF;

    UPDATE streak_savers
      SET credits = credits + 1,
          last_free_grant = now_ts
      WHERE user_id = _user_id;

    RETURN true;
  ELSE
    -- log the receipt for server-side verification
    INSERT INTO streak_saver_receipts (user_id, receipt_text, monetag_status, verified, created_at)
      VALUES (_user_id, _receipt_text, 'pending', false, now_ts);
    RETURN true;
  END IF;
END
$$;

-- IMPORTANT: revoke public execute and grant to your server role only
-- REVOKE EXECUTE ON FUNCTION grant_streak_saver(bigint, text) FROM public;
-- GRANT EXECUTE ON FUNCTION grant_streak_saver(bigint, text) TO your_backend_db_role;
