import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useApp } from "@/contexts/AppContext";
import { monoFontFamily } from "@/constants/theme";

interface KPICardProps {
  label: string;
  value: string;
  subtitle?: string;
  accentColor: string;
  accentBg: string;
  icon: React.ReactNode;
}

export function KPICard({
  label,
  value,
  subtitle,
  accentColor,
  accentBg,
  icon,
}: KPICardProps) {
  const { palette } = useApp();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.label, { color: palette.textMuted }]} numberOfLines={1}>
          {label}
        </Text>
        <View style={[styles.iconBox, { backgroundColor: accentBg }]}>{icon}</View>
      </View>
      <Text
        style={[
          styles.value,
          {
            color: accentColor,
            fontFamily: monoFontFamily,
          },
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: palette.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    flex: 1,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontSize: 19,
    fontFamily: "Manrope_800ExtraBold",
    fontVariant: ["tabular-nums"],
  },
  subtitle: {
    fontSize: 11,
    fontFamily: "Manrope_500Medium",
  },
});
