-- ============================================================================
-- BeastMode AI — Single Source of Truth Cloud State Table (Supabase PostgreSQL)
-- Run this script ONCE in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_cloud_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  active_plan JSONB,
  plan_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  weight_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  check_ins JSONB NOT NULL DEFAULT '[]'::jsonb,
  prefs JSONB NOT NULL DEFAULT '{}'::jsonb,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_cloud_state_email
  ON public.user_cloud_state (lower(email));

ALTER TABLE public.user_cloud_state ENABLE ROW LEVEL SECURITY;

-- Strict Row-Level Security: each user can ONLY access their own auth.uid() row
DROP POLICY IF EXISTS "Users can select own cloud state" ON public.user_cloud_state;
CREATE POLICY "Users can select own cloud state"
  ON public.user_cloud_state FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own cloud state" ON public.user_cloud_state;
CREATE POLICY "Users can insert own cloud state"
  ON public.user_cloud_state FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own cloud state" ON public.user_cloud_state;
CREATE POLICY "Users can update own cloud state"
  ON public.user_cloud_state FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own cloud state" ON public.user_cloud_state;
CREATE POLICY "Users can delete own cloud state"
  ON public.user_cloud_state FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_cloud_state TO authenticated;
