import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, Stack } from "expo-router";
import { useApp } from "@/contexts/AppContext";

export default function NotFoundScreen() {
  const { palette } = useApp();

  return (
    <>
      <Stack.Screen options={{ title: "No encontrado" }} />
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <Text style={[styles.title, { color: palette.text }]}>Pantalla no encontrada</Text>
        <Link href="/(tabs)" style={[styles.link, { color: palette.primary }]}>
          Volver al inicio
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontFamily: "Manrope_700Bold",
  },
  link: {
    fontSize: 15,
    fontFamily: "Manrope_600SemiBold",
  },
});
