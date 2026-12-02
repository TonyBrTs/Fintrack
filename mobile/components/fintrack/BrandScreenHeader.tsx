import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Cloud, CloudOff, RefreshCw } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useSync } from "@/contexts/SyncContext";
import { TourTarget } from "@/components/fintrack/TourTarget";

interface BrandScreenHeaderProps {
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
  showSyncBadge?: boolean;
  syncBadgeTourId?: string;
}

export function BrandScreenHeader({
  title,
  subtitle,
  rightSlot,
  showSyncBadge = true,
  syncBadgeTourId,
}: BrandScreenHeaderProps) {
  const { palette, isDark, t } = useApp();
  const { isOffline, isSyncing, pendingCount, syncNow } = useSync();

  const statusColor = isSyncing
    ? palette.accentBar
    : isOffline || pendingCount > 0
      ? palette.warning
      : palette.income;

  const subtitleText = isSyncing
    ? t("sync.syncing")
    : pendingCount > 0
      ? pendingCount === 1
        ? t("sync.pendingOne")
        : t("sync.pendingMany", { count: pendingCount })
      : isOffline
        ? t("sync.offline")
        : subtitle;

  const brandButton = (
    <Pressable
      onPress={() => syncNow(false)}
      style={({ pressed }) => [styles.brandWrap, { opacity: pressed ? 0.78 : 1 }]}
    >
      <Image
        source={require("../../assets/images/logo.png")}
        style={styles.brandMarkImg}
        resizeMode="contain"
      />
      {showSyncBadge ? (
        <View
          style={[
            styles.cloudBadge,
            {
              backgroundColor: statusColor,
              borderColor: isDark ? "#090D16" : "#E8EDF5",
            },
          ]}
        >
          {isSyncing ? (
            <RefreshCw size={8} color="#FFFFFF" strokeWidth={2.8} />
          ) : isOffline || pendingCount > 0 ? (
            <CloudOff size={8} color="#090D16" strokeWidth={2.8} />
          ) : (
            <Cloud size={8} color="#FFFFFF" strokeWidth={2.8} />
          )}
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <View style={[styles.topBar, { borderBottomColor: palette.hairline }]}>
      <View style={styles.brandHeader}>
        {syncBadgeTourId ? <TourTarget id={syncBadgeTourId}>{brandButton}</TourTarget> : brandButton}

        <View style={styles.titleWrap}>
          <Text style={[styles.pageTitle, { color: palette.text }]} numberOfLines={1}>
            {title}
          </Text>
          <Text
            style={[
              styles.pageSubtitle,
              {
                color:
                  isSyncing
                    ? palette.accentBar
                    : isOffline || pendingCount > 0
                      ? palette.warning
                      : palette.textMuted,
              },
            ]}
            numberOfLines={1}
          >
            {subtitleText}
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
  brandWrap: {
    position: "relative",
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  brandMarkImg: {
    width: 34,
    height: 34,
  },
  cloudBadge: {
    position: "absolute",
    right: -3,
    bottom: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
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
