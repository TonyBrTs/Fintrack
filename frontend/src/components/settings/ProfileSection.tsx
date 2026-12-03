"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  RefreshCw,
  Shield,
  Smartphone,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth, type ActiveSession } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";

function describeDevice(ua: string, isEs: boolean): { title: string; isMobile: boolean } {
  const s = (ua || "").toLowerCase();
  if (!s) return { title: isEs ? "Dispositivo desconocido" : "Unknown device", isMobile: false };
  if (s.includes("okhttp") || s.includes("dalvik")) {
    return { title: "FinTrack App · Android", isMobile: true };
  }
  if (s.includes("cfnetwork") || (s.includes("expo") && s.includes("ios"))) {
    return { title: "FinTrack App · iOS", isMobile: true };
  }

  let browser = isEs ? "Navegador web" : "Web browser";
  if (s.includes("opr/") || s.includes("opera")) browser = "Opera";
  else if (s.includes("edg/")) browser = "Edge";
  else if (s.includes("firefox/")) browser = "Firefox";
  else if (s.includes("chrome/") || s.includes("crios/")) browser = "Chrome";
  else if (s.includes("safari/")) browser = "Safari";

  let os = "";
  let isMobile = false;
  if (s.includes("android")) {
    os = "Android";
    isMobile = true;
  } else if (s.includes("iphone") || s.includes("ipad")) {
    os = s.includes("ipad") ? "iPad" : "iPhone";
    isMobile = true;
  } else if (s.includes("windows")) {
    os = "Windows";
  } else if (s.includes("mac os") || s.includes("macintosh")) {
    os = "macOS";
  } else if (s.includes("linux")) {
    os = "Linux";
  }

  return { title: os ? `${browser} · ${os}` : browser, isMobile };
}

