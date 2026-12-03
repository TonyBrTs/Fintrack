import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Landmark,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { paymentMethodService } from "@/services";
import { CATEGORY_HEX } from "@/constants/theme";
import { SelectField } from "@/components/fintrack/SelectField";
import {
  formatPaymentMethodLabel,
  type PaymentMethodRecord,
  type PaymentMethodType,
} from "@/types";

const COLOR_KEYS = Object.keys(CATEGORY_HEX);

function getTypeLabel(type: PaymentMethodType, isEn: boolean): string {
  switch (type) {
    case "credit":
      return isEn ? "Credit Card" : "Tarjeta de Crédito";
    case "debit":
      return isEn ? "Debit Card" : "Tarjeta de Débito";
    case "cash":
      return isEn ? "Cash" : "Efectivo";
    case "transfer":
      return isEn ? "Bank Transfer" : "Transferencia";
    case "wallet":
      return isEn ? "Digital Wallet" : "Billetera Digital";
    default:
      return isEn ? "Other" : "Otro";
  }
}

function renderTypeIcon(type: PaymentMethodType, color: string) {
  switch (type) {
    case "credit":
    case "debit":
      return <CreditCard size={17} color={color} strokeWidth={2.2} />;
    case "cash":
      return <Banknote size={17} color={color} strokeWidth={2.2} />;
    case "transfer":
      return <Landmark size={17} color={color} strokeWidth={2.2} />;
    default:
      return <Wallet size={17} color={color} strokeWidth={2.2} />;
  }
}

