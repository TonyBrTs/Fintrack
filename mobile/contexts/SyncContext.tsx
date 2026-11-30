import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CloudOff, RefreshCw } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import {
  flushOutbox,
  refreshPendingCount,
  subscribeSyncState,
  type SyncSnapshot,
} from "@/lib/offlineStore";

interface SyncContextValue extends SyncSnapshot {
  syncNow: (silent?: boolean) => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | undefined>(undefined);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { palette, notifyDataChanged } = useApp();
  const { session } = useAuth();
  const { toast } = useFeedback();
  const insets = useSafeAreaInsets();

  const [state, setState] = useState<SyncSnapshot>({
    isOffline: false,
    isSyncing: false,
    pendingCount: 0,
    lastSyncedAt: null,
  });

  useEffect(() => {
    const unsub = subscribeSyncState(setState);
    refreshPendingCount().catch(() => {});
    return unsub;
  }, []);

  const syncNow = useCallback(
    async (silent = true) => {
      if (!session) return;
      const result = await flushOutbox();
      if (result.synced > 0) {
        notifyDataChanged();
        if (!silent || result.remaining === 0) {
          toast(
            result.synced === 1
              ? "1 cambio sincronizado"
              : `${result.synced} cambios sincronizados`,
            "success"
          );
        }
      } else if (!silent && result.remaining > 0) {
        toast("Sin conexión. Se sincronizará automáticamente al reconectar.", "info");
      }
    },
    [session, notifyDataChanged, toast]
  );

  // Flush on login / app foreground
  useEffect(() => {
    if (!session) return;
    syncNow(true).catch(() => {});

    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        syncNow(true).catch(() => {});
      }
    });
    return () => sub.remove();
  }, [session, syncNow]);

  // Lightweight background retry every 15s ONLY while offline or with pending changes
  useEffect(() => {
    if (!session || (!state.isOffline && state.pendingCount === 0)) return;
    const timer = setInterval(() => {
      syncNow(true).catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [session, state.isOffline, state.pendingCount, syncNow]);

  const showBanner = Boolean(session) && (state.isOffline || state.pendingCount > 0 || state.isSyncing);

  return (
    <SyncContext.Provider value={{ ...state, syncNow }}>
      {children}
      {showBanner ? (
        <View
          pointerEvents="box-none"
          style={[styles.bannerWrap, { top: Math.max(insets.top, 8) + 6 }]}
        >
          <Pressable
            onPress={() => syncNow(false)}
            style={({ pressed }) => [
              styles.bannerPill,
              {
                backgroundColor: state.isSyncing ? palette.primary : "#1E293B",
                borderColor: state.isSyncing
                  ? "rgba(96, 165, 250, 0.55)"
                  : "rgba(245, 158, 11, 0.45)",
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            {state.isSyncing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : state.isOffline ? (
              <CloudOff size={14} color="#FBBF24" />
            ) : (
              <RefreshCw size={14} color="#60A5FA" />
            )}
            <Text style={styles.bannerText} numberOfLines={1}>
              {state.isSyncing
                ? "Sincronizando cambios..."
                : state.pendingCount > 0
                  ? `Sin conexión · ${state.pendingCount} ${
                      state.pendingCount === 1 ? "pendiente" : "pendientes"
                    }`
                  : "Modo sin conexión · Datos locales"}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSync must be used inside SyncProvider");
  return ctx;
}

const styles = StyleSheet.create({
  bannerWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    zIndex: 40,
  },
  bannerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  bannerText: {
    color: "#F8FAFC",
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
});
