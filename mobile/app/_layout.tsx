import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as Updates from "expo-updates";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { AppProvider, useApp } from "@/contexts/AppContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { FeedbackProvider, useFeedback } from "@/contexts/FeedbackContext";
import { SyncProvider } from "@/contexts/SyncContext";
import { VaultProvider } from "@/contexts/VaultContext";
import { AppErrorBoundary } from "@/components/fintrack/AppErrorBoundary";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { session, loading } = useAuth();
  const { palette, isDark, language } = useApp();
  const { confirm } = useFeedback();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let active = true;
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!active || !check.isAvailable) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (!active || !fetched.isNew) return;
        const isEn = language === "en";
        confirm({
          title: isEn ? "New version ready" : "Nueva versión lista",
          message: isEn
            ? "FinTrack updated in the background. Restart now to see the latest improvements."
            : "FinTrack se actualizó en segundo plano. Reinicia ahora para ver las mejoras.",
          confirmLabel: isEn ? "Update now" : "Actualizar ahora",
          cancelLabel: isEn ? "Later" : "Más tarde",
          onConfirm: () => {
            Updates.reloadAsync().catch(() => {});
          },
        });
      } catch {
        // Ignore network errors during background update check
      }
    })();
    return () => {
      active = false;
    };
  }, [confirm, language]);

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [session, loading, segments, router]);

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.background,
        }}
      >
        <StatusBar style={isDark ? "light" : "dark"} />
        <ActivityIndicator size="large" color={palette.text} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="payment-methods" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="vault" />
        <Stack.Screen name="api-keys" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <AppProvider>
          <FeedbackProvider>
            <AuthProvider>
              <SyncProvider>
                <VaultProvider>
                  <RootNavigator />
                </VaultProvider>
              </SyncProvider>
            </AuthProvider>
          </FeedbackProvider>
        </AppProvider>
      </AppErrorBoundary>
    </SafeAreaProvider>
  );
}
