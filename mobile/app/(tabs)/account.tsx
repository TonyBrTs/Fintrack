import React, { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, type Href } from "expo-router";
import * as Updates from "expo-updates";
import {
  BookOpen,
  ChevronRight,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Key,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react-native";
import { useApp, ThemePreference } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { useSync } from "@/contexts/SyncContext";
import { useVault } from "@/contexts/VaultContext";
import { useResetScrollOnFocus } from "@/hooks/useResetScrollOnFocus";
import { BrandScreenHeader } from "@/components/fintrack/BrandScreenHeader";
import { ProfileModal } from "@/components/fintrack/ProfileModal";
import { SelectField } from "@/components/fintrack/SelectField";
import { TourTarget } from "@/components/fintrack/TourTarget";
import { UserAvatar } from "@/components/fintrack/UserAvatar";
import { CURRENCY_OPTIONS } from "@/lib/format";
import { clearUserCacheOnly, getOfflineStorageBytes } from "@/lib/offlineStore";

const THEMES: Array<{ key: ThemePreference; label: string }> = [
  { key: "dark", label: "Oscuro" },
  { key: "light", label: "Claro" },
  { key: "system", label: "Sistema" },
];

export default function AccountScreen() {
  const {
    palette,
    currency,
    setCurrency,
    themePreference,
    setThemePreference,
    dataVersion,
    openTutorial,
  } = useApp();
  const { user, signOut, permissions } = useAuth();
  const { confirm, toast } = useFeedback();
  const { isOffline, isSyncing, pendingCount, syncNow } = useSync();
  const { canUseVault } = useVault();
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  useResetScrollOnFocus(scrollRef);
  const [cacheBytes, setCacheBytes] = useState(0);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);

  const currentPatchTag = Updates.updateId ? Updates.updateId.slice(0, 8) : "base";

  const handleCheckUpdate = async () => {
    if (__DEV__ || !Updates.isEnabled) {
      toast("Solo disponible en la app instalada", "info");
      return;
    }
    setCheckingUpdate(true);
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        toast("Ya tienes la última versión", "success");
        return;
      }
      toast("Descargando actualización...", "info");
      const fetched = await Updates.fetchUpdateAsync();
      if (fetched.isNew) {
        toast("Aplicando actualización...", "success");
        await Updates.reloadAsync();
      } else {
        toast("Ya tienes la última versión", "success");
      }
    } catch {
      toast("No se pudo comprobar actualizaciones", "error");
    } finally {
      setCheckingUpdate(false);
    }
  };

  const refreshCacheSize = useCallback(() => {
    getOfflineStorageBytes(user?.id)
      .then(setCacheBytes)
      .catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    refreshCacheSize();
  }, [refreshCacheSize, dataVersion, pendingCount]);

  const formattedCacheSize =
    cacheBytes < 1024
      ? `${cacheBytes} B`
      : cacheBytes < 1024 * 1024
        ? `${(cacheBytes / 1024).toFixed(1)} KB`
        : `${(cacheBytes / (1024 * 1024)).toFixed(2)} MB`;

  const handleClearCache = () => {
    confirm({
      title: "Limpiar caché local",
      message:
        pendingCount > 0
          ? "Se limpiarán los datos cacheados sin borrar tus cambios pendientes por sincronizar."
          : "Se borrarán las copias locales. Al abrir cualquier pantalla se volverán a descargar.",
      confirmLabel: "Limpiar",
      onConfirm: async () => {
        await clearUserCacheOnly(user?.id);
        refreshCacheSize();
        toast("Caché local limpiada", "success");
      },
    });
  };

  const handleSignOut = () => {
    confirm({
      title: "Cerrar sesión",
      message: "¿Deseas salir de tu cuenta en este dispositivo?",
      confirmLabel: "Salir",
      destructive: true,
      onConfirm: () => signOut(),
    });
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
      <BrandScreenHeader
        title="Más"
        subtitle="HERRAMIENTAS Y AJUSTES"
        syncBadgeTourId="more-sync-badge"
      />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container}>

        <Pressable
          onPress={() => setProfileModalVisible(true)}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: palette.card,
              borderColor: palette.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View style={styles.rowHeader}>
            <UserAvatar user={user} size={46} />
            <View style={styles.flex}>
              <Text style={[styles.userEmail, { color: palette.text }]} numberOfLines={1}>
                {(user?.user_metadata?.full_name as string | undefined) || user?.email || "Usuario"}
              </Text>
              <Text style={[styles.meta, { color: palette.textMuted }]} numberOfLines={1}>
                {user?.email ?? "Cuenta personal"} · Toca para editar
              </Text>
            </View>
            <ChevronRight size={18} color={palette.textMuted} />
          </View>
        </Pressable>

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>HERRAMIENTAS</Text>

          <Pressable
            onPress={() => router.push("/reports" as Href)}
            style={({ pressed }) => [
              styles.navRow,
              { backgroundColor: palette.inputBg, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={[styles.navIcon, { backgroundColor: palette.incomeSoft }]}>
              <FileText size={18} color={palette.income} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.navTitle, { color: palette.text }]}>
                Reportes y Estados de Cuenta
              </Text>
              <Text style={[styles.navSub, { color: palette.textMuted }]}>
                Abrir en PDF o exportar a CSV para Excel
              </Text>
            </View>
            <ChevronRight size={18} color={palette.textMuted} />
          </Pressable>

          <TourTarget id="account-categories">
            <Pressable
              onPress={() => router.push("/categories" as Href)}
              style={({ pressed }) => [
                styles.navRow,
                { backgroundColor: palette.inputBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={[styles.navIcon, { backgroundColor: palette.primarySoft }]}>
                <Tag size={18} color={palette.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.navTitle, { color: palette.text }]}>
                  Categorías personalizadas
                </Text>
                <Text style={[styles.navSub, { color: palette.textMuted }]}>
                  Crear o eliminar categorías de gastos e ingresos
                </Text>
              </View>
              <ChevronRight size={18} color={palette.textMuted} />
            </Pressable>
          </TourTarget>

          {canUseVault ? (
            <Pressable
              onPress={() => router.push("/vault" as Href)}
              style={({ pressed }) => [
                styles.navRow,
                { backgroundColor: palette.inputBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={[styles.navIcon, { backgroundColor: palette.warningSoft }]}>
                <ShieldCheck size={18} color={palette.warning} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.navTitle, { color: palette.text }]}>
                  Bóveda Financiera
                </Text>
                <Text style={[styles.navSub, { color: palette.textMuted }]}>
                  Tarjetas protegidas con PIN y huella
                </Text>
              </View>
              <ChevronRight size={18} color={palette.textMuted} />
            </Pressable>
          ) : null}

          {permissions.canAccessApiKeys ? (
            <Pressable
              onPress={() => router.push("/api-keys" as Href)}
              style={({ pressed }) => [
                styles.navRow,
                { backgroundColor: palette.inputBg, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <View style={[styles.navIcon, { backgroundColor: palette.primarySoft }]}>
                <Key size={18} color={palette.text} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.navTitle, { color: palette.text }]}>
                  Claves de acceso
                </Text>
                <Text style={[styles.navSub, { color: palette.textMuted }]}>
                  Administra claves para integraciones externas
                </Text>
              </View>
              <ChevronRight size={18} color={palette.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>AYUDA Y APLICACIÓN</Text>

          <Pressable
            onPress={openTutorial}
            style={({ pressed }) => [
              styles.navRow,
              { backgroundColor: palette.inputBg, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <View style={[styles.navIcon, { backgroundColor: palette.primarySoft }]}>
              <BookOpen size={18} color={palette.accentBar} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.navTitle, { color: palette.text }]}>
                Ver tutorial de la app
              </Text>
              <Text style={[styles.navSub, { color: palette.textMuted }]}>
                Recorrido guiado por Resumen, Fijos, Metas y Reportes
              </Text>
            </View>
            <ChevronRight size={18} color={palette.textMuted} />
          </Pressable>

          <Pressable
            onPress={handleCheckUpdate}
            disabled={checkingUpdate}
            style={({ pressed }) => [
              styles.navRow,
              { backgroundColor: palette.inputBg, opacity: pressed || checkingUpdate ? 0.78 : 1 },
            ]}
          >
            <View style={[styles.navIcon, { backgroundColor: palette.primarySoft }]}>
              {checkingUpdate ? (
                <ActivityIndicator size="small" color={palette.accentBar} />
              ) : (
                <Download size={18} color={palette.accentBar} />
              )}
            </View>
            <View style={styles.flex}>
              <Text style={[styles.navTitle, { color: palette.text }]}>
                {checkingUpdate ? "Buscando actualización..." : "Buscar actualización"}
              </Text>
              <Text style={[styles.navSub, { color: palette.textMuted }]}>
                Parche activo: {currentPatchTag}
              </Text>
            </View>
            <ChevronRight size={18} color={palette.textMuted} />
          </Pressable>
        </View>

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>MONEDA PRINCIPAL</Text>
          <SelectField
            sheetTitle="Moneda principal"
            value={currency}
            options={CURRENCY_OPTIONS}
            onChange={setCurrency}
            searchable
            searchPlaceholder="Buscar país o moneda..."
          />
        </View>

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.inlineTitle}>
            {themePreference === "light" ? (
              <Sun size={16} color={palette.textMuted} />
            ) : (
              <Moon size={16} color={palette.textMuted} />
            )}
            <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>APARIENCIA</Text>
          </View>
          <View style={styles.chipRow}>
            {THEMES.map((item) => {
              const active = themePreference === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setThemePreference(item.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.primary : palette.inputBg,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.primaryText : palette.text },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.rowHeader}>
            {isOffline ? (
              <CloudOff size={16} color={palette.warning} />
            ) : (
              <Cloud size={16} color={palette.income} />
            )}
            <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
              SINCRONIZACIÓN Y CACHÉ
            </Text>
          </View>
          <View style={styles.syncInfoRow}>
            <View style={styles.flex}>
              <Text style={[styles.navTitle, { color: palette.text }]}>
                {isSyncing
                  ? "Sincronizando..."
                  : pendingCount > 0
                    ? `${pendingCount} ${pendingCount === 1 ? "cambio pendiente" : "cambios pendientes"}`
                    : isOffline
                      ? "Sin conexión (modo local)"
                      : "Todo sincronizado"}
              </Text>
              <Text style={[styles.navSub, { color: palette.textMuted }]}>
                Espacio local usado: {formattedCacheSize}
              </Text>
            </View>
          </View>
          <View style={styles.chipRow}>
            <Pressable
              onPress={async () => {
                await syncNow(false);
                refreshCacheSize();
              }}
              disabled={isSyncing}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: palette.primarySoft,
                  borderColor: palette.accentBar,
                  opacity: pressed || isSyncing ? 0.7 : 1,
                  flexDirection: "row",
                  gap: 6,
                },
              ]}
            >
              <RefreshCw size={14} color={palette.accentBar} />
              <Text style={[styles.chipText, { color: palette.accentBar }]}>Sincronizar</Text>
            </Pressable>
            <Pressable
              onPress={handleClearCache}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: palette.inputBg,
                  borderColor: palette.border,
                  opacity: pressed ? 0.7 : 1,
                  flexDirection: "row",
                  gap: 6,
                },
              ]}
            >
              <Trash2 size={14} color={palette.textMuted} />
              <Text style={[styles.chipText, { color: palette.textMuted }]}>Limpiar caché</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [
            styles.logoutBtn,
            {
              backgroundColor: palette.expenseSoft,
              borderColor: palette.expense,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <LogOut size={18} color={palette.expense} />
          <Text style={[styles.logoutText, { color: palette.expense }]}>Cerrar sesión</Text>
        </Pressable>
      </ScrollView>
      <ProfileModal
        visible={profileModalVisible}
        onClose={() => setProfileModalVisible(false)}
      />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  userEmail: {
    fontSize: 15,
    fontFamily: "Manrope_700Bold",
  },
  meta: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
    marginTop: 2,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    padding: 12,
    gap: 12,
    minHeight: 58,
  },
  navIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  navSub: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
    marginTop: 1,
  },
  inlineTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.8,
  },
  syncInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  apiUrl: {
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  roadmapItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  roadmapText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Manrope_400Regular",
    lineHeight: 19,
  },
  logoutBtn: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 6,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Manrope_700Bold",
  },
});
