import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Calendar } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import type { TimeFilterPreset } from "@/lib/format";

const PRESETS: Array<{ key: TimeFilterPreset; labelKey: string }> = [
  { key: "this_month", labelKey: "period.this_month" },
  { key: "last_7_days", labelKey: "period.last_7_days" },
  { key: "last_month", labelKey: "period.last_month" },
  { key: "this_year", labelKey: "period.this_year" },
  { key: "all", labelKey: "period.all" },
];

interface TimeFilterBarProps {
  value: TimeFilterPreset;
  onChange: (preset: TimeFilterPreset) => void;
  showCustom?: boolean;
  isCustomActive?: boolean;
  onSelectCustom?: () => void;
}

export function TimeFilterBar({
  value,
  onChange,
  showCustom = false,
  isCustomActive = false,
  onSelectCustom,
}: TimeFilterBarProps) {
  const { palette, language, t } = useApp();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {PRESETS.map((item) => {
        const active = !isCustomActive && value === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            style={[
              styles.pill,
              {
                backgroundColor: active ? palette.primary : "transparent",
                borderColor: active ? palette.primary : palette.border,
              },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                { color: active ? palette.primaryText : palette.textMuted },
              ]}
            >
              {t(item.labelKey)}
            </Text>
          </Pressable>
        );
      })}

      {showCustom && onSelectCustom ? (
        <Pressable
          onPress={onSelectCustom}
          style={[
            styles.pill,
            styles.customPill,
            {
              backgroundColor: isCustomActive ? palette.primary : "transparent",
              borderColor: isCustomActive ? palette.primary : palette.border,
            },
          ]}
        >
          <Calendar
            size={13}
            color={isCustomActive ? palette.primaryText : palette.textMuted}
          />
          <Text
            style={[
              styles.pillText,
              { color: isCustomActive ? palette.primaryText : palette.textMuted },
            ]}
          >
            {language === "en" ? "Date / Range" : "Fecha / Rango"}
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    paddingVertical: 2,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  customPill: {
    flexDirection: "row",
    gap: 6,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
});
