import React, { createContext, useContext, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import { clearUserOfflineData } from "@/lib/offlineStore";
import { supabase } from "@/lib/supabase";

WebBrowser.maybeCompleteAuthSession();

function extractAuthParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const parts = url.split("#");
  const queryPart = parts[0].includes("?") ? parts[0].split("?")[1] : "";
  const hashPart = parts[1] ?? "";

  for (const segment of [queryPart, hashPart]) {
    if (!segment) continue;
    for (const pair of segment.split("&")) {
      const idx = pair.indexOf("=");
      if (idx === -1) continue;
      const k = decodeURIComponent(pair.slice(0, idx));
      const v = decodeURIComponent(pair.slice(idx + 1).replace(/\+/g, " "));
      params[k] = v;
    }
  }
  return params;
}

export interface UserPermissions {
  canAccessVault: boolean;
  canAccessApiKeys: boolean;
  loading: boolean;
}

export interface ActiveSession {
  id: string;
  user_agent: string;
  ip: string;
  created_at: string;
  updated_at: string;
  is_current: boolean;
}

const DEFAULT_PERMISSIONS: UserPermissions = {
  canAccessVault: false,
  canAccessApiKeys: false,
  loading: false,
};

function getPermissionsCacheKey(userId: string): string {
  return `fintrack_user_permissions_${userId}`;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  permissions: UserPermissions;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updateProfileName: (fullName: string) => Promise<{ error?: string }>;
  updateProfileAvatar: (bytes: Uint8Array, mimeType: string) => Promise<{ error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string }>;
  getActiveSessions: () => Promise<{ data: ActiveSession[]; error?: string }>;
  revokeSession: (sessionId: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  signOutAllDevices: () => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState<UserPermissions>({
    canAccessVault: false,
    canAccessApiKeys: false,
    loading: true,
  });

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    let active = true;
    if (!userId) {
      setPermissions(DEFAULT_PERMISSIONS);
      return;
    }

    (async () => {
      try {
        const cachedRaw = await AsyncStorage.getItem(getPermissionsCacheKey(userId));
        if (active && cachedRaw) {
          const cached = JSON.parse(cachedRaw) as Partial<UserPermissions>;
          setPermissions({
            canAccessVault: Boolean(cached.canAccessVault),
            canAccessApiKeys: Boolean(cached.canAccessApiKeys),
            loading: false,
          });
        }
      } catch {}

      try {
        const { data, error } = await supabase
          .from("user_permissions")
          .select("can_access_vault, can_access_api_keys")
          .eq("user_id", userId)
          .maybeSingle();

        if (!active) return;
        if (!error) {
          const next: UserPermissions = {
            canAccessVault: Boolean(data?.can_access_vault),
            canAccessApiKeys: Boolean(data?.can_access_api_keys),
            loading: false,
          };
          setPermissions(next);
          await AsyncStorage.setItem(getPermissionsCacheKey(userId), JSON.stringify(next)).catch(
            () => {}
          );
        } else {
          setPermissions((prev) => ({ ...prev, loading: false }));
        }
      } catch {
        if (active) {
          setPermissions((prev) => ({ ...prev, loading: false }));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [userId]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    return {};
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: fullName ? { data: { full_name: fullName.trim() } } : undefined,
    });
    if (error) {
      return { error: error.message };
    }
    return {};
  };

  const signInWithGoogle = async () => {
    try {
      const redirectTo = Linking.createURL("auth/callback");
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });
      if (error || !data?.url) {
        return { error: error?.message || "No se pudo iniciar sesión con Google." };
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === "cancel" || result.type === "dismiss") {
        return {};
      }
      if (result.type !== "success" || !result.url) {
        return { error: "No se completó la autenticación con Google." };
      }

      const params = extractAuthParams(result.url);
      if (params.error_description || params.error) {
        return { error: params.error_description || params.error };
      }

      if (params.code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(params.code);
        if (exchangeError) return { error: exchangeError.message };
        return {};
      }

      if (params.access_token && params.refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: params.access_token,
          refresh_token: params.refresh_token,
        });
        if (sessionError) return { error: sessionError.message };
        return {};
      }

      return { error: "No se recibieron las credenciales de Google." };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Error al iniciar sesión con Google.",
      };
    }
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) return { error: error.message };
    return {};
  };

  const updateProfileName = async (fullName: string) => {
    const trimmed = fullName.trim();
    if (!trimmed) return { error: "Escribe un nombre válido." };
    const { data, error } = await supabase.auth.updateUser({
      data: { full_name: trimmed },
    });
    if (error) return { error: error.message };
    if (data.user) {
      setSession((prev) => (prev ? { ...prev, user: data.user } : prev));
    }
    return {};
  };

  const updateProfileAvatar = async (bytes: Uint8Array, mimeType: string) => {
    const uid = session?.user?.id;
    if (!uid) return { error: "Sesión no activa." };
    const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
    const filePath = `${uid}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(filePath, bytes, { contentType: mimeType, upsert: true });
    if (uploadErr) return { error: uploadErr.message };

    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(filePath);
    const cacheBustedUrl = `${pub.publicUrl}?v=${Date.now()}`;
    const { data, error } = await supabase.auth.updateUser({
      data: { avatar_url: cacheBustedUrl },
    });
    if (error) return { error: error.message };
    if (data.user) {
      setSession((prev) => (prev ? { ...prev, user: data.user } : prev));
    }
    return {};
  };

  const updatePassword = async (newPassword: string) => {
    if (newPassword.length < 8) {
      return { error: "La contraseña debe tener al menos 8 caracteres." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };
    return {};
  };

  const clearLocalAuthData = async (uid: string | undefined) => {
    if (uid) {
      await SecureStore.deleteItemAsync(`fintrack_vault_bio_pin_${uid}`).catch(() => {});
      await AsyncStorage.removeItem(`fintrack_vault_bio_flag_${uid}`).catch(() => {});
      await AsyncStorage.removeItem(getPermissionsCacheKey(uid)).catch(() => {});
      await clearUserOfflineData(uid).catch(() => {});
    }
    setPermissions(DEFAULT_PERMISSIONS);
    await SecureStore.deleteItemAsync("fintrack_vault_biometric_pin").catch(() => {});
  };

  const getActiveSessions = async (): Promise<{ data: ActiveSession[]; error?: string }> => {
    const { data, error } = await supabase.rpc("get_my_active_sessions");
    if (error) return { data: [], error: error.message };
    return { data: Array.isArray(data) ? (data as ActiveSession[]) : [] };
  };

  const revokeSession = async (sessionId: string): Promise<{ error?: string }> => {
    const { error } = await supabase.rpc("revoke_my_session", { p_session_id: sessionId });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    await clearLocalAuthData(session?.user?.id);
    await supabase.auth.signOut();
  };

  const signOutAllDevices = async () => {
    await clearLocalAuthData(session?.user?.id);
    const { error } = await supabase.auth.signOut({ scope: "global" });
    if (error) return { error: error.message };
    return {};
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        permissions,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        updateProfileName,
        updateProfileAvatar,
        updatePassword,
        getActiveSessions,
        revokeSession,
        signOut,
        signOutAllDevices,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
