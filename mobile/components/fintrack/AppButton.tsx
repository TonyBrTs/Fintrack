import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useApp } from "@/contexts/AppContext";

export type AppButtonVariant = "primary" | "income" | "danger" | "secondary" | "ghostDanger";
export type AppButtonSize = "sm" | "md";

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const GRADIENTS: Record<"primary" | "income" | "danger", [string, string]> = {
  primary: ["#3B82F6", "#2563EB"],
  income: ["#10B981", "#059669"],
  danger: ["#F43F5E", "#E11D48"],
};

const GLOW_COLORS: Record<"primary" | "income" | "danger", string> = {
  primary: "#2563EB",
  income: "#059669",
  danger: "#E11D48",
};

export function AppButton({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  style,
}: AppButtonProps) {
  const { palette, isDark } = useApp();
  const isDisabled = disabled || loading;
  const minHeight = size === "sm" ? 42 : 50;
  const paddingHorizontal = size === "sm" ? 14 : 18;
  const fontSize = size === "sm" ? 13 : 15;

  const handlePress = () => {
    if (isDisabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  if (variant === "primary" || variant === "income" || variant === "danger") {
    return (
      <Pressable
        onPress={handlePress}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.shadowWrap,
          {
            shadowColor: GLOW_COLORS[variant],
            opacity: isDisabled ? 0.6 : 1,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          },
          style,
        ]}
      >
        <LinearGradient
          colors={GRADIENTS[variant]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradientBtn, { minHeight, paddingHorizontal }]}
        >
          <View style={styles.topRim} />
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={styles.content}>
              {icon}
              <Text style={[styles.gradientText, { fontSize }]}>{label}</Text>
            </View>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const isGhostDanger = variant === "ghostDanger";
  const bg = isGhostDanger
    ? palette.expenseSoft
    : isDark
      ? "#162038"
      : "#FFFFFF";
  const borderColor = isGhostDanger
    ? "rgba(251, 113, 133, 0.35)"
    : isDark
      ? "rgba(255, 255, 255, 0.14)"
      : "#CBD5E1";
  const textColor = isGhostDanger ? palette.expense : palette.text;

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.outlineBtn,
        {
          minHeight,
          paddingHorizontal,
          backgroundColor: bg,
          borderColor,
          opacity: isDisabled ? 0.6 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.outlineText, { color: textColor, fontSize }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: 999,
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  gradientBtn: {
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  topRim: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.28)",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  gradientText: {
    color: "#FFFFFF",
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.1,
  },
  outlineBtn: {
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineText: {
    fontFamily: "Manrope_700Bold",
    letterSpacing: 0.1,
  },
});
