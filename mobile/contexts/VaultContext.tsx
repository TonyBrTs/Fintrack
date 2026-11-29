import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { canAccessVault } from "@/lib/vaultAccess";
import {
  decryptText,
  detectCardNetwork,
  encryptText,
  generateSalt,
  hashPin,
} from "@/lib/vaultCrypto";
import type { VaultCard } from "@/types";

const LEGACY_BIOMETRIC_PIN_KEY = "fintrack_vault_biometric_pin";
const MAX_PIN_ATTEMPTS = 5;

function getBioPinKey(userId: string): string {
  return `fintrack_vault_bio_pin_${userId}`;
}

function getBioFlagKey(userId: string): string {
  return `fintrack_vault_bio_flag_${userId}`;
}

function getLockoutKey(userId: string): string {
  return `fintrack_vault_lockout_${userId}`;
}

interface LockoutState {
  attempts: number;
  lockedUntil: number; // epoch ms
}

interface VaultContextValue {
  canUseVault: boolean;
  isUnlocked: boolean;
  hasPin: boolean;
  isLoading: boolean;
  cards: VaultCard[];
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  setupPin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  unlockVault: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  unlockWithBiometrics: () => Promise<{ ok: boolean; error?: string }>;
  toggleBiometrics: (enabled: boolean) => Promise<void>;
  lockVault: () => void;
  addCard: (cardData: Omit<VaultCard, "id" | "last4">) => Promise<{ ok: boolean; error?: string }>;
  updateCard: (
    id: string,
    cardData: Omit<VaultCard, "id" | "last4">
  ) => Promise<{ ok: boolean; error?: string }>;
  changePin: (oldPin: string, newPin: string) => Promise<{ ok: boolean; error?: string }>;
  deleteCard: (id: string) => Promise<{ ok: boolean; error?: string }>;
  toggleFavorite: (id: string) => Promise<void>;
  refreshCards: () => Promise<void>;
}

