import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { darkPalette, FinTrackPalette, lightPalette } from "@/constants/theme";

export type ThemePreference = "system" | "light" | "dark";

interface AppContextValue {
  currency: string;
  setCurrency: (code: string) => void;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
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

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [currency, setCurrencyState] = useState("CRC");
  const [themePreference, setThemePrefState] = useState<ThemePreference>("dark");
  const [dataVersion, setDataVersion] = useState(0);
  const [tutorialVisible, setTutorialVisible] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(STORAGE_CURRENCY_KEY),
      AsyncStorage.getItem(STORAGE_THEME_KEY),
    ]).then(([savedCurrency, savedTheme]) => {
      if (savedCurrency) setCurrencyState(savedCurrency);
      if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
        setThemePrefState(savedTheme);
      }
    });
  }, []);

  const setCurrency = (code: string) => {
    setCurrencyState(code);
    AsyncStorage.setItem(STORAGE_CURRENCY_KEY, code).catch(() => {});
  };

  const setThemePreference = (pref: ThemePreference) => {
    setThemePrefState(pref);
    AsyncStorage.setItem(STORAGE_THEME_KEY, pref).catch(() => {});
  };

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
