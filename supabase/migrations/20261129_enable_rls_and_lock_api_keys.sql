-- Security hardening migration:
-- 1. Enable Row Level Security (RLS) on all core application tables in public schema.
-- 2. Lock down public.api_keys from Supabase PostgREST roles (anon, authenticated)
--    since API keys are managed exclusively by the Go backend.

-- Lock down api_keys completely from PostgREST client roles
ALTER TABLE IF EXISTS public.api_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.api_keys FROM anon, authenticated;

-- Enable RLS on core GORM-managed tables
ALTER TABLE IF EXISTS public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories ENABLE ROW LEVEL SECURITY;

-- Idempotently ensure owner-scoped policies exist on expenses, incomes, goals, categories
DO $$
DECLARE
  tbl text;
  pol text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['expenses', 'incomes', 'goals', 'categories']
  LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      pol := tbl || '_owner_all';
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public' AND tablename = tbl AND policyname = pol
      ) THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid()::text = user_id::text) WITH CHECK (auth.uid()::text = user_id::text)',
          pol, tbl
        );
      END IF;
    END IF;
  END LOOP;
END $$;

-- Harden trigger helper search_path (fixes Supabase Security Advisor warning)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