const VaultContext = createContext<VaultContextValue | undefined>(undefined);

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const canUseVault = Boolean(user && canAccessVault(user.email));

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [cards, setCards] = useState<VaultCard[]>([]);
  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabled] = useState(false);

  const currentPinRef = useRef<string | null>(null);
  const currentSaltRef = useRef<string | null>(null);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lockVault = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    setIsUnlocked(false);
    setCards([]);
    currentPinRef.current = null;
  }, []);

  // Auto-lock Vault after 5 minutes in foreground
  useEffect(() => {
    if (!isUnlocked) return;
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    inactivityTimerRef.current = setTimeout(() => {
      lockVault();
    }, 5 * 60 * 1000);
    return () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
    };
  }, [isUnlocked, cards, lockVault]);

  // Lock immediately when app moves to background OR becomes inactive (App Switcher privacy)
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if ((nextState === "background" || nextState === "inactive") && isUnlocked) {
        lockVault();
      }
    });
    return () => sub.remove();
  }, [isUnlocked, lockVault]);

  // Check biometric hardware & non-sensitive enabled flag (never reads the secret PIN on mount)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        let enabled = false;
        if (user?.id) {
          const flag = await AsyncStorage.getItem(getBioFlagKey(user.id));
          enabled = flag === "true";
        }
        // Clean up legacy unscoped biometric key if present
        await SecureStore.deleteItemAsync(LEGACY_BIOMETRIC_PIN_KEY).catch(() => {});
        if (mounted) {
          setBiometricsAvailable(hasHardware && isEnrolled);
          setBiometricsEnabled(enabled);
        }
      } catch {
        if (mounted) {
          setBiometricsAvailable(false);
          setBiometricsEnabled(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const readLockout = useCallback(async (userId: string): Promise<LockoutState> => {
    try {
      const raw = await SecureStore.getItemAsync(getLockoutKey(userId));
      if (!raw) return { attempts: 0, lockedUntil: 0 };
      const parsed = JSON.parse(raw) as Partial<LockoutState>;
      return {
        attempts: Number(parsed.attempts || 0),
        lockedUntil: Number(parsed.lockedUntil || 0),
      };
    } catch {
      return { attempts: 0, lockedUntil: 0 };
    }
  }, []);

  const writeLockout = useCallback(async (userId: string, state: LockoutState) => {
    await SecureStore.setItemAsync(getLockoutKey(userId), JSON.stringify(state), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }).catch(() => {});
  }, []);

  // Check PIN status from Supabase
  const checkPinStatus = useCallback(async () => {
    if (!user || !canUseVault) {
      setHasPin(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const { data } = await supabase
        .from("vault_settings")
        .select("pin_hash, salt")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data?.pin_hash && data?.salt) {
        setHasPin(true);
        currentSaltRef.current = data.salt;
      } else {
        setHasPin(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user, canUseVault]);

  useEffect(() => {
    checkPinStatus();
    lockVault();
  }, [checkPinStatus, lockVault]);

  const loadAndDecryptCards = useCallback(
    async (pin: string, salt: string) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("vault_cards")
        .select("*")
        .eq("user_id", user.id)
        .order("is_favorite", { ascending: false })
        .order("created_at", { ascending: false });

      if (error || !data) return;

      const decrypted: VaultCard[] = await Promise.all(
        data.map(async (row) => {
          const cardNumber = row.card_number ? await decryptText(row.card_number, pin, salt) : "";
          const clabe = row.clabe ? await decryptText(row.clabe, pin, salt) : "";
          const accountNumber = row.account_number
            ? await decryptText(row.account_number, pin, salt)
            : "";
          const expirationDate = row.expiration_date
            ? await decryptText(row.expiration_date, pin, salt)
            : "";
          const cvv = row.cvv ? await decryptText(row.cvv, pin, salt) : "";
          const notes = row.notes ? await decryptText(row.notes, pin, salt) : "";

          return {
            id: row.id,
            user_id: row.user_id,
            bank: row.bank || "other",
            bank_name: row.bank_name || "",
            card_type: row.card_type || "debit",
            card_network: row.card_network || "other",
            alias: row.alias || "Tarjeta",
            cardholder_name: row.cardholder_name || "",
            card_number: cardNumber,
            last4: row.last4 || cardNumber.slice(-4),
            iban: clabe,
            clabe,
            account_number: accountNumber,
            sinpe_movil: accountNumber,
            expiration_date: expirationDate,
            cvv,
            cut_off_day: row.cut_off_day,
            payment_due_day: row.payment_due_day,
            credit_limit: row.credit_limit,
            currency: row.currency || "CRC",
            bank_phone: row.bank_phone,
            notes,
            is_favorite: Boolean(row.is_favorite),
            created_at: row.created_at,
            updated_at: row.updated_at,
          };
        })
      );

      setCards(decrypted);
    },
    [user]
  );

  const setupPin = async (pin: string) => {
    if (!user) return { ok: false, error: "Debes iniciar sesión." };
    try {
      const salt = generateSalt(16);
      const pin_hash = await hashPin(pin, salt);

      const { error } = await supabase.from("vault_settings").upsert({
        user_id: user.id,
        pin_hash,
        salt,
        auto_lock_minutes: 5,
        updated_at: new Date().toISOString(),
      });

      if (error) return { ok: false, error: error.message };

      currentPinRef.current = pin;
      currentSaltRef.current = salt;
      setHasPin(true);
      setIsUnlocked(true);
      setCards([]);
      return { ok: true };
    } catch {
      return { ok: false, error: "Error al configurar el PIN." };
    }
  };

  const unlockVault = async (pin: string) => {
    if (!user) return { ok: false, error: "Debes iniciar sesión." };
    try {
      const lockout = await readLockout(user.id);
      const now = Date.now();
      if (lockout.lockedUntil > now) {
        const secs = Math.ceil((lockout.lockedUntil - now) / 1000);
        return {
          ok: false,
          error: `Demasiados intentos fallidos. Espera ${secs}s para volver a intentar.`,
        };
      }

      const { data, error } = await supabase
        .from("vault_settings")
        .select("pin_hash, salt")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) return { ok: false, error: "No se encontró configuración de bóveda." };

      const inputHash = await hashPin(pin, data.salt);
      if (inputHash !== data.pin_hash) {
        const nextAttempts = lockout.attempts + 1;
        let lockedUntil = 0;
        if (nextAttempts >= MAX_PIN_ATTEMPTS) {
          const multiplier = Math.min(10, Math.pow(2, nextAttempts - MAX_PIN_ATTEMPTS));
          lockedUntil = now + multiplier * 30 * 1000;
        }
        await writeLockout(user.id, { attempts: nextAttempts, lockedUntil });
        if (lockedUntil > 0) {
          const secs = Math.ceil((lockedUntil - now) / 1000);
          return {
            ok: false,
            error: `PIN incorrecto. Bóveda bloqueada por ${secs}s.`,
          };
        }
        const remaining = MAX_PIN_ATTEMPTS - nextAttempts;
        return {
          ok: false,
          error: `PIN incorrecto. Te quedan ${remaining} ${remaining === 1 ? "intento" : "intentos"}.`,
        };
      }

      await writeLockout(user.id, { attempts: 0, lockedUntil: 0 });
      currentPinRef.current = pin;
      currentSaltRef.current = data.salt;
      await loadAndDecryptCards(pin, data.salt);
      setIsUnlocked(true);
      return { ok: true };
    } catch {
      return { ok: false, error: "Error verificando el PIN." };
    }
  };

  const unlockWithBiometrics = async () => {
    if (!user) return { ok: false, error: "Debes iniciar sesión." };
    try {
      // Hardware-backed biometric prompt enforced by OS Keystore/Keychain
      const savedPin = await SecureStore.getItemAsync(getBioPinKey(user.id), {
        requireAuthentication: true,
        authenticationPrompt: "Desbloquear Bóveda FinTrack",
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      if (!savedPin) {
        return {
          ok: false,
          error: "Activa el desbloqueo con huella después de ingresar con tu PIN.",
        };
      }
      return unlockVault(savedPin);
    } catch {
      return { ok: false, error: "Autenticación biométrica cancelada o no disponible." };
    }
  };

  const toggleBiometrics = async (enabled: boolean) => {
    if (!user) return;
    if (enabled) {
      const pin = currentPinRef.current;
      if (!pin) return;
      await SecureStore.setItemAsync(getBioPinKey(user.id), pin, {
        requireAuthentication: true,
        authenticationPrompt: "Activar desbloqueo con huella",
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      await AsyncStorage.setItem(getBioFlagKey(user.id), "true");
      setBiometricsEnabled(true);
    } else {
      await SecureStore.deleteItemAsync(getBioPinKey(user.id)).catch(() => {});
      await AsyncStorage.removeItem(getBioFlagKey(user.id)).catch(() => {});
      setBiometricsEnabled(false);
    }
  };

  const addCard = async (cardData: Omit<VaultCard, "id" | "last4">) => {
    const pin = currentPinRef.current;
    const salt = currentSaltRef.current;
    if (!user || !pin || !salt) return { ok: false, error: "La bóveda no está desbloqueada." };

    try {
      const cleanDigits = cardData.card_number.replace(/\D/g, "");
      const last4 = cleanDigits.slice(-4) || "";
      const detectedNetwork =
        cardData.card_network && cardData.card_network !== "other"
          ? cardData.card_network
          : detectCardNetwork(cleanDigits);

      const ibanVal = cardData.iban || cardData.clabe || "";
      const sinpeVal = cardData.sinpe_movil || cardData.account_number || "";

      const payload = {
        user_id: user.id,
        bank: cardData.bank,
        bank_name: cardData.bank_name,
        card_type: cardData.card_type,
        card_network: detectedNetwork,
        alias: cardData.alias,
        cardholder_name: cardData.cardholder_name,
        card_number: cleanDigits ? await encryptText(cleanDigits, pin, salt) : "",
        last4,
        clabe: ibanVal
          ? await encryptText(ibanVal.toUpperCase().replace(/[^A-Z0-9]/g, ""), pin, salt)
          : "",
        account_number: sinpeVal ? await encryptText(sinpeVal, pin, salt) : "",
        expiration_date: cardData.expiration_date
          ? await encryptText(cardData.expiration_date, pin, salt)
          : "",
        cvv: cardData.cvv ? await encryptText(cardData.cvv, pin, salt) : "",
        cut_off_day: cardData.cut_off_day ?? null,
        payment_due_day: cardData.payment_due_day ?? null,
        credit_limit: cardData.credit_limit ?? null,
        currency: cardData.currency || "CRC",
        bank_phone: cardData.bank_phone || null,
        notes: cardData.notes ? await encryptText(cardData.notes, pin, salt) : "",
        is_favorite: Boolean(cardData.is_favorite),
      };

      const { error } = await supabase.from("vault_cards").insert(payload);
      if (error) return { ok: false, error: error.message };

      await loadAndDecryptCards(pin, salt);
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo cifrar ni guardar la tarjeta." };
    }
  };

  const updateCard = async (id: string, cardData: Omit<VaultCard, "id" | "last4">) => {
    const pin = currentPinRef.current;
    const salt = currentSaltRef.current;
    if (!user || !pin || !salt) return { ok: false, error: "La bóveda no está desbloqueada." };

    try {
      const cleanDigits = cardData.card_number.replace(/\D/g, "");
      const last4 = cleanDigits.slice(-4) || "";
      const detectedNetwork =
        cardData.card_network && cardData.card_network !== "other"
          ? cardData.card_network
          : detectCardNetwork(cleanDigits);

      const ibanVal = cardData.iban || cardData.clabe || "";
      const sinpeVal = cardData.sinpe_movil || cardData.account_number || "";

      const payload = {
        bank: cardData.bank,
        bank_name: cardData.bank_name,
        card_type: cardData.card_type,
        card_network: detectedNetwork,
        alias: cardData.alias,
        cardholder_name: cardData.cardholder_name,
        card_number: cleanDigits ? await encryptText(cleanDigits, pin, salt) : "",
        last4,
        clabe: ibanVal
          ? await encryptText(ibanVal.toUpperCase().replace(/[^A-Z0-9]/g, ""), pin, salt)
          : "",
        account_number: sinpeVal ? await encryptText(sinpeVal, pin, salt) : "",
        expiration_date: cardData.expiration_date
          ? await encryptText(cardData.expiration_date, pin, salt)
          : "",
        cvv: cardData.cvv ? await encryptText(cardData.cvv, pin, salt) : "",
        cut_off_day: cardData.cut_off_day ?? null,
        payment_due_day: cardData.payment_due_day ?? null,
        credit_limit: cardData.credit_limit ?? null,
        currency: cardData.currency || "CRC",
        bank_phone: cardData.bank_phone || null,
        notes: cardData.notes ? await encryptText(cardData.notes, pin, salt) : "",
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("vault_cards")
        .update(payload)
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) return { ok: false, error: error.message };
      await loadAndDecryptCards(pin, salt);
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo cifrar ni actualizar la tarjeta." };
    }
  };

  const changePin = async (oldPin: string, newPin: string) => {
    if (!user || !currentPinRef.current || !currentSaltRef.current) {
      return { ok: false, error: "La bóveda debe estar desbloqueada." };
    }
    if (oldPin !== currentPinRef.current) {
      return { ok: false, error: "El PIN actual no es correcto." };
    }
    if (newPin.length < 4) {
      return { ok: false, error: "El nuevo PIN debe tener al menos 4 dígitos." };
    }

    try {
      const newSalt = generateSalt(16);
      const newHash = await hashPin(newPin, newSalt);

      for (const card of cards) {
        const cleanDigits = (card.card_number || "").replace(/\D/g, "");
        const ibanVal = card.iban || card.clabe || "";
        const sinpeVal = card.sinpe_movil || card.account_number || "";
        const { error } = await supabase
          .from("vault_cards")
          .update({
            card_number: cleanDigits ? await encryptText(cleanDigits, newPin, newSalt) : "",
            clabe: ibanVal
              ? await encryptText(ibanVal.toUpperCase().replace(/[^A-Z0-9]/g, ""), newPin, newSalt)
              : "",
            account_number: sinpeVal ? await encryptText(sinpeVal, newPin, newSalt) : "",
            expiration_date: card.expiration_date
              ? await encryptText(card.expiration_date, newPin, newSalt)
              : "",
            cvv: card.cvv ? await encryptText(card.cvv, newPin, newSalt) : "",
            notes: card.notes ? await encryptText(card.notes, newPin, newSalt) : "",
            updated_at: new Date().toISOString(),
          })
          .eq("id", card.id)
          .eq("user_id", user.id);
        if (error) return { ok: false, error: "Error re-cifrando tarjetas: " + error.message };
      }

      const { error: settingsError } = await supabase.from("vault_settings").upsert({
        user_id: user.id,
        pin_hash: newHash,
        salt: newSalt,
        auto_lock_minutes: 5,
        updated_at: new Date().toISOString(),
      });

      if (settingsError) return { ok: false, error: settingsError.message };

      currentPinRef.current = newPin;
      currentSaltRef.current = newSalt;
      if (biometricsEnabled) {
        await SecureStore.setItemAsync(getBioPinKey(user.id), newPin, {
          requireAuthentication: true,
          authenticationPrompt: "Actualizar huella de la Bóveda",
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        });
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "No se pudo cambiar el PIN." };
    }
  };

  const deleteCard = async (id: string) => {
    if (!user) return { ok: false, error: "Sesión no válida." };
    const { error } = await supabase
      .from("vault_cards")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { ok: false, error: error.message };
    setCards((prev) => prev.filter((c) => c.id !== id));
    return { ok: true };
  };

  const toggleFavorite = async (id: string) => {
    if (!user) return;
    const target = cards.find((c) => c.id === id);
    if (!target) return;
    const nextVal = !target.is_favorite;
    await supabase
      .from("vault_cards")
      .update({ is_favorite: nextVal })
      .eq("id", id)
      .eq("user_id", user.id);
    setCards((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, is_favorite: nextVal } : c))
        .sort((a, b) => Number(Boolean(b.is_favorite)) - Number(Boolean(a.is_favorite)))
    );
  };

  const refreshCards = async () => {
    if (currentPinRef.current && currentSaltRef.current) {
      await loadAndDecryptCards(currentPinRef.current, currentSaltRef.current);
    }
  };

  return (
    <VaultContext.Provider
      value={{
        canUseVault,
        isUnlocked,
        hasPin,
        isLoading,
        cards,
        biometricsAvailable,
        biometricsEnabled,
        setupPin,
        unlockVault,
        unlockWithBiometrics,
        toggleBiometrics,
        lockVault,
        addCard,
        updateCard,
        changePin,
        deleteCard,
        toggleFavorite,
        refreshCards,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error("useVault must be used within VaultProvider");
  return ctx;
}
