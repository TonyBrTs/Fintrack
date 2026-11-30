import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { formatDateDDMMYYYY, getTodayLocal, parseCalendarDate } from "@/lib/format";

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (nextIso: string) => void;
  label?: string;
}

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

function formatISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function DatePickerField({ value, onChange, label }: DatePickerFieldProps) {
  const { palette } = useApp();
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

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Monday = 0, Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: Array<number | null> = [];
    for (let i = 0; i < startOffset; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [viewYear, viewMonth]);

  const todayIso = getTodayLocal();
  const selectedIso = value || todayIso;

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text> : null}
      <Pressable
        onPress={openPicker}
        style={[
          styles.trigger,
          { backgroundColor: palette.inputBg, borderColor: palette.border },
        ]}
      >
        <Calendar size={17} color={palette.textMuted} />
        <Text style={[styles.triggerText, { color: palette.text }]}>
          {formatDateDDMMYYYY(selectedIso)}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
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
                style={[styles.navBtn, { backgroundColor: palette.inputBg }]}
              >
                <ChevronLeft size={18} color={palette.text} />
              </Pressable>
              <Text style={[styles.monthTitle, { color: palette.text }]}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <Pressable
                onPress={nextMonth}
                style={[styles.navBtn, { backgroundColor: palette.inputBg }]}
              >
                <ChevronRight size={18} color={palette.text} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={[styles.weekCell, { color: palette.textMuted }]}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const iso = formatISO(viewYear, viewMonth, day);
                const isSelected = iso === selectedIso;
                const isToday = iso === todayIso;
                return (
                  <Pressable
                    key={iso}
                    onPress={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      isSelected && { backgroundColor: palette.primary },
                      !isSelected && isToday && { borderWidth: 1, borderColor: palette.accentBar },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        { color: isSelected ? palette.primaryText : palette.text },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footer}>
              <Pressable
                onPress={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                style={[styles.todayBtn, { backgroundColor: palette.inputBg, borderColor: palette.border }]}
              >
                <Text style={[styles.todayText, { color: palette.text }]}>Hoy</Text>
              </Pressable>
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
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  triggerText: {
    fontSize: 15,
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
    maxWidth: 360,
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
  weekCell: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.2857%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  dayText: {
    fontSize: 13,
    fontFamily: "Manrope_600SemiBold",
    fontVariant: ["tabular-nums"],
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  todayBtn: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  todayText: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});
