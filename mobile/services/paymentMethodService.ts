import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import type { PaymentMethodRecord, PaymentMethodType } from "@/types";

export interface CreatePaymentMethodInput {
  name: string;
  type: PaymentMethodType;
  last4?: string;
  color?: string;
}

function getCacheKey(userId: string): string {
  return `fintrack_payment_methods_${userId}`;
}

async function getCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export const paymentMethodService = {
  async getPaymentMethods(): Promise<{ ok: boolean; data: PaymentMethodRecord[]; error?: string }> {
    const uid = await getCurrentUserId();
    if (!uid) return { ok: true, data: [] };

    try {
      const { data, error } = await supabase
        .from("payment_methods")
        .select("id, user_id, name, type, last4, color, created_at")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        const list = data as PaymentMethodRecord[];
        await AsyncStorage.setItem(getCacheKey(uid), JSON.stringify(list)).catch(() => {});
        return { ok: true, data: list };
      }

      const cachedRaw = await AsyncStorage.getItem(getCacheKey(uid));
      if (cachedRaw) {
        return { ok: true, data: JSON.parse(cachedRaw) as PaymentMethodRecord[] };
      }
      return { ok: false, data: [], error: error?.message };
    } catch (err) {
      const cachedRaw = await AsyncStorage.getItem(getCacheKey(uid)).catch(() => null);
      if (cachedRaw) {
        return { ok: true, data: JSON.parse(cachedRaw) as PaymentMethodRecord[] };
      }
      return {
        ok: false,
        data: [],
        error: err instanceof Error ? err.message : "Error al cargar métodos de pago.",
      };
    }
  },

  async createPaymentMethod(
    input: CreatePaymentMethodInput
  ): Promise<{ ok: boolean; data?: PaymentMethodRecord; error?: string }> {
    const uid = await getCurrentUserId();
    if (!uid) return { ok: false, error: "Sesión no activa." };

    const cleanLast4 = (input.last4 || "").replace(/\D/g, "").slice(0, 4);
    const { data, error } = await supabase
      .from("payment_methods")
      .insert({
        user_id: uid,
        name: input.name.trim(),
        type: input.type,
        last4: cleanLast4.length === 4 ? cleanLast4 : null,
        color: input.color || "blue",
      })
      .select("id, user_id, name, type, last4, color, created_at")
      .single();

    if (error) return { ok: false, error: error.message };
    return { ok: true, data: data as PaymentMethodRecord };
  },

  async deletePaymentMethod(id: string): Promise<{ ok: boolean; error?: string }> {
    const uid = await getCurrentUserId();
    if (!uid) return { ok: false, error: "Sesión no activa." };

    const { error } = await supabase
      .from("payment_methods")
      .delete()
      .eq("id", id)
      .eq("user_id", uid);

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
};
