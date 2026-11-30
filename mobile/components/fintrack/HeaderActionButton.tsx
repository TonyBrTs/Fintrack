import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Plus } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";

export type HeaderActionTone = "expense" | "income" | "primary";

interface HeaderActionButtonProps {
  label: string;
  tone: HeaderActionTone;
  onPress: () => void;
}

const TONE_STYLES: Record<
  HeaderActionTone,
  {
    darkGradient: [string, string];
    lightGradient: [string, string];
    darkBorder: string;
    lightBorder: string;
    darkBadgeBg: string;
    lightBadgeBg: string;
    iconColorDark: string;
    iconColorLight: string;
  }
> = {
  expense: {
    darkGradient: ["rgba(244, 63, 94, 0.22)", "rgba(244, 63, 94, 0.09)"],
    lightGradient: ["#FFF1F2", "#FFE4E6"],
    darkBorder: "rgba(244, 63, 94, 0.38)",
    lightBorder: "rgba(244, 63, 94, 0.30)",
    darkBadgeBg: "rgba(244, 63, 94, 0.26)",
    lightBadgeBg: "rgba(244, 63, 94, 0.16)",
    iconColorDark: "#FB7185",
    iconColorLight: "#E11D48",
  },
  income: {
    darkGradient: ["rgba(16, 185, 129, 0.22)", "rgba(16, 185, 129, 0.09)"],
    lightGradient: ["#ECFDF5", "#D1FAE5"],
    darkBorder: "rgba(16, 185, 129, 0.40)",
    lightBorder: "rgba(16, 185, 129, 0.30)",
    darkBadgeBg: "rgba(16, 185, 129, 0.26)",
    lightBadgeBg: "rgba(16, 185, 129, 0.16)",
    iconColorDark: "#34D399",
    iconColorLight: "#059669",
  },
  primary: {
    darkGradient: ["rgba(59, 130, 246, 0.24)", "rgba(37, 99, 235, 0.10)"],
    lightGradient: ["#EFF6FF", "#DBEAFE"],
    darkBorder: "rgba(96, 165, 250, 0.40)",
    lightBorder: "rgba(37, 99, 235, 0.28)",
    darkBadgeBg: "rgba(59, 130, 246, 0.28)",
    lightBadgeBg: "rgba(37, 99, 235, 0.15)",
    iconColorDark: "#60A5FA",
    iconColorLight: "#2563EB",
  },
};

export function HeaderActionButton({ label, tone, onPress }: HeaderActionButtonProps) {
  const { palette, isDark } = useApp();
  const cfg = TONE_STYLES[tone];

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.wrap,
        { transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      <LinearGradient
        colors={isDark ? cfg.darkGradient : cfg.lightGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.btn,
          { borderColor: isDark ? cfg.darkBorder : cfg.lightBorder },
        ]}
      >
        <View
          style={[
            styles.iconBadge,
            { backgroundColor: isDark ? cfg.darkBadgeBg : cfg.lightBadgeBg },
          ]}
        >
          <Plus
            size={14}
            color={isDark ? cfg.iconColorDark : cfg.iconColorLight}
            strokeWidth={2.8}
          />
        </View>
        <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
  },
  btn: {
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 8,
    paddingRight: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
    letterSpacing: -0.1,
  },
});
