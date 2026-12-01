import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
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
  const { notifyDataChanged } = useApp();
  const { session } = useAuth();
  const { toast } = useFeedback();

  const [state, setState] = useState<SyncSnapshot>({
    isOffline: false,
    isSyncing: false,
    pendingCount: 0,
    lastSyncedAt: null,
  });

  const prevOfflineRef = useRef<boolean | null>(null);

  useEffect(() => {
    const unsub = subscribeSyncState(setState);
    refreshPendingCount().catch(() => {});
    return unsub;
  }, []);

  // Show a brief non-intrusive toast ONLY when connection state changes (offline <-> online)
  useEffect(() => {
    if (!session) {
      prevOfflineRef.current = null;
      return;
    }

    const prev = prevOfflineRef.current;
    prevOfflineRef.current = state.isOffline;

    if (prev === null) {
      if (state.isOffline) {
        toast("Sin conexión · Trabajando en modo local", "info");
      }
      return;
    }

    if (!prev && state.isOffline) {
      toast("Sin conexión · Tus cambios se guardarán localmente", "info");
    } else if (prev && !state.isOffline && state.pendingCount === 0) {
      toast("Conexión recuperada · Todo sincronizado", "success");
    }
  }, [session, state.isOffline, state.pendingCount, toast]);

  const syncNow = useCallback(
    async (silent = true) => {
      if (!session) return;
      const result = await flushOutbox();
      if (result.synced > 0) {
        notifyDataChanged();
        toast(
          result.synced === 1
            ? "Conectado · 1 cambio sincronizado"
            : `Conectado · ${result.synced} cambios sincronizados`,
          "success"
        );
      } else if (result.reconnected) {
        notifyDataChanged();
      } else if (!silent && result.remaining > 0) {
        toast("Sin conexión. Reintentando cada 5 s...", "info");
      } else if (!silent && state.isOffline) {
        toast("Sin conexión. Reintentando cada 5 s...", "info");
      } else if (!silent && result.remaining === 0) {
        toast("Todo está sincronizado", "success");
      }
    },
    [session, state.isOffline, notifyDataChanged, toast]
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

  // Lightweight background retry every 5s ONLY while offline or with pending changes
  useEffect(() => {
    if (!session || (!state.isOffline && state.pendingCount === 0)) return;
    const timer = setInterval(() => {
      syncNow(true).catch(() => {});
    }, 5000);
    return () => clearInterval(timer);
  }, [session, state.isOffline, state.pendingCount, syncNow]);

  return <SyncContext.Provider value={{ ...state, syncNow }}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSync must be used inside SyncProvider");
  return ctx;
}
