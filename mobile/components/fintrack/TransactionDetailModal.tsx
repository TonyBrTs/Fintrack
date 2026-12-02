import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CreditCard,
  Pencil,
  Tag,
  Trash2,
  X,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";
import { useFeedback } from "@/contexts/FeedbackContext";
import { AppButton } from "@/components/fintrack/AppButton";
import { formatCurrency, formatDateDDMMYYYY, formatDateGroupHeader } from "@/lib/format";
import { translateCategoryLabel, translatePaymentLabel } from "@/lib/i18n";
import { getCategoryHex } from "@/constants/theme";
import type { Category, Expense, Income } from "@/types";

interface TransactionDetailModalProps {
  visible: boolean;
  kind: "expense" | "income";
  item: Expense | Income | null;
  categories: Category[];
  onClose: () => void;
  onEdit: (item: Expense | Income) => void;
  onDelete: (id: string) => Promise<{ error?: string }>;
}

export function TransactionDetailModal({
  visible,
  kind,
  item,
  categories,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailModalProps) {
  const { palette, currency, language, t } = useApp();
  const isEn = language === "en";
  const insets = useSafeAreaInsets();
  const { confirm, toast } = useFeedback();
  const [deleting, setDeleting] = useState(false);

  if (!item) return null;

  const isExpense = kind === "expense";
  const categoryOrSource = isExpense
    ? (item as Expense).category
    : (item as Income).source;
  const accent = isExpense ? palette.expense : palette.income;
  const accentSoft = isExpense ? palette.expenseSoft : palette.incomeSoft;
  const catColor = getCategoryHex(categoryOrSource, categories);
  const itemCurrency = item.currency || currency;
  const relativeDay = formatDateGroupHeader(item.date);
  const exactDate = formatDateDDMMYYYY(item.date);
  const translatedDay =
    relativeDay === "Hoy"
      ? t("common.today")
      : relativeDay === "Ayer"
        ? t("common.yesterday")
        : null;
  const dateDisplay = translatedDay ? `${translatedDay} · ${exactDate}` : exactDate;

  const handleDeletePress = () => {
    confirm({
      title: isEn
        ? isExpense
          ? "Delete expense"
          : "Delete income"
        : isExpense
          ? "Eliminar gasto"
          : "Eliminar ingreso",
      message: isEn
        ? `Are you sure you want to delete "${item.description || translateCategoryLabel(categoryOrSource, language)}"?`
        : `¿Seguro que deseas eliminar "${item.description || categoryOrSource}"?`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        setDeleting(true);
        try {
          const res = await onDelete(item.id);
          if (res.error) {
            toast(res.error, "error");
          } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
            toast(
              isEn
                ? isExpense
                  ? "Expense deleted"
                  : "Income deleted"
                : isExpense
                  ? "Gasto eliminado"
                  : "Ingreso eliminado",
              "success"
            );
            onClose();
          }
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  return (
    <BottomSheetModal visible={visible} onClose={onClose} avoidKeyboard={false}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
          </View>

          <View style={styles.topRow}>
            <View style={[styles.typeBadge, { backgroundColor: accentSoft }]}>
              {isExpense ? (
                <ArrowUpRight size={14} color={accent} />
              ) : (
                <ArrowDownLeft size={14} color={accent} />
              )}
              <Text style={[styles.typeText, { color: accent }]}>
                {isEn
                  ? isExpense
                    ? "Expense summary"
                    : "Income summary"
                  : isExpense
                    ? "Resumen de gasto"
                    : "Resumen de ingreso"}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={palette.textMuted} />
            </Pressable>
          </View>

          <View style={styles.heroBlock}>
            <Text style={[styles.amount, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
              {isExpense ? "-" : "+"}
              {formatCurrency(Number(item.amount || 0), itemCurrency)}
            </Text>
            <Text style={[styles.description, { color: palette.text }]} numberOfLines={2}>
              {item.description || translateCategoryLabel(categoryOrSource, language)}
            </Text>
          </View>

          <View
            style={[
              styles.detailsCard,
              { backgroundColor: palette.inputBg, borderColor: palette.border },
            ]}
          >
            <View style={[styles.detailRow, { borderBottomColor: palette.hairline }]}>
              <View style={styles.detailLeft}>
                <Tag size={15} color={palette.textMuted} />
                <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                  {isEn
                    ? isExpense
                      ? "Category"
                      : "Source"
                    : isExpense
                      ? "Categoría"
                      : "Fuente"}
                </Text>
              </View>
              <View style={styles.catPill}>
                <View style={[styles.catDot, { backgroundColor: catColor }]} />
                <Text style={[styles.detailValue, { color: palette.text }]}>
                  {translateCategoryLabel(categoryOrSource, language)}
                </Text>
              </View>
            </View>

            <View style={[styles.detailRow, { borderBottomColor: palette.hairline }]}>
              <View style={styles.detailLeft}>
                <Calendar size={15} color={palette.textMuted} />
                <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                  {isEn ? "Date" : "Fecha"}
                </Text>
              </View>
              <Text style={[styles.detailValue, { color: palette.text }]}>{dateDisplay}</Text>
            </View>

            <View style={styles.detailRowLast}>
              <View style={styles.detailLeft}>
                <CreditCard size={15} color={palette.textMuted} />
                <Text style={[styles.detailLabel, { color: palette.textMuted }]}>
                  {isEn ? "Payment method" : "Método de pago"}
                </Text>
              </View>
              <Text style={[styles.detailValue, { color: palette.text }]}>
                {item.payment_method
                  ? translatePaymentLabel(item.payment_method, language)
                  : isEn
                    ? "Not specified"
                    : "No especificado"}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <AppButton
              label={t("common.delete")}
              variant="ghostDanger"
              size="sm"
              loading={deleting}
              icon={<Trash2 size={15} color={palette.expense} />}
              onPress={handleDeletePress}
              style={{ flex: 1 }}
            />
            <AppButton
              label={t("common.edit")}
              variant="primary"
              size="sm"
              disabled={deleting}
              icon={<Pencil size={15} color="#FFFFFF" />}
              onPress={() => {
                onClose();
                onEdit(item);
              }}
              style={{ flex: 1.4 }}
            />
          </View>
        </Pressable>
      </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 16,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 999,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  typeText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  heroBlock: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  amount: {
    fontSize: 32,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  description: {
    fontSize: 16,
    fontFamily: "Manrope_600SemiBold",
    textAlign: "center",
  },
  detailsCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  detailRowLast: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
    gap: 10,
  },
  detailLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: "Manrope_500Medium",
  },
  detailValue: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  deleteBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  deleteText: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
  editBtn: {
    flex: 1.4,
    minHeight: 48,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  editText: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
});
