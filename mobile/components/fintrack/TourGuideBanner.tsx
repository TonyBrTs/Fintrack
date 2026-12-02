import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft, ArrowRight, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";

export interface FormGuideField {
  label: string;
  detail: string;
}

interface TourGuideBannerProps {
  badge: string;
  title: string;
  fields: FormGuideField[];
  accent: string;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

/**
 * Compact interactive guide card rendered inside native Android/iOS Modals
 * when the onboarding tour opens a real creation form (Expense, Recurring, Goal).
 */
export function TourGuideBanner({
  badge,
  title,
  fields,
  accent,
  onPrev,
  onNext,
  onClose,
}: TourGuideBannerProps) {
  const { palette, language, t } = useApp();
  const isEn = language === "en";

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.inputBg,
          borderColor: `${accent}70`,
          borderLeftColor: accent,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text style={[styles.badge, { color: accent }]}>{badge}</Text>
        <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
          <Text style={[styles.skipText, { color: palette.textMuted }]}>
            {isEn ? "Exit" : "Salir"}
          </Text>
          <X size={14} color={palette.textMuted} />
        </Pressable>
      </View>

      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>

      <View style={styles.fieldsWrap}>
        {fields.map((f) => (
          <View key={f.label} style={styles.fieldRow}>
            <View style={[styles.dot, { backgroundColor: accent }]} />
            <Text style={[styles.fieldText, { color: palette.textMuted }]}>
              <Text style={[styles.fieldLabel, { color: palette.text }]}>{f.label}: </Text>
              {f.detail}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onPrev}
          style={[styles.prevBtn, { borderColor: palette.border, backgroundColor: palette.card }]}
        >
          <ArrowLeft size={14} color={palette.text} />
          <Text style={[styles.prevText, { color: palette.text }]}>{t("common.back")}</Text>
        </Pressable>
        <Pressable onPress={onNext} style={[styles.nextBtn, { backgroundColor: accent }]}>
          <Text style={styles.nextText}>{isEn ? "Got it, continue" : "Entendido, seguir"}</Text>
          <ArrowRight size={14} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 3.5,
    padding: 12,
    gap: 8,
    marginBottom: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badge: {
    fontSize: 10,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: 0.6,
  },
  closeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  skipText: {
    fontSize: 11,
    fontFamily: "Manrope_600SemiBold",
  },
  title: {
    fontSize: 14.5,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.2,
  },
  fieldsWrap: {
    gap: 5,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 5,
  },
  fieldText: {
    flex: 1,
    fontSize: 11.5,
    fontFamily: "Manrope_500Medium",
    lineHeight: 16.5,
  },
  fieldLabel: {
    fontFamily: "Manrope_700Bold",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  prevBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  prevText: {
    fontSize: 12,
    fontFamily: "Manrope_700Bold",
  },
  nextBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  nextText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontFamily: "Manrope_700Bold",
  },
});
