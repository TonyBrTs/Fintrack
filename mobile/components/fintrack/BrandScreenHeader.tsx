import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useApp } from "@/contexts/AppContext";

interface BrandScreenHeaderProps {
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
}

export function BrandScreenHeader({ title, subtitle, rightSlot }: BrandScreenHeaderProps) {
  const { palette, isDark } = useApp();

  return (
    <View style={[styles.topBar, { borderBottomColor: palette.hairline }]}>
      <View style={styles.brandHeader}>
        <View
          style={[
            styles.brandMarkBox,
            {
              backgroundColor: isDark ? "#0D1526" : "#090D16",
              borderColor: isDark ? "rgba(96, 165, 250, 0.25)" : "rgba(15, 23, 42, 0.12)",
            },
          ]}
        >
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.brandMarkImg}
            resizeMode="contain"
          />
        </View>
        <View style={styles.titleWrap}>
          <Text style={[styles.pageTitle, { color: palette.text }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.pageSubtitle, { color: palette.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    flex: 1,
    minWidth: 0,
  },
  brandMarkBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    padding: 6,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  brandMarkImg: {
    width: "100%",
    height: "100%",
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  pageTitle: {
    fontSize: 22,
    fontFamily: "Manrope_800ExtraBold",
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    fontSize: 11,
    fontFamily: "Manrope_600SemiBold",
    letterSpacing: 0.6,
    marginTop: 1,
  },
  rightSlot: {
    flexShrink: 0,
  },
});
