import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { darkPalette, FinTrackPalette, lightPalette } from "@/constants/theme";
import { translate, type AppLanguage } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

export type ThemePreference = "system" | "light" | "dark";

interface AppContextValue {
  currency: string;
  setCurrency: (code: string) => void;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  isDark: boolean;
  palette: FinTrackPalette;
  dataVersion: number;
  notifyDataChanged: () => void;
  tutorialVisible: boolean;
  openTutorial: () => void;
  closeTutorial: () => void;
}

const STORAGE_CURRENCY_KEY = "fintrack_currency";
const STORAGE_THEME_KEY = "fintrack_theme";
const STORAGE_LANGUAGE_KEY = "fintrack_language";

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [currency, setCurrencyState] = useState("CRC");
  const [themePreference, setThemePrefState] = useState<ThemePreference>("dark");
  const [language, setLanguageState] = useState<AppLanguage>("es");
  const [dataVersion, setDataVersion] = useState(0);
  const [tutorialVisible, setTutorialVisible] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(STORAGE_CURRENCY_KEY),
      AsyncStorage.getItem(STORAGE_THEME_KEY),
      AsyncStorage.getItem(STORAGE_LANGUAGE_KEY),
    ]).then(([savedCurrency, savedTheme, savedLang]) => {
      if (savedCurrency) setCurrencyState(savedCurrency);
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
        setThemePrefState(savedTheme);
      }
      if (savedLang === "es" || savedLang === "en") {
        setLanguageState(savedLang);
      }
    });

    const applyCloudPrefs = (meta?: Record<string, unknown>) => {
      if (!meta) return;
      const cloudCurrency = meta.preferred_currency;
      const cloudTheme = meta.preferred_theme;
      const cloudLang = meta.preferred_language;
      if (typeof cloudCurrency === "string" && cloudCurrency.length === 3) {
        setCurrencyState(cloudCurrency.toUpperCase());
        AsyncStorage.setItem(STORAGE_CURRENCY_KEY, cloudCurrency.toUpperCase()).catch(() => {});
      }
      if (cloudTheme === "light" || cloudTheme === "dark" || cloudTheme === "system") {
        setThemePrefState(cloudTheme);
        AsyncStorage.setItem(STORAGE_THEME_KEY, cloudTheme).catch(() => {});
      }
      if (cloudLang === "es" || cloudLang === "en") {
        setLanguageState(cloudLang);
        AsyncStorage.setItem(STORAGE_LANGUAGE_KEY, cloudLang).catch(() => {});
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      applyCloudPrefs(data.session?.user?.user_metadata);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        applyCloudPrefs(session?.user?.user_metadata);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const setCurrency = (code: string) => {
    const normalized = code.toUpperCase();
    setCurrencyState(normalized);
    AsyncStorage.setItem(STORAGE_CURRENCY_KEY, normalized).catch(() => {});
    supabase.auth.updateUser({ data: { preferred_currency: normalized } }).catch(() => {});
  };

  const setThemePreference = (pref: ThemePreference) => {
    setThemePrefState(pref);
    AsyncStorage.setItem(STORAGE_THEME_KEY, pref).catch(() => {});
    supabase.auth.updateUser({ data: { preferred_theme: pref } }).catch(() => {});
  };

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    AsyncStorage.setItem(STORAGE_LANGUAGE_KEY, lang).catch(() => {});
    supabase.auth.updateUser({ data: { preferred_language: lang } }).catch(() => {});
  };

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(language, key, params),
    [language]
  );

  const notifyDataChanged = () => setDataVersion((v) => v + 1);
  const openTutorial = () => setTutorialVisible(true);
  const closeTutorial = () => setTutorialVisible(false);

  const isDark =
    themePreference === "dark" || (themePreference === "system" && systemScheme === "dark");

  const palette = useMemo(() => (isDark ? darkPalette : lightPalette), [isDark]);

  return (
    <AppContext.Provider
      value={{
        currency,
        setCurrency,
        themePreference,
        setThemePreference,
        language,
        setLanguage,
        t,
        isDark,
        palette,
        dataVersion,
        notifyDataChanged,
        tutorialVisible,
        openTutorial,
        closeTutorial,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
