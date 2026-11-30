import React from "react";
import { Stack } from "expo-router";
import { useApp } from "@/contexts/AppContext";

export default function AuthLayout() {
  const { palette } = useApp();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.background },
      }}
    />
  );
}
