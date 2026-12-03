"use client";

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { User, Session, AuthError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";

export type AuthModalMode = "login" | "register" | "forgot_password" | "update_password";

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

interface AuthContextType {
  user: User | null;
  session: Session | null;
  token: string | null;
  isLoading: boolean;
  permissions: UserPermissions;
  signInWithEmail: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ error: AuthError | null; needsEmailConfirmation?: boolean }>;
  signInWithGoogle: () => Promise<{ error: AuthError | null }>;
  resetPasswordForEmail: (email: string) => Promise<{ error: AuthError | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: AuthError | null }>;
  updateProfileName: (fullName: string) => Promise<{ error: AuthError | null }>;
  updateProfileAvatar: (file: File) => Promise<{ error: string | null }>;
  getActiveSessions: () => Promise<{ data: ActiveSession[]; error: string | null }>;
  revokeSession: (sessionId: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  signOutAllDevices: () => Promise<{ error: AuthError | null }>;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [permissions, setPermissions] = useState<UserPermissions>({
    canAccessVault: false,
    canAccessApiKeys: false,
    loading: true,
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>("login");

  useEffect(() => {
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setToken(session?.access_token ?? null);
      setIsLoading(false);
    });

    // 2. Listen for auth changes (token refresh, sign in, sign out, password recovery)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      const nextToken = session?.access_token ?? null;

      // Preserve user object reference if user identity and metadata haven't changed
      // This prevents all pages and hooks from re-triggering fetches when switching browser tabs
      setUser((prevUser) => {
        if (!prevUser && !nextUser) return null;
        if (
          prevUser &&
          nextUser &&
          prevUser.id === nextUser.id &&
          prevUser.updated_at === nextUser.updated_at
        ) {
          return prevUser;
        }
        return nextUser;
      });

      setSession((prevSession) => {
        if (!prevSession && !session) return null;
        if (
          prevSession &&
          session &&
          prevSession.access_token === nextToken &&
          prevSession.user?.id === nextUser?.id
        ) {
          return prevSession;
        }
        return session;
      });

      setToken((prevToken) => (prevToken === nextToken ? prevToken : nextToken));
      setIsLoading(false);

      if (event === "PASSWORD_RECOVERY") {
        setAuthModalMode("update_password");
        setIsAuthModalOpen(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setPermissions(DEFAULT_PERMISSIONS);
      return;
    }

    setPermissions((prev) => ({ ...prev, loading: true }));
    supabase
      .from("user_permissions")
      .select("can_access_vault, can_access_api_keys")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setPermissions(DEFAULT_PERMISSIONS);
          return;
        }
        setPermissions({
          canAccessVault: Boolean(data.can_access_vault),
          canAccessApiKeys: Boolean(data.can_access_api_keys),
          loading: false,
        });
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let lastToastTime = 0;

    const handleUnauthorized = () => {
      const now = Date.now();
      if (now - lastToastTime > 3000) {
        lastToastTime = now;
        toast.error("Tu sesión ha expirado o necesitas iniciar sesión.", {
          id: "auth-session-expired",
        });
      }
      setAuthModalMode("login");
      setIsAuthModalOpen(true);
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (!error && data.session) {
      setSession(data.session);
      setUser(data.user);
      setToken(data.session.access_token);
      setIsAuthModalOpen(false);
    }

    return { error };
  };

  const signUpWithEmail = async (email: string, password: string, fullName?: string) => {
    const trimmedEmail = email.trim();
    const trimmedName = fullName?.trim() || "";

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          full_name: trimmedName,
        },
      },
    });

    if (!error && data.session) {
      setSession(data.session);
      setUser(data.user);
      setToken(data.session.access_token);
      setIsAuthModalOpen(false);
      return { error: null, needsEmailConfirmation: false };
    }

    // Supabase masks duplicate user registrations when email confirmation is enabled by returning empty identities:
    if (!error && data.user && (!data.user.identities || data.user.identities.length === 0)) {
      return {
        error: {
          message: "User already registered",
          name: "AuthApiError",
          status: 400,
        } as unknown as AuthError,
        needsEmailConfirmation: false,
      };
    }

    // If confirmation email is enabled in Supabase
    if (!error && data.user && !data.session) {
      return { error: null, needsEmailConfirmation: true };
    }

    return { error, needsEmailConfirmation: false };
  };

  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });
      return { error };
    } finally {
      setIsLoading(false);
    }
  };

  const resetPasswordForEmail = async (email: string) => {
    const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl,
    });
    return { error };
  };

  const updatePassword = async (newPassword: string) => {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (!error && data.user) {
      setUser(data.user);
    }
    return { error };
  };

  const updateProfileName = async (fullName: string) => {
    const trimmed = fullName.trim();
    const { data, error } = await supabase.auth.updateUser({
      data: { full_name: trimmed },
    });
    if (!error && data.user) {
      setUser(data.user);
    }
    return { error };
  };

  const updateProfileAvatar = async (file: File): Promise<{ error: string | null }> => {
    const uid = session?.user?.id;
    if (!uid) return { error: "Not authenticated" };
    if (file.size > 5 * 1024 * 1024) return { error: "Max file size is 5 MB" };
    const ext =
      file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const filePath = `${uid}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { contentType: file.type || "image/jpeg", upsert: true });
    if (uploadErr) return { error: uploadErr.message };

    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(filePath);
    const cacheBustedUrl = `${pub.publicUrl}?v=${Date.now()}`;
    const { data, error } = await supabase.auth.updateUser({
      data: { avatar_url: cacheBustedUrl },
    });
    if (error) return { error: error.message };
    if (data.user) {
      setUser(data.user);
    }
    return { error: null };
  };

  const getActiveSessions = async (): Promise<{ data: ActiveSession[]; error: string | null }> => {
    const { data, error } = await supabase.rpc("get_my_active_sessions");
    if (error) return { data: [], error: error.message };
    return { data: Array.isArray(data) ? (data as ActiveSession[]) : [], error: null };
  };

  const revokeSession = async (sessionId: string): Promise<{ error: string | null }> => {
    const { error } = await supabase.rpc("revoke_my_session", { p_session_id: sessionId });
    if (error) return { error: error.message };
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setToken(null);
    setPermissions(DEFAULT_PERMISSIONS);
  };

  const signOutAllDevices = async () => {
    const { error } = await supabase.auth.signOut({ scope: "global" });
    if (!error) {
      setUser(null);
      setSession(null);
      setToken(null);
      setPermissions(DEFAULT_PERMISSIONS);
    }
    return { error };
  };

  const openAuthModal = (mode: AuthModalMode = "login") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const value = useMemo(
    () => ({
      user,
      session,
      token,
      isLoading,
      permissions,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      resetPasswordForEmail,
      updatePassword,
      updateProfileName,
      updateProfileAvatar,
      getActiveSessions,
      revokeSession,
      signOut,
      signOutAllDevices,
      isAuthModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      setAuthModalMode,
    }),
    [user, session, token, isLoading, permissions, isAuthModalOpen, authModalMode]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
