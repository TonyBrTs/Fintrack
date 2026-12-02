import React, { useCallback, useEffect } from "react";
import { View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowDownLeft,
  ArrowUpRight,
  LayoutGrid,
  Target,
  Wallet,
} from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  OnboardingModal,
  getOnboardingStorageKey,
} from "@/components/fintrack/OnboardingModal";

export default function TabsLayout() {
  const { palette, t, tutorialVisible, openTutorial, closeTutorial } = useApp();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const bottomPad = insets.bottom + 12;

  useEffect(() => {
    let active = true;
    if (!user?.id) return;
    AsyncStorage.getItem(getOnboardingStorageKey(user.id))
      .then((seen) => {
        if (active && seen !== "true") {
          openTutorial();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleCloseTutorial = useCallback(() => {
    closeTutorial();
    if (user?.id) {
      AsyncStorage.setItem(getOnboardingStorageKey(user.id), "true").catch(() => {});
    }
  }, [closeTutorial, user?.id]);

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accentBar,
        tabBarInactiveTintColor: palette.tabInactive,
        tabBarStyle: {
          backgroundColor: palette.tabBar,
          borderTopColor: palette.border,
          borderTopWidth: 1,
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: "Manrope_600SemiBold",
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tab.summary"),
          tabBarIcon: ({ color, size }) => <Wallet size={size - 2} color={color} strokeWidth={1.8} />,
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: t("tab.expenses"),
          tabBarIcon: ({ color, size }) => <ArrowUpRight size={size - 2} color={color} strokeWidth={1.8} />,
        }}
      />
      <Tabs.Screen
        name="incomes"
        options={{
          title: t("tab.incomes"),
          tabBarIcon: ({ color, size }) => <ArrowDownLeft size={size - 2} color={color} strokeWidth={1.8} />,
        }}
      />
      <Tabs.Screen
        name="goals"
        options={{
          title: t("tab.goals"),
          tabBarIcon: ({ color, size }) => <Target size={size - 2} color={color} strokeWidth={1.8} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t("tab.more"),
          tabBarIcon: ({ color, size }) => <LayoutGrid size={size - 2} color={color} strokeWidth={1.8} />,
        }}
      />
    </Tabs>
    <OnboardingModal visible={tutorialVisible} onClose={handleCloseTutorial} />
    </View>
  );
}
