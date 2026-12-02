import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Calendar, CheckCircle2, Plus, Target } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useResetScrollOnFocus } from "@/hooks/useResetScrollOnFocus";
import { goalService } from "@/services";
import { formatCurrency, formatDateDDMMYYYY, formatDueDateLabel } from "@/lib/format";
import { monoFontFamily } from "@/constants/theme";
import { GoalFormModal } from "@/components/fintrack/GoalFormModal";
import { ContributeGoalModal } from "@/components/fintrack/ContributeGoalModal";
import { BrandScreenHeader } from "@/components/fintrack/BrandScreenHeader";
import { HeaderActionButton } from "@/components/fintrack/HeaderActionButton";
import { TourTarget, subscribeTourStep } from "@/components/fintrack/TourTarget";
import type { Goal } from "@/types";

export default function GoalsScreen() {
  const { palette, currency, dataVersion, notifyDataChanged, language, t } = useApp();
  const isEn = language === "en";
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [contributeGoal, setContributeGoal] = useState<Goal | null>(null);
  const listRef = useRef<FlatList<Goal>>(null);
  useResetScrollOnFocus(listRef as React.RefObject<FlatList<unknown> | null>);

  const loadGoals = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await goalService.getGoals();
      setGoals(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadGoals(false);
  }, [loadGoals, dataVersion]);

  useEffect(() => {
    let openedByTour = false;
    return subscribeTourStep((stepKey) => {
      if (stepKey === "goal-form") {
        setEditingGoal(null);
        setFormVisible(true);
        openedByTour = true;
      } else if (openedByTour) {
        setFormVisible(false);
        openedByTour = false;
      }
    });
  }, []);

  const summary = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
    const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount || 0), 0);
    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalSaved, totalTarget, pct };
  }, [goals]);

  const handleSaveGoal = async (data: Omit<Goal, "id">, editingId?: string) => {
    const res = editingId
      ? await goalService.updateGoal(editingId, data)
      : await goalService.createGoal(data);
    if (!res.ok) return { error: res.error || "No se pudo guardar la meta." };
    notifyDataChanged();
    return {};
  };

  const handleDeleteGoal = async (id: string) => {
    const res = await goalService.deleteGoal(id);
    if (!res.ok) return { error: res.error || "No se pudo eliminar la meta." };
    notifyDataChanged();
    return {};
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top"]}>
      <BrandScreenHeader
        title={t("goals.title")}
        subtitle={t("goals.subtitle")}
        rightSlot={
          <TourTarget id="goal-add-btn">
            <HeaderActionButton
              label={t("goals.newGoal")}
              tone="primary"
              onPress={() => {
                setEditingGoal(null);
                setFormVisible(true);
              }}
            />
          </TourTarget>
        }
      />
      <View style={styles.headerBlock}>

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <View style={styles.summaryTop}>
            <View>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>
                {t("goals.totalSaved")}
              </Text>
              <Text
                style={[
                  styles.summaryAmount,
                  { color: palette.income, fontFamily: monoFontFamily },
                ]}
              >
                {formatCurrency(summary.totalSaved, currency)}
              </Text>
            </View>
            <View style={[styles.pctBadge, { backgroundColor: palette.primarySoft }]}>
              <Text
                style={[styles.pctText, { color: palette.primary, fontFamily: monoFontFamily }]}
              >
                {summary.pct}%
              </Text>
            </View>
          </View>
          <View style={[styles.track, { backgroundColor: palette.inputBg }]}>
            <View
              style={[
                styles.fill,
                { width: `${summary.pct}%`, backgroundColor: palette.income },
              ]}
            />
          </View>
          <Text style={[styles.summarySub, { color: palette.textMuted }]}>
            {t("goals.globalTarget")}: {formatCurrency(summary.totalTarget, currency)} ·{" "}
            {goals.length}{" "}
            {goals.length === 1
              ? isEn
                ? "goal"
                : "meta"
              : isEn
                ? "goals"
                : "metas"}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={palette.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={goals}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadGoals(true)}
              tintColor={palette.primary}
            />
          }
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: palette.textMuted }]}>
              {t("goals.empty")}
            </Text>
          }
          renderItem={({ item }) => {
            const current = Number(item.current_amount || 0);
            const target = Math.max(1, Number(item.target_amount || 1));
            const pct = Math.min(100, Math.round((current / target) * 100));
            const completed = current >= item.target_amount;
            const due = formatDueDateLabel(item.deadline, language);

            return (
              <Pressable
                onPress={() => {
                  setEditingGoal(item);
                  setFormVisible(true);
                }}
                style={({ pressed }) => [
                  styles.goalCard,
                  {
                    backgroundColor: palette.card,
                    borderColor: completed ? palette.income : palette.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <View style={styles.goalTop}>
                  <View
                    style={[
                      styles.goalIcon,
                      { backgroundColor: completed ? palette.incomeSoft : palette.primarySoft },
                    ]}
                  >
                    {completed ? (
                      <CheckCircle2 size={18} color={palette.income} />
                    ) : (
                      <Target size={18} color={palette.primary} />
                    )}
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.goalName, { color: palette.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.goalCat, { color: palette.textMuted }]}>
                      {item.category || (isEn ? "Savings goal" : "Meta de ahorro")}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.goalPct,
                      {
                        color: completed ? palette.income : palette.primary,
                        fontFamily: monoFontFamily,
                      },
                    ]}
                  >
                    {pct}%
                  </Text>
                </View>

                <View style={[styles.track, { backgroundColor: palette.inputBg }]}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${pct}%`,
                        backgroundColor: completed ? palette.income : palette.primary,
                      },
                    ]}
                  />
                </View>

                <View style={styles.amountsRow}>
                  <Text
                    style={[styles.amountVal, { color: palette.text, fontFamily: monoFontFamily }]}
                  >
                    {formatCurrency(current, currency)}
                  </Text>
                  <Text
                    style={[
                      styles.amountTarget,
                      { color: palette.textMuted, fontFamily: monoFontFamily },
                    ]}
                  >
                    {isEn ? "of" : "de"} {formatCurrency(item.target_amount, currency)}
                  </Text>
                </View>

                <View style={styles.goalFooter}>
                  <View style={styles.deadlineRow}>
                    <Calendar size={13} color={due.urgent && !completed ? palette.warning : palette.textMuted} />
                    <Text
                      style={[
                        styles.deadlineText,
                        { color: due.urgent && !completed ? palette.warning : palette.textMuted },
                      ]}
                    >
                      {formatDateDDMMYYYY(item.deadline)} ({due.label})
                    </Text>
                  </View>

                  {!completed ? (
                    <Pressable
                      onPress={() => setContributeGoal(item)}
                      style={[styles.contribBtn, { backgroundColor: palette.incomeSoft }]}
                    >
                      <Plus size={14} color={palette.income} />
                      <Text style={[styles.contribText, { color: palette.income }]}>
                        {t("goals.contribute")}
                      </Text>
                    </Pressable>
                  ) : (
                    <Text style={[styles.doneTag, { color: palette.income }]}>
                      {t("goals.completed")}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <GoalFormModal
        visible={formVisible}
        editingGoal={editingGoal}
        onClose={() => setFormVisible(false)}
        onSave={handleSaveGoal}
        onDelete={handleDeleteGoal}
      />

      <ContributeGoalModal
        visible={Boolean(contributeGoal)}
        goal={contributeGoal}
        onClose={() => setContributeGoal(null)}
        onSuccess={() => notifyDataChanged()}
      />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: { fontSize: 24, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.4 },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  addBtnText: { color: "#FFFFFF", fontSize: 14, fontFamily: "Manrope_700Bold"},
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryLabel: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  summaryAmount: { fontSize: 22, fontFamily: "Manrope_800ExtraBold", marginTop: 2, fontVariant: ["tabular-nums"] },
  pctBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  pctText: { fontSize: 13, fontFamily: "Manrope_800ExtraBold"},
  summarySub: { fontSize: 12 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  listContent: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  emptyText: { textAlign: "center", marginTop: 40, fontSize: 14 },
  goalCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  goalTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  goalIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  goalName: { fontSize: 15, fontFamily: "Manrope_700Bold"},
  goalCat: { fontSize: 12, marginTop: 1 },
  goalPct: { fontSize: 14, fontFamily: "Manrope_800ExtraBold", fontVariant: ["tabular-nums"] },
  amountsRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  amountVal: { fontSize: 15, fontFamily: "Manrope_800ExtraBold", fontVariant: ["tabular-nums"] },
  amountTarget: { fontSize: 12, fontVariant: ["tabular-nums"] },
  goalFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  deadlineRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  deadlineText: { fontSize: 12, fontFamily: "Manrope_600SemiBold"},
  contribBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  contribText: { fontSize: 12, fontFamily: "Manrope_700Bold"},
  doneTag: { fontSize: 12, fontFamily: "Manrope_800ExtraBold"},
});
