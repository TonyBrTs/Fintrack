import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Copy, Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { getBankTheme } from "@/lib/bankThemes";
import { formatCardNumber, maskCardNumber } from "@/lib/vaultCrypto";
import { formatCurrency } from "@/lib/format";
import type { VaultCard } from "@/types";

interface VaultCardItemProps {
  card: VaultCard;
  onToggleFavorite: (id: string) => void;
  onEdit: (card: VaultCard) => void;
  onDelete: (id: string) => void;
}

export function VaultCardItem({ card, onToggleFavorite, onEdit, onDelete }: VaultCardItemProps) {
  const { language, t } = useApp();
  const isEn = language === "en";
  const { confirm } = useFeedback();
  const [revealed, setRevealed] = useState(false);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const theme = getBankTheme(card.bank);

  const typeLabels: Record<string, string> = isEn
    ? { credit: "CREDIT", debit: "DEBIT", account: "ACCOUNT" }
    : { credit: "CRÉDITO", debit: "DÉBITO", account: "CUENTA" };

  const copyValue = async (label: string, val?: string) => {
    if (!val) return;
    await Clipboard.setStringAsync(val);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setCopiedLabel(`${label} (${isEn ? "clears in 30s" : "se limpia en 30s"})`);
    setTimeout(() => setCopiedLabel(null), 2000);
    // Auto-clear sensitive value from clipboard after 30 seconds if unchanged
    setTimeout(async () => {
      try {
        const current = await Clipboard.getStringAsync();
        if (current === val) {
          await Clipboard.setStringAsync("");
        }
      } catch {}
    }, 30000);
  };

  const confirmDelete = () => {
    confirm({
      title: isEn ? "Delete card" : "Eliminar tarjeta",
      message: isEn
        ? `Delete "${card.alias}" from your vault?`
        : `¿Eliminar "${card.alias}" de tu bóveda?`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: () => onDelete(card.id),
    });
  };

  const displayNumber = revealed
    ? formatCardNumber(card.card_number || "") || maskCardNumber("", card.last4)
    : maskCardNumber(card.card_number || "", card.last4);

  return (
    <LinearGradient
      colors={theme.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.topRow}>
        <View style={styles.bankBlock}>
          <Text style={styles.bankName}>{card.bank_name || theme.shortName}</Text>
          <Text style={styles.alias} numberOfLines={1}>
            {card.alias}
          </Text>
        </View>
        <View style={styles.topActions}>
          <View style={styles.typePill}>
            <Text style={styles.typeText}>
              {typeLabels[card.card_type] ?? (isEn ? "CARD" : "TARJETA")} · {card.currency}
            </Text>
          </View>
          <Pressable onPress={() => onToggleFavorite(card.id)} style={styles.iconBtn}>
            <Star
              size={18}
              color={card.is_favorite ? "#F59E0B" : "rgba(255,255,255,0.7)"}
              fill={card.is_favorite ? "#F59E0B" : "transparent"}
            />
          </Pressable>
        </View>
      </View>

      <Pressable
        onPress={() =>
          copyValue(isEn ? "Number copied" : "Número copiado", card.card_number)
        }
        style={styles.numberRow}
      >
        <Text style={styles.cardNumber}>{displayNumber}</Text>
        {card.card_number ? <Copy size={15} color="rgba(255,255,255,0.75)" /> : null}
      </Pressable>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Text style={styles.metaLabel}>{isEn ? "CARDHOLDER" : "TITULAR"}</Text>
          <Text style={styles.metaVal} numberOfLines={1}>
            {card.cardholder_name || "-"}
          </Text>
        </View>
        <View style={styles.metaItemSmall}>
          <Text style={styles.metaLabel}>{isEn ? "EXPIRES" : "VENCE"}</Text>
          <Text style={styles.metaVal}>{revealed ? card.expiration_date || "-" : "••/••"}</Text>
        </View>
        <View style={styles.metaItemSmall}>
          <Text style={styles.metaLabel}>CVV</Text>
          <Text style={styles.metaVal}>{revealed ? card.cvv || "-" : "•••"}</Text>
        </View>
      </View>

      {revealed &&
      (card.iban ||
        card.account_number ||
        card.notes ||
        card.cut_off_day ||
        card.payment_due_day ||
        card.credit_limit) ? (
        <View style={styles.extraBlock}>
          {card.cut_off_day || card.payment_due_day || card.credit_limit ? (
            <View style={styles.extraRow}>
              <Text style={styles.extraLabel}>{isEn ? "CREDIT" : "CRÉDITO"}</Text>
              <Text style={styles.extraVal} numberOfLines={1}>
                {card.cut_off_day
                  ? isEn
                    ? `Cutoff day ${card.cut_off_day}`
                    : `Corte día ${card.cut_off_day}`
                  : ""}
                {card.cut_off_day && card.payment_due_day ? " · " : ""}
                {card.payment_due_day
                  ? isEn
                    ? `Due day ${card.payment_due_day}`
                    : `Pago día ${card.payment_due_day}`
                  : ""}
                {card.credit_limit
                  ? ` · ${isEn ? "Limit" : "Lím."} ${formatCurrency(card.credit_limit, card.currency)}`
                  : ""}
              </Text>
            </View>
          ) : null}
          {card.iban ? (
            <Pressable
              onPress={() => copyValue(isEn ? "IBAN copied" : "IBAN copiado", card.iban)}
              style={styles.extraRow}
            >
              <Text style={styles.extraLabel}>IBAN</Text>
              <Text style={styles.extraVal} numberOfLines={1}>
                {card.iban}
              </Text>
              <Copy size={13} color="rgba(255,255,255,0.75)" />
            </Pressable>
          ) : null}
          {card.account_number ? (
            <Pressable
              onPress={() =>
                copyValue(
                  isEn ? "Account/SINPE copied" : "Cuenta/SINPE copiado",
                  card.account_number
                )
              }
              style={styles.extraRow}
            >
              <Text style={styles.extraLabel}>{isEn ? "SINPE / ACCT" : "SINPE / CTA"}</Text>
              <Text style={styles.extraVal} numberOfLines={1}>
                {card.account_number}
              </Text>
              <Copy size={13} color="rgba(255,255,255,0.75)" />
            </Pressable>
          ) : null}
          {card.notes ? <Text style={styles.notes}>{card.notes}</Text> : null}
        </View>
      ) : null}

      <View style={styles.footer}>
        <Pressable onPress={() => setRevealed((r) => !r)} style={styles.revealBtn}>
          {revealed ? (
            <EyeOff size={15} color="#FFFFFF" />
          ) : (
            <Eye size={15} color="#FFFFFF" />
          )}
          <Text style={styles.revealText}>
            {revealed
              ? isEn
                ? "Hide details"
                : "Ocultar datos"
              : isEn
                ? "Show details"
                : "Ver datos"}
          </Text>
        </Pressable>

        {copiedLabel ? <Text style={styles.copiedText}>{copiedLabel}</Text> : null}

        <View style={styles.topActions}>
          <Pressable onPress={() => onEdit(card)} style={styles.iconBtn}>
            <Pencil size={15} color="rgba(255,255,255,0.85)" />
          </Pressable>
          <Pressable onPress={confirmDelete} style={styles.iconBtn}>
            <Trash2 size={16} color="rgba(255,255,255,0.75)" />
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  bankBlock: { flex: 1 },
  bankName: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  alias: {
    color: "#FFFFFF",
    fontSize: 17,
    fontFamily: "Manrope_800ExtraBold",
    marginTop: 2,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  typePill: {
    backgroundColor: "rgba(0,0,0,0.28)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.5,
  },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  numberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  cardNumber: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 1.2,
    fontVariant: ["tabular-nums"],
  },
  metaRow: {
    flexDirection: "row",
    gap: 12,
  },
  metaItem: { flex: 1.5, gap: 2 },
  metaItemSmall: { flex: 0.8, gap: 2 },
  metaLabel: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 9,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.8,
  },
  metaVal: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
  },
  extraBlock: {
    backgroundColor: "rgba(0,0,0,0.24)",
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  extraRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  extraLabel: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontFamily: "Manrope_700Bold",
    width: 68,
  },
  extraVal: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
    flex: 1,
    fontVariant: ["tabular-nums"],
  },
  notes: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontFamily: "Manrope_400Regular",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 2,
  },
  revealBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  revealText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  copiedText: {
    color: "#10B981",
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
});
