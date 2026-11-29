import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { gcm } from "@noble/ciphers/aes.js";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const SESSION_KEY_ALIAS = "fintrack_session_aes_key_v1";
const ENC_PREFIX = "enc_v1:";

let cachedMasterKey: Uint8Array | null = null;

async function getOrCreateSessionKey(): Promise<Uint8Array> {
  if (cachedMasterKey) return cachedMasterKey;

  const existingHex = await SecureStore.getItemAsync(SESSION_KEY_ALIAS, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  if (existingHex && existingHex.length === 64) {
    cachedMasterKey = hexToBytes(existingHex);
    return cachedMasterKey;
  }

  const newKey = Crypto.getRandomBytes(32);
  await SecureStore.setItemAsync(SESSION_KEY_ALIAS, bytesToHex(newKey), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  cachedMasterKey = newKey;
  return newKey;
}

function bytesToUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder().decode(bytes);
  }
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return decodeURIComponent(escape(out));
}

/**
 * Encrypted storage adapter for Supabase Auth tokens.
 * Encrypts session payloads with AES-256-GCM using a device-bound key stored in SecureStore,
 * avoiding Android's 2048-byte SecureStore value limit while never storing JWTs in plaintext.
 */
const encryptedSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;

    if (!raw.startsWith(ENC_PREFIX)) {
      // One-time transparent migration from legacy plaintext AsyncStorage entry
      await encryptedSessionStorage.setItem(key, raw).catch(() => {});
      return raw;
    }

    try {
      const payload = JSON.parse(raw.slice(ENC_PREFIX.length)) as { iv: string; data: string };
      const masterKey = await getOrCreateSessionKey();
      const decrypted = gcm(masterKey, hexToBytes(payload.iv)).decrypt(hexToBytes(payload.data));
      return bytesToUtf8(decrypted);
    } catch {
      await AsyncStorage.removeItem(key).catch(() => {});
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    const masterKey = await getOrCreateSessionKey();
    const iv = Crypto.getRandomBytes(12);
    const encrypted = gcm(masterKey, iv).encrypt(utf8ToBytes(value));
    const encoded =
      ENC_PREFIX +
      JSON.stringify({
        iv: bytesToHex(iv),
        data: bytesToHex(encrypted),
      });
    await AsyncStorage.setItem(key, encoded);
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-key",
  {
    auth: {
      storage: encryptedSessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
