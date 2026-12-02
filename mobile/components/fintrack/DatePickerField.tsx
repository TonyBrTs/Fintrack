import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatDateDDMMYYYY, getTodayLocal, parseCalendarDate } from "@/lib/format";
import { MONTHS_FULL } from "@/lib/i18n";

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (nextIso: string) => void;
  label?: string;
  compact?: boolean;
}

const WEEKDAYS_MAP = {
  es: ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"],
  en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
};

function formatISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function DatePickerField({ value, onChange, label, compact = false }: DatePickerFieldProps) {
  const { palette, language, t } = useApp();
  const MONTH_NAMES = MONTHS_FULL[language];
  const WEEKDAYS = WEEKDAYS_MAP[language];
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => parseCalendarDate(value || getTodayLocal()), [value]);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  const openPicker = () => {
    const d = parseCalendarDate(value || getTodayLocal());
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setOpen(true);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Build explicit 7-column week rows so Android sub-pixel rounding can never misalign columns
  const weeks = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0, Sunday = 6
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<number | null> = [];
    for (let i = 0; i < startOffset; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);

    const rows: Array<Array<number | null>> = [];
    for (let i = 0; i < list.length; i += 7) {
      rows.push(list.slice(i, i + 7));
    }
    return rows;
  }, [viewYear, viewMonth]);

  const todayIso = getTodayLocal();
  const yesterdayIso = useMemo(() => {
    const d = parseCalendarDate(todayIso);
    d.setDate(d.getDate() - 1);
    return formatISO(d.getFullYear(), d.getMonth(), d.getDate());
  }, [todayIso]);

  const selectedIso = value || todayIso;

  return (
    <View style={compact ? styles.wrapCompact : styles.wrap}>
      {label ? <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text> : null}
      <Pressable
        onPress={openPicker}
        style={[
          compact ? styles.triggerCompact : styles.trigger,
          { backgroundColor: palette.inputBg, borderColor: palette.border },
        ]}
      >
        <Calendar size={compact ? 14 : 17} color={palette.textMuted} />
        <Text
          style={[compact ? styles.triggerTextCompact : styles.triggerText, { color: palette.text }]}
          numberOfLines={1}
        >
          {formatDateDDMMYYYY(selectedIso)}
        </Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            style={[
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.header}>
              <Pressable
                onPress={prevMonth}
                style={({ pressed }) => [
                  styles.navBtn,
                  { backgroundColor: palette.inputBg, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <ChevronLeft size={18} color={palette.text} />
              </Pressable>
              <Text style={[styles.monthTitle, { color: palette.text }]}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <Pressable
                onPress={nextMonth}
                style={({ pressed }) => [
                  styles.navBtn,
                  { backgroundColor: palette.inputBg, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <ChevronRight size={18} color={palette.text} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <View key={w} style={styles.weekCellWrap}>
                  <Text style={[styles.weekCell, { color: palette.textMuted }]}>{w}</Text>
                </View>
              ))}
            </View>

            <View style={styles.weeksWrap}>
              {weeks.map((week, wIdx) => (
                <View key={`w-${wIdx}`} style={styles.daysRow}>
                  {week.map((day, dIdx) => {
                    if (day === null) {
                      return <View key={`empty-${wIdx}-${dIdx}`} style={styles.daySlot} />;
                    }
                    const iso = formatISO(viewYear, viewMonth, day);
                    const isSelected = iso === selectedIso;
                    const isToday = iso === todayIso;
                    return (
                      <View key={iso} style={styles.daySlot}>
                        <Pressable
                          onPress={() => {
                            onChange(iso);
                            setOpen(false);
                          }}
                          style={({ pressed }) => [
                            styles.dayCircle,
                            isSelected && { backgroundColor: palette.primary },
                            !isSelected &&
                              isToday && {
                                borderWidth: 1.5,
                                borderColor: palette.accentBar,
                                backgroundColor: palette.primarySoft,
                              },
                            pressed && !isSelected && { backgroundColor: palette.inputBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              {
                                color: isSelected
                                  ? palette.primaryText
                                  : isToday
                                    ? palette.accentBar
                                    : palette.text,
                              },
                            ]}
                          >
                            {day}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>

            <View style={styles.footer}>
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => {
                    onChange(todayIso);
                    setOpen(false);
                  }}
                  style={[
                    styles.todayBtn,
                    { backgroundColor: palette.inputBg, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.todayText, { color: palette.text }]}>{t("common.today")}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onChange(yesterdayIso);
                    setOpen(false);
                  }}
                  style={[
                    styles.todayBtn,
                    { backgroundColor: palette.inputBg, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.todayText, { color: palette.textMuted }]}>
                    {t("common.yesterday")}
                  </Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                style={[styles.closeBtn, { backgroundColor: palette.inputBg }]}
              >
                <X size={16} color={palette.textMuted} />
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  wrapCompact: { flex: 1, gap: 4 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  triggerCompact: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    minHeight: 40,
    gap: 7,
  },
  triggerText: {
    fontSize: 15,
    fontFamily: "Manrope_600SemiBold",
    fontVariant: ["tabular-nums"],
  },
  triggerTextCompact: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
    fontVariant: ["tabular-nums"],
  },
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  card: {
    width: "100%",
    maxWidth: 356,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontSize: 16,
    fontFamily: "Manrope_700Bold",
  },
  weekRow: {
    flexDirection: "row",
  },
  weekCellWrap: {
    flex: 1,
    alignItems: "center",
  },
  weekCell: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
  },
  weeksWrap: {
    gap: 4,
  },
  daysRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  daySlot: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
    fontVariant: ["tabular-nums"],
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  quickRow: {
    flexDirection: "row",
    gap: 8,
  },
  todayBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  todayText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
