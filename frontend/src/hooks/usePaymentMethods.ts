"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/contexts/AuthContext";

export type PaymentMethodType = "credit" | "debit" | "cash" | "transfer" | "wallet" | "other";

export interface PaymentMethodRecord {
  id: string;
  user_id?: string;
  name: string;
  type: PaymentMethodType;
  last4?: string | null;
  color?: string;
  created_at?: string;
}

export const DEFAULT_INTERNATIONAL_PAYMENT_METHODS = [
  "Tarjeta de Crédito",
  "Tarjeta de Débito",
  "Efectivo",
  "Transferencia",
  "Billetera Digital",
  "Otro",
] as const;

export function formatPaymentMethodLabel(name: string, last4?: string | null): string {
  const cleanName = name.trim();
  const cleanLast4 = (last4 || "").replace(/\D/g, "").slice(0, 4);
  return cleanLast4.length === 4 ? `${cleanName} (*${cleanLast4})` : cleanName;
}

export function usePaymentMethods(currentValue?: string) {
  const { user } = useAuth();
  const [customMethods, setCustomMethods] = useState<PaymentMethodRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user?.id) {
      setCustomMethods([]);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("payment_methods")
        .select("id, user_id, name, type, last4, color, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        setCustomMethods(data as PaymentMethodRecord[]);
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createMethod = useCallback(
    async (input: { name: string; type: PaymentMethodType; last4?: string; color?: string }) => {
      if (!user?.id) return { error: "Not authenticated" };
      const cleanLast4 = (input.last4 || "").replace(/\D/g, "").slice(0, 4);
      const { data, error } = await supabase
        .from("payment_methods")
        .insert({
          user_id: user.id,
          name: input.name.trim(),
          type: input.type,
          last4: cleanLast4.length === 4 ? cleanLast4 : null,
          color: input.color || "blue",
        })
        .select("id, user_id, name, type, last4, color, created_at")
        .single();
      if (error) return { error: error.message };
      setCustomMethods((prev) => [data as PaymentMethodRecord, ...prev]);
      return { error: null };
    },
    [user?.id]
  );

  const deleteMethod = useCallback(
    async (id: string) => {
      if (!user?.id) return { error: "Not authenticated" };
      const { error } = await supabase
        .from("payment_methods")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) return { error: error.message };
      setCustomMethods((prev) => prev.filter((m) => m.id !== id));
      return { error: null };
    },
    [user?.id]
  );

  const paymentMethodOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const m of customMethods) {
      const label = formatPaymentMethodLabel(m.name, m.last4);
      if (!seen.has(label)) {
        seen.add(label);
        list.push(label);
      }
    }
    for (const def of DEFAULT_INTERNATIONAL_PAYMENT_METHODS) {
      if (!seen.has(def)) {
        seen.add(def);
        list.push(def);
      }
    }
    if (currentValue && !seen.has(currentValue)) {
      list.unshift(currentValue);
    }
    return list;
  }, [customMethods, currentValue]);

  return {
    customMethods,
    paymentMethodOptions,
    loading,
    refresh,
    createMethod,
    deleteMethod,
  };
}
