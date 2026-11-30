import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { useApp } from "@/contexts/AppContext";

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  sheetStyle?: StyleProp<ViewStyle>;
  avoidKeyboard?: boolean;
}

const SCREEN_HEIGHT = Dimensions.get("window").height;

/**
 * Native-feeling bottom sheet modal:
 * - Dimmed backdrop fades in/out smoothly in place (never slides).
 * - Card slides up/down cleanly from the bottom.
 * - Includes KeyboardAvoidingView with padding behavior for Android & iOS.
 */
export function BottomSheetModal({
  visible,
  onClose,
  children,
  sheetStyle,
  avoidKeyboard = true,
}: BottomSheetModalProps) {
  const { palette } = useApp();
  const [rendered, setRendered] = useState(visible);
  const backdropOpacity = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(visible ? 0 : SCREEN_HEIGHT)).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      backdropOpacity.setValue(0);
      translateY.setValue(Math.min(SCREEN_HEIGHT * 0.65, 520));

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 26,
          stiffness: 290,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: Math.min(SCREEN_HEIGHT * 0.65, 520),
          duration: 190,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, backdropOpacity, translateY]);

  if (!rendered) return null;

  const content = (
    <Animated.View
      style={[
        styles.sheetWrap,
        sheetStyle,
        { transform: [{ translateY }] },
      ]}
    >
      {children}
    </Animated.View>
  );

  return (
    <Modal
      visible={rendered}
      animationType="none"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: palette.overlay, opacity: backdropOpacity },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {avoidKeyboard ? (
        <KeyboardAvoidingView
          style={styles.container}
          behavior="padding"
          pointerEvents="box-none"
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        <Animated.View style={styles.container} pointerEvents="box-none">
          {content}
        </Animated.View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  container: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetWrap: {
    width: "100%",
    maxHeight: "92%",
  },
});
