-- ===================================================================
-- Migración: Endurecimiento de FKs, CHECKs y verificación de RLS
-- Proyecto: FinTrack (Supabase PostgreSQL)
-- Segura e idempotente: puede ejecutarse más de una vez sin error.
-- ===================================================================

-- -------------------------------------------------------------------
-- 1. Limpiar posibles filas huérfanas (solo si existiera un user_id
--    que ya no está en auth.users) antes de crear las claves foráneas
-- -------------------------------------------------------------------
DELETE FROM public.categories c
WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = c.user_id);

DELETE FROM public.api_keys k
WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = k.user_id);

-- -------------------------------------------------------------------
-- 2. Agregar claves foráneas faltantes (Punto #3)
-- -------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'categories_user_id_fkey'
      AND conrelid = 'public.categories'::regclass
  ) THEN
    ALTER TABLE public.categories
      ADD CONSTRAINT categories_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'api_keys_user_id_fkey'
      AND conrelid = 'public.api_keys'::regclass
  ) THEN
    ALTER TABLE public.api_keys
      ADD CONSTRAINT api_keys_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- -------------------------------------------------------------------
-- 3. Replicar CHECKs de recurring_incomes en recurring_expenses (Punto #4)
--    (Acepta NULL o '' en biweekly_type para frecuencias no quincenales)
-- -------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_recurring_expenses_frequency'
      AND conrelid = 'public.recurring_expenses'::regclass
  ) THEN
    ALTER TABLE public.recurring_expenses
      ADD CONSTRAINT chk_recurring_expenses_frequency
      CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'yearly'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_recurring_expenses_biweekly_type'
      AND conrelid = 'public.recurring_expenses'::regclass
  ) THEN
    ALTER TABLE public.recurring_expenses
      ADD CONSTRAINT chk_recurring_expenses_biweekly_type
      CHECK (
        biweekly_type IS NULL
        OR biweekly_type = ''
        OR biweekly_type IN ('15_and_last_day', 'every_15_days')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_recurring_expenses_dates'
      AND conrelid = 'public.recurring_expenses'::regclass
  ) THEN
    ALTER TABLE public.recurring_expenses
      ADD CONSTRAINT chk_recurring_expenses_dates
      CHECK (end_date IS NULL OR end_date >= start_date);
  END IF;
END $$;

-- -------------------------------------------------------------------
-- 4. Verificación rápida de RLS y políticas activas en las 9 tablas
--    (Solo lectura: devuelve el resumen al final de la ejecución)
-- -------------------------------------------------------------------
SELECT
  t.tablename AS tabla,
  t.rowsecurity AS rls_activo,
  COALESCE(
    string_agg(p.policyname || ' (' || p.cmd || ')', ', ' ORDER BY p.policyname),
    'SIN POLÍTICAS (bloqueada a clientes)'
  ) AS politicas
FROM pg_tables t
LEFT JOIN pg_policies p
  ON p.schemaname = t.schemaname AND p.tablename = t.tablename
WHERE t.schemaname = 'public'
  AND t.tablename IN (
    'expenses',
    'incomes',
    'goals',
    'categories',
    'api_keys',
    'recurring_expenses',
    'recurring_incomes',
    'vault_cards',
    'vault_settings'
  )
GROUP BY t.tablename, t.rowsecurity
ORDER BY t.tablename;
