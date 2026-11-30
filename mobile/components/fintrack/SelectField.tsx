import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
}

interface SelectFieldProps {
  label?: string;
  value: string;
  options: SelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
}

export function SelectField({
  label,
  value,
  options,
  placeholder = "Seleccionar...",
  onChange,
}: SelectFieldProps) {
  const { palette } = useApp();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text> : null}

      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: palette.inputBg,
            borderColor: palette.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={styles.triggerLeft}>
          {selected?.color ? (
            <View style={[styles.dot, { backgroundColor: selected.color }]} />
          ) : null}
          <Text
            style={[
              styles.triggerText,
              { color: selected ? palette.text : palette.textMuted },
            ]}
            numberOfLines={1}
          >
            {selected?.label ?? placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={palette.textMuted} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: palette.overlay }]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: palette.card, borderColor: palette.border , paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: palette.border }]} />
            </View>

            <View style={styles.header}>
              <Text style={[styles.sheetTitle, { color: palette.text }]}>
                {label ? label.charAt(0) + label.slice(1).toLowerCase() : "Seleccionar"}
              </Text>
              <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                <X size={18} color={palette.textMuted} />
              </Pressable>
            </View>

            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              contentContainerStyle={styles.list}
              renderItem={({ item, index }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      index < options.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: palette.hairline,
                      },
                      active && { backgroundColor: palette.inputBg },
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      {item.color ? (
                        <View style={[styles.dot, { backgroundColor: item.color }]} />
                      ) : null}
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: palette.text,
                            fontFamily: active ? "Manrope_700Bold" : "Manrope_500Medium",
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                    {active ? <Check size={18} color={palette.income} /> : null}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  triggerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  triggerText: {
    fontSize: 15,
    fontFamily: "Manrope_600SemiBold",
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "65%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 24,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 999,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: "Manrope_700Bold",
  },
  closeBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 12,
  },
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  optionText: {
    fontSize: 15,
    fontFamily: "Manrope_400Regular",
  },
});
