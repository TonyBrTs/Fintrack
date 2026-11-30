import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertTriangle, RotateCcw } from "lucide-react-native";

interface State {
  hasError: boolean;
}

/**
 * Top-level error boundary so unexpected UI exceptions show a clean recovery screen
 * instead of crashing the app outright.
 */
export class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: React.ErrorInfo) {
    // Intentionally silent in production to avoid leaking sensitive user financial state to logs
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.card}>
          <View style={styles.iconBox}>
            <AlertTriangle size={28} color="#F43F5E" />
          </View>
          <Text style={styles.title}>Ocurrió un error inesperado</Text>
          <Text style={styles.sub}>
            Tus datos siguen seguros. Toca reintentar para volver a cargar la vista.
          </Text>
          <Pressable
            onPress={this.handleRetry}
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.85 : 1 }]}
          >
            <RotateCcw size={16} color="#FFFFFF" />
            <Text style={styles.btnText}>Reintentar</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#090D16",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#0F172A",
    borderColor: "rgba(148, 163, 184, 0.18)",
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "rgba(244, 63, 94, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontFamily: "Manrope_800ExtraBold",
    textAlign: "center",
  },
  sub: {
    color: "#94A3B8",
    fontSize: 13,
    fontFamily: "Manrope_500Medium",
    textAlign: "center",
    lineHeight: 20,
  },
  btn: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#2563EB",
    paddingHorizontal: 20,
    minHeight: 46,
    borderRadius: 14,
  },
  btnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Manrope_700Bold",
  },
});
