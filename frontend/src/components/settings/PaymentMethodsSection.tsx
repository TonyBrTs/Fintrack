"use client";

import React, { useState } from "react";
import { Banknote, CreditCard, Landmark, Loader2, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useSettings } from "@/contexts/SettingsContext";
import {
  formatPaymentMethodLabel,
  usePaymentMethods,
  type PaymentMethodType,
} from "@/hooks/usePaymentMethods";

function getTypeLabel(type: PaymentMethodType, isEs: boolean): string {
  switch (type) {
    case "credit":
      return isEs ? "Tarjeta de Crédito" : "Credit Card";
    case "debit":
      return isEs ? "Tarjeta de Débito" : "Debit Card";
    case "cash":
      return isEs ? "Efectivo" : "Cash";
    case "transfer":
      return isEs ? "Transferencia" : "Bank Transfer";
    case "wallet":
      return isEs ? "Billetera Digital" : "Digital Wallet";
    default:
      return isEs ? "Otro" : "Other";
  }
}

function TypeIcon({ type }: { type: PaymentMethodType }) {
  switch (type) {
    case "credit":
    case "debit":
      return <CreditCard size={14} className="text-blue-500" />;
    case "cash":
      return <Banknote size={14} className="text-emerald-500" />;
    case "transfer":
      return <Landmark size={14} className="text-indigo-500" />;
    default:
      return <Wallet size={14} className="text-amber-500" />;
  }
}

export function PaymentMethodsSection() {
  const { language } = useSettings();
  const isEs = language === "es";
  const { customMethods, loading, createMethod, deleteMethod } = usePaymentMethods();

  const [type, setType] = useState<PaymentMethodType>("credit");
  const [name, setName] = useState("");
  const [last4, setLast4] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const showLast4 = type === "credit" || type === "debit";

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error(isEs ? "Escribe un nombre para el método." : "Enter a name for this method.");
      return;
    }
    const cleanLast4 = last4.replace(/\D/g, "");
    if (showLast4 && cleanLast4.length > 0 && cleanLast4.length !== 4) {
      toast.error(
        isEs
          ? "Los últimos 4 dígitos deben ser 4 números (o déjalo vacío)."
          : "Last 4 digits must be 4 numbers (or leave blank)."
      );
      return;
    }
    setCreating(true);
    try {
      const { error } = await createMethod({
        name: trimmed,
        type,
        last4: showLast4 && cleanLast4.length === 4 ? cleanLast4 : undefined,
      });
      if (error) {
        toast.error(error);
        return;
      }
      setName("");
      setLast4("");
      toast.success(isEs ? "Método de pago agregado" : "Payment method added");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, display: string) => {
    const ok = window.confirm(
      isEs
        ? `¿Eliminar "${display}"? Los movimientos anteriores conservarán su etiqueta.`
        : `Delete "${display}"? Past transactions will keep their label.`
    );
    if (!ok) return;
    setDeletingId(id);
    try {
      const { error } = await deleteMethod(id);
      if (error) toast.error(error);
      else toast.success(isEs ? "Método eliminado" : "Payment method deleted");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-2.5 pt-2 border-t border-border/50">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          {isEs ? "Métodos de pago personalizados" : "Custom Payment Methods"}
        </span>
        {name.trim() && (
          <span className="text-[11px] font-bold text-blue-500 truncate max-w-[160px]">
            {formatPaymentMethodLabel(name, showLast4 ? last4 : undefined)}
          </span>
        )}
      </div>

      <form onSubmit={handleAdd} className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as PaymentMethodType)}
            aria-label={isEs ? "Tipo de método" : "Method type"}
            className="sm:col-span-4 h-9 rounded-xl border border-border bg-secondary/40 dark:bg-card/60 px-2.5 text-xs font-semibold text-foreground outline-none focus:border-action"
          >
            <option value="credit">{getTypeLabel("credit", isEs)}</option>
            <option value="debit">{getTypeLabel("debit", isEs)}</option>
            <option value="wallet">{getTypeLabel("wallet", isEs)}</option>
            <option value="transfer">{getTypeLabel("transfer", isEs)}</option>
            <option value="cash">{getTypeLabel("cash", isEs)}</option>
            <option value="other">{getTypeLabel("other", isEs)}</option>
          </select>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              showLast4
                ? isEs
                  ? "Ej. AMEX, Visa..."
                  : "e.g. AMEX, Visa..."
                : isEs
                  ? "Ej. Apple Pay, SINPE..."
                  : "e.g. Apple Pay, PayPal..."
            }
            className={`${
              showLast4 ? "sm:col-span-4" : "sm:col-span-6"
            } h-9 rounded-xl border border-border bg-secondary/40 dark:bg-card/60 px-3 text-xs font-medium text-foreground placeholder:text-muted-foreground outline-none focus:border-action`}
          />

          {showLast4 && (
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="3805"
              title={isEs ? "Últimos 4 dígitos (opcional)" : "Last 4 digits (optional)"}
              className="sm:col-span-2 h-9 rounded-xl border border-border bg-secondary/40 dark:bg-card/60 px-2 text-center font-mono text-xs font-bold text-foreground placeholder:text-muted-foreground outline-none focus:border-action"
            />
          )}

          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="sm:col-span-2 h-9 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {creating ? <Loader2 size={13} className="animate-spin" /> : <Plus size={14} />}
            <span className="sm:hidden">{isEs ? "Agregar" : "Add"}</span>
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-border/70 bg-secondary/25 dark:bg-card/40 divide-y divide-border/50">
        {loading && customMethods.length === 0 ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 size={14} className="animate-spin text-muted-foreground" />
          </div>
        ) : customMethods.length === 0 ? (
          <p className="py-3 px-3 text-center text-[11px] text-muted-foreground">
            {isEs
              ? "Agrega tus tarjetas o billeteras para que salgan primero al registrar gastos e ingresos."
              : "Add your cards or wallets so they appear first when logging expenses and income."}
          </p>
        ) : (
          customMethods.map((item) => {
            const display = formatPaymentMethodLabel(item.name, item.last4);
            return (
              <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-secondary/80 flex items-center justify-center shrink-0">
                    <TypeIcon type={item.type} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{display}</p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {getTypeLabel(item.type, isEs)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id, display)}
                  disabled={deletingId === item.id}
                  aria-label={isEs ? "Eliminar método" : "Delete method"}
                  className="w-7 h-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {deletingId === item.id ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
