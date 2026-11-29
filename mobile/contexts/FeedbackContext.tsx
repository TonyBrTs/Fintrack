import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

type ToastTone = "success" | "error" | "info";

interface ToastState {
  message: string;
  tone: ToastTone;
}

interface FeedbackContextValue {
  confirm: (options: ConfirmOptions) => void;
  toast: (message: string, tone?: ToastTone) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | undefined>(undefined);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const { palette } = useApp();
  const insets = useSafeAreaInsets();

  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [toastState, setToastState] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    setDialog(options);
  }, []);

  const toast = useCallback((message: string, tone: ToastTone = "info") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastState({ message, tone });
    if (tone === "success") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else if (tone === "error") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
    }, 2800);
  }, []);

  const handleCloseDialog = () => {
    if (confirming) return;
    setDialog(null);
  };

  const handleConfirmPress = async () => {
    if (!dialog) return;
    setConfirming(true);
    try {
      await dialog.onConfirm();
      setDialog(null);
    } finally {
      setConfirming(false);
    }
  };

  const toastColors =
    toastState?.tone === "success"
      ? { bg: palette.card, border: palette.income, icon: palette.income }
      : toastState?.tone === "error"
        ? { bg: palette.card, border: palette.expense, icon: palette.expense }
        : { bg: palette.card, border: palette.border, icon: palette.accentBar };

  return (
    <FeedbackContext.Provider value={{ confirm, toast }}>
      {children}

      {toastState ? (
        <View
          pointerEvents="box-none"
          style={[styles.toastWrap, { top: Math.max(insets.top + 10, 20) }]}
        >
          <Pressable
            onPress={() => setToastState(null)}
            style={[
              styles.toastPill,
              {
                backgroundColor: toastColors.bg,
                borderColor: toastColors.border,
              },
            ]}
          >
            {toastState.tone === "success" ? (
              <CheckCircle2 size={16} color={toastColors.icon} />
            ) : toastState.tone === "error" ? (
              <XCircle size={16} color={toastColors.icon} />
            ) : (
              <Info size={16} color={toastColors.icon} />
            )}
            <Text style={[styles.toastText, { color: palette.text }]} numberOfLines={2}>
              {toastState.message}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <Modal
        visible={Boolean(dialog)}
        transparent
        animationType="fade"
        onRequestClose={handleCloseDialog}
      >
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          onPress={handleCloseDialog}
        >
          <Pressable
            style={[
              styles.dialogCard,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: dialog?.destructive
                    ? palette.expenseSoft
                    : palette.primarySoft,
                },
              ]}
            >
              <AlertTriangle
                size={22}
                color={dialog?.destructive ? palette.expense : palette.text}
              />
            </View>

            <Text style={[styles.dialogTitle, { color: palette.text }]}>
              {dialog?.title}
            </Text>
            <Text style={[styles.dialogMsg, { color: palette.textMuted }]}>
              {dialog?.message}
            </Text>

            <View style={styles.dialogActions}>
              <Pressable
                onPress={handleCloseDialog}
                disabled={confirming}
                style={[
                  styles.cancelBtn,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.cancelText, { color: palette.text }]}>
                  {dialog?.cancelLabel || "Cancelar"}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmPress}
                disabled={confirming}
                style={[
                  styles.confirmBtn,
                  {
                    backgroundColor: dialog?.destructive
                      ? palette.expense
                      : palette.primary,
                  },
                ]}
              >
                {confirming ? (
                  <ActivityIndicator
                    size="small"
                    color={dialog?.destructive ? "#FFFFFF" : palette.primaryText}
                  />
                ) : (
                  <Text
                    style={[
                      styles.confirmText,
                      {
                        color: dialog?.destructive ? "#FFFFFF" : palette.primaryText,
                      },
                    ]}
                  >
                    {dialog?.confirmLabel || "Confirmar"}
                  </Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used within FeedbackProvider");
  return ctx;
}

const styles = StyleSheet.create({
  toastWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    alignItems: "center",
    zIndex: 999,
  },
  toastPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: "100%",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  toastText: {
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
  },
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  dialogMsg: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  dialogActions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
  confirmBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
