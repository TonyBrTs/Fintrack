import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Plus } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/format";

interface BalanceHeroCardProps {
  netBalance: number;
  savingsRate: number;
  currency: string;
  onAddExpense: () => void;
  onAddIncome: () => void;
}

export function BalanceHeroCard({
  netBalance,
  savingsRate,
  currency,
  onAddExpense,
  onAddIncome,
}: BalanceHeroCardProps) {
  const { palette, isDark, language, t } = useApp();
  const isEn = language === "en";

  const trigger = (fn: () => void) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    fn();
  };

  return (
    <LinearGradient
      colors={
        isDark
          ? ["#152238", "#0F182B", "#0B1120"]
          : ["#FFFFFF", "#F8FAFC", "#EEF4FF"]
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.heroCard,
        {
          borderColor: isDark ? "rgba(96, 165, 250, 0.22)" : palette.border,
        },
      ]}
    >
      <View style={styles.heroTopRow}>
        <Text style={[styles.heroLabel, { color: palette.textMuted }]}>
          {t("summary.balance").toUpperCase()}
        </Text>
        <View
          style={[
            styles.ratePill,
            {
              backgroundColor: savingsRate >= 0 ? palette.incomeSoft : palette.expenseSoft,
              borderColor:
                savingsRate >= 0
                  ? "rgba(16, 185, 129, 0.28)"
                  : "rgba(244, 63, 94, 0.28)",
            },
          ]}
        >
          <View
            style={[
              styles.rateDot,
              { backgroundColor: savingsRate >= 0 ? palette.income : palette.expense },
            ]}
          />
          <Text
            style={[
              styles.ratePillText,
              { color: savingsRate >= 0 ? palette.income : palette.expense },
            ]}
          >
            {savingsRate >= 0
              ? `+${savingsRate}% ${isEn ? "savings" : "ahorro"}`
              : `${savingsRate}% balance`}
          </Text>
        </View>
      </View>

      <Text
        style={[
          styles.heroAmount,
          { color: netBalance >= 0 ? palette.text : palette.expense },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {formatCurrency(netBalance, currency)}
      </Text>

      <View
        style={[
          styles.heroDivider,
          {
            backgroundColor: isDark
              ? "rgba(255, 255, 255, 0.07)"
              : "rgba(15, 23, 42, 0.07)",
          },
        ]}
      />

      <View style={styles.actionRow}>
        <Pressable
          onPress={() => trigger(onAddExpense)}
          style={({ pressed }) => [
            styles.quickBtnWrap,
            { transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ["rgba(244, 63, 94, 0.20)", "rgba(244, 63, 94, 0.08)"]
                : ["#FFF1F2", "#FFE4E6"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.quickBtn,
              {
                borderColor: isDark
                  ? "rgba(244, 63, 94, 0.34)"
                  : "rgba(244, 63, 94, 0.28)",
              },
            ]}
          >
            <View
              style={[
                styles.quickIconCircle,
                {
                  backgroundColor: isDark
                    ? "rgba(244, 63, 94, 0.24)"
                    : "rgba(244, 63, 94, 0.16)",
                },
              ]}
            >
              <Plus size={16} color={palette.expense} strokeWidth={2.7} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.quickTitle, { color: palette.text }]}>
                {t("summary.addExpense")}
              </Text>
              <Text style={[styles.quickSub, { color: palette.textMuted }]}>
                {isEn ? "Add new" : "Registrar"}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => trigger(onAddIncome)}
          style={({ pressed }) => [
            styles.quickBtnWrap,
            { transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ["rgba(16, 185, 129, 0.22)", "rgba(16, 185, 129, 0.08)"]
                : ["#ECFDF5", "#D1FAE5"]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.quickBtn,
              {
                borderColor: isDark
                  ? "rgba(16, 185, 129, 0.36)"
                  : "rgba(16, 185, 129, 0.30)",
              },
            ]}
          >
            <View
              style={[
                styles.quickIconCircle,
                {
                  backgroundColor: isDark
                    ? "rgba(16, 185, 129, 0.24)"
                    : "rgba(16, 185, 129, 0.16)",
                },
              ]}
            >
              <Plus size={16} color={palette.income} strokeWidth={2.7} />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.quickTitle, { color: palette.text }]}>
                {t("summary.addIncome")}
              </Text>
              <Text style={[styles.quickSub, { color: palette.textMuted }]}>
                {isEn ? "Add new" : "Registrar"}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroLabel: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 1.2,
  },
  heroAmount: {
    fontSize: 38,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -1.4,
    fontVariant: ["tabular-nums"],
  },
  ratePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ratePillText: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
  },
  heroDivider: {
    height: 1,
    width: "100%",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickBtnWrap: {
    flex: 1,
  },
  quickBtn: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  quickIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: {
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.2,
  },
  quickSub: {
    fontSize: 11,
    fontFamily: "Manrope_500Medium",
    marginTop: 1,
  },
});