function formatRelativeTime(iso: string, isEs: boolean): string {
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return isEs ? "Activo ahora" : "Active now";
  if (diffMin < 60) return isEs ? `Hace ${diffMin} min` : `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return isEs ? `Hace ${diffH} h` : `${diffH}h ago`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 7) return isEs ? `Hace ${diffD} d` : `${diffD}d ago`;
  return new Date(iso).toLocaleDateString(isEs ? "es-CR" : "en-US");
}

interface ProfileSectionProps {
  onCloseDrawer?: () => void;
}

export function ProfileSection({ onCloseDrawer }: ProfileSectionProps) {
  const {
    user,
    updateProfileName,
    updateProfileAvatar,
    getActiveSessions,
    revokeSession,
    openAuthModal,
    signOutAllDevices,
  } = useAuth();
  const { language } = useSettings();
  const isEs = language === "es";

  const currentName = (user?.user_metadata?.full_name as string | undefined) || "";
  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const primaryProvider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const isGoogleOnly = primaryProvider === "google" && !providers.includes("email");

  const [fullName, setFullName] = useState(currentName);
  const [savingName, setSavingName] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await getActiveSessions();
      if (!res.error) setSessions(res.data);
    } finally {
      setLoadingSessions(false);
    }
  }, [getActiveSessions]);

  useEffect(() => {
    setFullName(currentName);
  }, [currentName]);

  useEffect(() => {
    if (user?.id) loadSessions();
  }, [user?.id, loadSessions]);

  if (!user) return null;

  const handleRevokeSession = async (item: ActiveSession, title: string) => {
    const confirmed = window.confirm(
      isEs ? `¿Cerrar la sesión en "${title}"?` : `Sign out "${title}"?`
    );
    if (!confirmed) return;
    setRevokingId(item.id);
    try {
      const { error } = await revokeSession(item.id);
      if (error) {
        toast.error(error);
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== item.id));
      toast.success(isEs ? "Sesión cerrada" : "Session closed");
    } finally {
      setRevokingId(null);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      toast.error(isEs ? "Escribe un nombre válido." : "Enter a valid name.");
      return;
    }
    setSavingName(true);
    try {
      const { error } = await updateProfileName(trimmed);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(isEs ? "Nombre actualizado" : "Display name updated");
    } finally {
      setSavingName(false);
    }
  };

  const handleGlobalSignOut = async () => {
    const confirmed = window.confirm(
      isEs
        ? "¿Cerrar sesión en este navegador y en todos tus demás dispositivos?"
        : "Sign out of this browser and all other devices?"
    );
    if (!confirmed) return;
    setSigningOutAll(true);
    try {
      const { error } = await signOutAllDevices();
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(isEs ? "Sesión cerrada en todos los dispositivos" : "Signed out everywhere");
      onCloseDrawer?.();
    } finally {
      setSigningOutAll(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error(isEs ? "La imagen debe pesar menos de 5 MB." : "Image must be under 5 MB.");
      return;
    }
    setUploadingAvatar(true);
    try {
      const { error } = await updateProfileAvatar(file);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success(isEs ? "Foto de perfil actualizada" : "Profile photo updated");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const unchanged = fullName.trim() === currentName.trim() || !fullName.trim();

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleAvatarChange}
        className="hidden"
      />
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/30 dark:bg-card/50 px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground">
            {isEs ? "Foto de perfil" : "Profile photo"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {isEs ? "JPG, PNG o WebP · máx. 5 MB" : "JPG, PNG or WebP · max 5 MB"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingAvatar}
          className="h-9 px-3 rounded-xl border border-border bg-background hover:bg-secondary text-xs font-bold text-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          {uploadingAvatar ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <Camera size={13} className="text-blue-500" />
          )}
          <span>{isEs ? "Cambiar foto" : "Change photo"}</span>
        </button>
      </div>

      {/* Editable Display Name */}
      <form onSubmit={handleSaveName} className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <label
            htmlFor="profile-display-name"
            className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
          >
            {isEs ? "Nombre visible" : "Display Name"}
          </label>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 text-[10px] font-bold">
            <Shield size={10} />
            {isGoogleOnly
              ? isEs
                ? "Google"
                : "Google"
              : isEs
                ? "Correo y contraseña"
                : "Email & password"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <UserIcon
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              id="profile-display-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isEs ? "Tu nombre completo" : "Your full name"}
              className="w-full h-10 rounded-xl border border-border bg-secondary/40 dark:bg-card/60 pl-9 pr-3 text-xs font-semibold text-foreground placeholder:text-muted-foreground outline-none focus:border-action focus:ring-2 focus:ring-action/20"
            />
          </div>
          <button
            type="submit"
            disabled={savingName || unchanged}
            aria-label={isEs ? "Guardar nombre" : "Save name"}
            className="h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            {savingName ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            <span>{isEs ? "Guardar" : "Save"}</span>
          </button>
        </div>
        <p className="text-[11px] text-muted-foreground px-1">
          {isEs
            ? "Se muestra en tu perfil y en el encabezado de tus Reportes PDF."
            : "Shown in your profile and on the header of your PDF Reports."}
        </p>
      </form>

      {/* Active Sessions List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {isEs ? "Sesiones activas" : "Active sessions"}{" "}
            {sessions.length > 0 ? `(${sessions.length})` : ""}
          </span>
          <button
            type="button"
            onClick={loadSessions}
            disabled={loadingSessions}
            aria-label={isEs ? "Actualizar sesiones" : "Refresh sessions"}
            className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={12} className={loadingSessions ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="rounded-xl border border-border bg-secondary/30 dark:bg-card/50 divide-y divide-border/60">
          {loadingSessions && sessions.length === 0 ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 size={15} className="animate-spin text-muted-foreground" />
            </div>
          ) : sessions.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">
              {isEs ? "No se encontraron sesiones activas." : "No active sessions found."}
            </p>
          ) : (
            sessions.map((item) => {
              const dev = describeDevice(item.user_agent, isEs);
              const Icon = dev.isMobile ? Smartphone : Monitor;
              const when = formatRelativeTime(item.updated_at || item.created_at, isEs);
              const isRevoking = revokingId === item.id;
              return (
                <div key={item.id} className="flex items-center gap-2.5 px-3 py-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      item.is_current
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-blue-500/10 text-blue-500"
                    }`}
                  >
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-foreground truncate">
                        {dev.title}
                      </span>
                      {item.is_current && (
                        <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-bold">
                          {isEs ? "Este dispositivo" : "This device"}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {when}
                      {item.ip ? ` · ${item.ip}` : ""}
                    </p>
                  </div>
                  {!item.is_current && (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(item, dev.title)}
                      disabled={isRevoking}
                      aria-label={isEs ? "Cerrar sesión" : "Revoke session"}
                      className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {isRevoking ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Password & Sessions Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {!isGoogleOnly && (
          <button
            type="button"
            onClick={() => {
              onCloseDrawer?.();
              openAuthModal("update_password");
            }}
            className="flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-border bg-secondary/40 hover:bg-secondary text-xs font-bold text-foreground transition-colors cursor-pointer"
          >
            <KeyRound size={14} className="text-blue-500" />
            <span>{isEs ? "Cambiar contraseña" : "Change password"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleGlobalSignOut}
          disabled={signingOutAll}
          className={`flex items-center justify-center gap-2 h-10 px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15 text-xs font-bold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer ${
            isGoogleOnly ? "sm:col-span-2" : ""
          }`}
        >
          {signingOutAll ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
          <span>
            {isEs ? "Cerrar sesión en todos los dispositivos" : "Sign out all devices"}
          </span>
        </button>
      </div>
    </div>
  );
}
