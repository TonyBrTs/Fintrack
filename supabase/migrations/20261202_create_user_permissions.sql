-- ===================================================================
-- Migración: Tabla de permisos por usuario (FinTrack)
-- Reemplaza el hardcode de correo en Vault y controla acceso a API Keys.
-- ===================================================================

-- 1. Crear tabla de permisos por usuario
CREATE TABLE IF NOT EXISTS public.user_permissions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  can_access_vault BOOLEAN NOT NULL DEFAULT FALSE,
  can_access_api_keys BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Trigger para updated_at
DROP TRIGGER IF EXISTS trg_user_permissions_updated_at ON public.user_permissions;
CREATE TRIGGER trg_user_permissions_updated_at
  BEFORE UPDATE ON public.user_permissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Habilitar RLS (solo lectura del propio usuario; nunca auto-modificable desde cliente)
ALTER TABLE public.user_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own permissions" ON public.user_permissions;
CREATE POLICY "Users can read their own permissions"
  ON public.user_permissions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. Otorgar permisos iniciales al propietario actual (idempotente)
INSERT INTO public.user_permissions (user_id, can_access_vault, can_access_api_keys)
SELECT id, TRUE, TRUE
FROM auth.users
WHERE lower(email) = 'brts2461@gmail.com'
ON CONFLICT (user_id) DO UPDATE
  SET can_access_vault = EXCLUDED.can_access_vault,
      can_access_api_keys = EXCLUDED.can_access_api_keys;

-- 5. Reemplazar políticas RESTRICTIVE hardcodeadas en vault_cards y vault_settings
DROP POLICY IF EXISTS "Vault cards require the authorized account" ON public.vault_cards;
DROP POLICY IF EXISTS "Vault cards require vault permission" ON public.vault_cards;
CREATE POLICY "Vault cards require vault permission"
  ON public.vault_cards AS RESTRICTIVE
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_permissions p
      WHERE p.user_id = (SELECT auth.uid())
        AND p.can_access_vault = TRUE
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_permissions p
      WHERE p.user_id = (SELECT auth.uid())
        AND p.can_access_vault = TRUE
    )
  );

DROP POLICY IF EXISTS "Vault settings require the authorized account" ON public.vault_settings;
DROP POLICY IF EXISTS "Vault settings require vault permission" ON public.vault_settings;
CREATE POLICY "Vault settings require vault permission"
  ON public.vault_settings AS RESTRICTIVE
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_permissions p
      WHERE p.user_id = (SELECT auth.uid())
        AND p.can_access_vault = TRUE
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_permissions p
      WHERE p.user_id = (SELECT auth.uid())
        AND p.can_access_vault = TRUE
    )
  );
