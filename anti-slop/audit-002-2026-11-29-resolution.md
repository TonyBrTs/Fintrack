# Resolución antislop — FinTrack Mobile (002)

- **Fecha:** 2026-11-29
- **Auditoría base:** `anti-slop/audit-002-2026-11-29.md`
- **Hallazgos corregidos:** 1, 2, 3, 4, 5, 6, 7 (todos)

## Cambios realizados

1. **#1 (`CONEXIÓN API`)**: Eliminada la tarjeta de URL del servidor backend y sus imports no utilizados (`Server`, `getApiBaseUrl`, `monoFontFamily`) en `mobile/app/(tabs)/account.tsx`.
2. **#2 (`Supabase Auth`)**: Cambiado a `"Cuenta personal"` en `mobile/app/(tabs)/account.tsx`.
3. **#3 (`Supabase` en Bóveda)**: Cambiado a `"La Bóveda financiera solo está disponible para la cuenta propietaria."` en `mobile/app/vault.tsx`.
4. **#4 (Jerga `AES-256` / `AES-256-GCM` / `Android Keystore`)**: Reemplazados por texto natural en `account.tsx`, `vault.tsx` y `AddVaultCardModal.tsx`.
5. **#5 (`n8n` / `Telegram Bot` / `Script`)**: Reemplazados por `"Claves de acceso"` / `"Administra claves para integraciones externas"` y placeholder neutral en `account.tsx` y `api-keys.tsx`.
6. **#6 (`—` em dash)**: Reemplazados por `"-"` en `mobile/components/fintrack/VaultCardItem.tsx`.
7. **#7 (`FinTrack Mobile` / `FinTrack Web`)**: Unificados como `"FinTrack"` y `"Ingresa tu PIN para desbloquear tus tarjetas."` en `reportExport.ts` y `vault.tsx`.

## Verificación
- `npx tsc --noEmit`: sin errores (`TSC_OK`).
- Re-escaneo de textos visibles en `mobile/`: `0` emojis, `0` menciones a herramientas/tecnologías internas y `0` guiones largos `—`.
