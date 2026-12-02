"use client";

import React, { useEffect, useState } from "react";
import { Check, KeyRound, Loader2, LogOut, Shield, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";

interface ProfileSectionProps {
  onCloseDrawer?: () => void;
}

export function ProfileSection({ onCloseDrawer }: ProfileSectionProps) {
  const { user, updateProfileName, openAuthModal, signOutAllDevices } = useAuth();
  const { language } = useSettings();
  const isEs = language === "es";

  const currentName = (user?.user_metadata?.full_name as string | undefined) || "";
  const providers = (user?.app_metadata?.providers as string[] | undefined) ?? [];
  const primaryProvider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const isGoogleOnly = primaryProvider === "google" && !providers.includes("email");

  const [fullName, setFullName] = useState(currentName);
  const [savingName, setSavingName] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);

  useEffect(() => {
    setFullName(currentName);
  }, [currentName]);

  if (!user) return null;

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

  const unchanged = fullName.trim() === currentName.trim() || !fullName.trim();

  return (
    <div className="space-y-4">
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