export default function PaymentMethodsScreen() {
  const { palette, notifyDataChanged, language, t } = useApp();
  const isEn = language === "en";
  const { confirm, toast } = useFeedback();
  const router = useRouter();

  const [methods, setMethods] = useState<PaymentMethodRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<PaymentMethodType>("credit");
  const [last4, setLast4] = useState("");
  const [selectedColor, setSelectedColor] = useState("blue");
  const [creating, setCreating] = useState(false);

  const loadMethods = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await paymentMethodService.getPaymentMethods();
      setMethods(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMethods(false);
  }, [loadMethods]);

  const showLast4 = type === "credit" || type === "debit";
  const previewLabel = name.trim()
    ? formatPaymentMethodLabel(name, showLast4 ? last4 : undefined)
    : isEn
      ? "e.g. AMEX (*3805)"
      : "Ej. AMEX (*3805)";

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast(
        isEn ? "Enter a name for this payment method." : "Escribe un nombre para este método.",
        "error"
      );
      return;
    }
    const cleanLast4 = last4.replace(/\D/g, "");
    if (showLast4 && cleanLast4.length > 0 && cleanLast4.length !== 4) {
      toast(
        isEn ? "Last 4 digits must be 4 numbers (or leave blank)." : "Los últimos 4 dígitos deben ser 4 números (o déjalo vacío).",
        "error"
      );
      return;
    }

    setCreating(true);
    try {
      const res = await paymentMethodService.createPaymentMethod({
        name: trimmed,
        type,
        last4: showLast4 && cleanLast4.length === 4 ? cleanLast4 : undefined,
        color: selectedColor,
      });
      if (!res.ok) {
        toast(
          res.error || (isEn ? "Could not save payment method." : "No se pudo guardar el método."),
          "error"
        );
        return;
      }
      setName("");
      setLast4("");
      toast(isEn ? "Payment method added" : "Método de pago agregado", "success");
      notifyDataChanged();
      loadMethods(true);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (item: PaymentMethodRecord) => {
    const display = formatPaymentMethodLabel(item.name, item.last4);
    confirm({
      title: isEn ? "Delete payment method" : "Eliminar método de pago",
      message: isEn
        ? `Remove "${display}"? Past transactions will keep their label.`
        : `¿Eliminar "${display}"? Los movimientos anteriores conservarán su etiqueta.`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        const res = await paymentMethodService.deletePaymentMethod(item.id);
        if (!res.ok) {
          toast(
            res.error || (isEn ? "Could not delete." : "No se pudo eliminar."),
            "error"
          );
          return;
        }
        toast(isEn ? "Payment method deleted" : "Método eliminado", "success");
        notifyDataChanged();
        loadMethods(true);
      },
    });
  };

  const typeOptions: Array<{ value: PaymentMethodType; label: string }> = [
    { value: "credit", label: getTypeLabel("credit", isEn) },
    { value: "debit", label: getTypeLabel("debit", isEn) },
    { value: "wallet", label: getTypeLabel("wallet", isEn) },
    { value: "transfer", label: getTypeLabel("transfer", isEn) },
    { value: "cash", label: getTypeLabel("cash", isEn) },
    { value: "other", label: getTypeLabel("other", isEn) },
  ];

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          >
            <ArrowLeft size={20} color={palette.text} />
          </Pressable>
          <Text style={[styles.title, { color: palette.text }]}>
            {t("more.paymentMethodsTitle")}
          </Text>
        </View>

        <View style={styles.controls}>
          <View
            style={[
              styles.creatorCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <View style={styles.creatorTop}>
              <Text style={[styles.label, { color: palette.textMuted }]}>
                {isEn ? "NEW PAYMENT METHOD" : "NUEVO MÉTODO DE PAGO"}
              </Text>
              <Text style={[styles.previewTag, { color: palette.accentBar }]} numberOfLines={1}>
                {previewLabel}
              </Text>
            </View>

            <SelectField
              label={isEn ? "TYPE" : "TIPO"}
              value={type}
              onChange={(v) => setType(v as PaymentMethodType)}
              options={typeOptions}
            />

            <View style={styles.inputRow}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={
                  type === "credit"
                    ? isEn
                      ? "e.g. AMEX, Visa Cashback..."
                      : "Ej. AMEX, Visa Cashback..."
                    : type === "debit"
                      ? isEn
                        ? "e.g. Main Debit, Chase..."
                        : "Ej. Débito Nómina, BAC..."
                      : isEn
                        ? "e.g. Apple Pay, PayPal..."
                        : "Ej. Apple Pay, SINPE, PayPal..."
                }
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
              {showLast4 ? (
                <TextInput
                  value={last4}
                  onChangeText={(txt) => setLast4(txt.replace(/\D/g, "").slice(0, 4))}
                  placeholder="3805"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="number-pad"
                  maxLength={4}
                  style={[
                    styles.last4Input,
                    {
                      backgroundColor: palette.inputBg,
                      borderColor: palette.border,
                      color: palette.text,
                    },
                  ]}
                />
              ) : null}
              <Pressable
                onPress={handleCreate}
                disabled={creating}
                style={[styles.createBtn, { backgroundColor: palette.primary }]}
              >
                {creating ? (
                  <ActivityIndicator color={palette.primaryText} size="small" />
                ) : (
                  <Plus size={20} color={palette.primaryText} />
                )}
              </Pressable>
            </View>

            {showLast4 ? (
              <Text style={[styles.hint, { color: palette.textMuted }]}>
                {isEn
                  ? "Optional: add the last 4 digits to display as Name (*1234)."
                  : "Opcional: agrega los últimos 4 dígitos para verlo como Nombre (*1234)."}
              </Text>
            ) : null}

            <View style={styles.colorRow}>
              {COLOR_KEYS.map((key) => {
                const hex = CATEGORY_HEX[key];
                const active = selectedColor === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setSelectedColor(key)}
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: hex,
                        borderColor: active ? palette.text : "transparent",
                        borderWidth: active ? 2.5 : 0,
                      },
                    ]}
                  />
                );
              })}
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : (
          <FlatList
            data={methods}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadMethods(true)}
                tintColor={palette.primary}
              />
            }
            ListEmptyComponent={
              <Text style={[styles.empty, { color: palette.textMuted }]}>
                {isEn
                  ? "No custom payment methods yet. Add your cards or wallets above — standard international options are always available."
                  : "Aún no tienes métodos personalizados. Agrega tus tarjetas o billeteras arriba; las opciones internacionales base siempre están disponibles."}
              </Text>
            }
            renderItem={({ item }) => {
              const hex = CATEGORY_HEX[item.color || "blue"] || palette.accentBar;
              return (
                <View
                  style={[
                    styles.row,
                    { backgroundColor: palette.card, borderColor: palette.border },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${hex}22` }]}>
                    {renderTypeIcon(item.type, hex)}
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.itemName, { color: palette.text }]} numberOfLines={1}>
                      {formatPaymentMethodLabel(item.name, item.last4)}
                    </Text>
                    <Text style={[styles.itemMeta, { color: palette.textMuted }]}>
                      {getTypeLabel(item.type, isEn)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleDelete(item)}
                    style={[styles.delBtn, { backgroundColor: palette.expenseSoft }]}
                  >
                    <Trash2 size={16} color={palette.expense} />
                  </Pressable>
                </View>
              );
            }}
          />
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.3 },
  controls: { paddingHorizontal: 16, gap: 12, marginBottom: 12 },
  creatorCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  creatorTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  previewTag: { fontSize: 11.5, fontFamily: "Manrope_700Bold", flexShrink: 1 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 14,
    fontFamily: "Manrope_500Medium",
  },
  last4Input: {
    width: 74,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    minHeight: 44,
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  createBtn: {
    width: 46,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  hint: { fontSize: 11.5, fontFamily: "Manrope_500Medium", marginTop: -4 },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 },
  swatch: { width: 24, height: 24, borderRadius: 12 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  empty: { textAlign: "center", marginTop: 28, fontSize: 13.5, lineHeight: 20, paddingHorizontal: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  itemName: { fontSize: 14, fontFamily: "Manrope_700Bold" },
  itemMeta: { fontSize: 12, marginTop: 1, fontFamily: "Manrope_500Medium" },
  delBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
