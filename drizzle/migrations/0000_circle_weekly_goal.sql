ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS weekly_goal_hours integer
  CHECK (weekly_goal_hours IS NULL OR weekly_goal_hours BETWEEN 1 AND 5000);