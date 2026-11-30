import React from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { useApp } from "@/contexts/AppContext";
import type { TimeFilterPreset } from "@/lib/format";

const PRESETS: Array<{ key: TimeFilterPreset; label: string }> = [
  { key: "this_month", label: "Este mes" },
  { key: "last_7_days", label: "7 días" },
  { key: "last_month", label: "Mes pasado" },
  { key: "this_year", label: "Año" },
  { key: "all", label: "Todo" },
];

interface TimeFilterBarProps {
  value: TimeFilterPreset;
  onChange: (preset: TimeFilterPreset) => void;
}

export function TimeFilterBar({ value, onChange }: TimeFilterBarProps) {
  const { palette } = useApp();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {PRESETS.map((item) => {
        const active = value === item.key;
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
              {item.label}
            </Text>
          </Pressable>
        );
      })}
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
  pillText: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
});
