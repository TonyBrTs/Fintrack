import * as Crypto from "expo-crypto";
import { sha256 } from "@noble/hashes/sha2.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { gcm } from "@noble/ciphers/aes.js";
import type { CardNetwork } from "@/types";

function getSecureRandomBytes(length: number): Uint8Array {
  const bytes = Crypto.getRandomBytes(length);
  if (!bytes || bytes.length !== length) {
    throw new Error("Generador criptográfico no disponible en este dispositivo.");
  }
  return bytes;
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

export function generateSalt(length = 16): string {
  return bytesToHex(getSecureRandomBytes(length));
}

/**
 * Matches web vaultCrypto.ts hashPin exactly:
 * SHA-256(`${pin}:${salt}:fintrack_vault_v1`) -> lowercase hex
 */
export async function hashPin(pin: string, salt: string): Promise<string> {
  const input = utf8ToBytes(`${pin}:${salt}:fintrack_vault_v1`);
  return bytesToHex(sha256(input));
}

function deriveAesKey(pin: string, salt: string): Uint8Array {
  return pbkdf2(sha256, utf8ToBytes(pin), utf8ToBytes(salt), {
    c: 100000,
    dkLen: 32,
  });
}

/**
 * Byte-for-byte compatible with Web Crypto API PBKDF2(100k, SHA-256) + AES-GCM 256-bit.
 * Fails closed: throws on any cryptographic error instead of falling back to plaintext.
 */
export async function encryptText(plainText: string, pin: string, salt: string): Promise<string> {
  if (!plainText) return "";
  if (!pin || !salt) {
    throw new Error("PIN o salt faltantes para cifrar la bóveda.");
  }
  const key = deriveAesKey(pin, salt);
  const iv = getSecureRandomBytes(12);
  const cipher = gcm(key, iv);
  const encrypted = cipher.encrypt(utf8ToBytes(plainText));

  return JSON.stringify({
    iv: bytesToHex(iv),
    data: bytesToHex(encrypted),
  });
}

export async function decryptText(cipherJson: string, pin: string, salt: string): Promise<string> {
  if (!cipherJson) return "";
  try {
    if (!cipherJson.startsWith("{") || !cipherJson.includes('"iv"')) {
      return "";
    }

    const parsed = JSON.parse(cipherJson) as { iv?: string; data?: string };
    if (!parsed.iv || !parsed.data) {
      return "";
    }
    const iv = hexToBytes(parsed.iv);
    const cipherData = hexToBytes(parsed.data);
    const key = deriveAesKey(pin, salt);
    const cipher = gcm(key, iv);
    const decrypted = cipher.decrypt(cipherData);
    return bytesToUtf8(decrypted);
  } catch {
    return "";
  }
}

export function detectCardNetwork(cardNumber: string): CardNetwork {
  const cleaned = cardNumber.replace(/\D/g, "");
  if (/^4/.test(cleaned)) return "visa";
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(cleaned)) return "mastercard";
  if (/^3[47]/.test(cleaned)) return "amex";
  if (/^(50|58|60|63|67)/.test(cleaned)) return "carnet";
  return "other";
}

export function formatCardNumber(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

export function maskCardNumber(cardNumber: string, last4?: string): string {
  const clean = cardNumber.replace(/\D/g, "");
  const tail = last4 || clean.slice(-4) || "••••";
  return `••••  ••••  ••••  ${tail}`;
}
