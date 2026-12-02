import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { BottomSheetModal } from "@/components/fintrack/BottomSheetModal";

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
}

interface SelectFieldProps {
  label?: string;
  sheetTitle?: string;
  value: string;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  onChange: (value: string) => void;
}

export function SelectField({
  label,
  sheetTitle,
  value,
  options,
  placeholder,
  searchable = false,
  searchPlaceholder,
  onChange,
}: SelectFieldProps) {
  const { palette, language, t } = useApp();
  const resolvedPlaceholder = placeholder ?? (language === "en" ? "Select..." : "Seleccionar...");
  const resolvedSearchPlaceholder = searchPlaceholder ?? t("common.search");
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = options.find((o) => o.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchable || !q) return options;
    return options.filter(
      (o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
    );
  }, [options, query, searchable]);

  const handleClose = () => {
    setOpen(false);
    setQuery("");
  };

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
            {selected?.label ?? resolvedPlaceholder}
          </Text>
        </View>
        <ChevronDown size={18} color={palette.textMuted} />
      </Pressable>

      <BottomSheetModal visible={open} onClose={handleClose} avoidKeyboard={searchable}>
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
                {sheetTitle ||
                  (label
                    ? label.charAt(0) + label.slice(1).toLowerCase()
                    : language === "en"
                      ? "Select"
                      : "Seleccionar")}
              </Text>
              <Pressable onPress={handleClose} style={styles.closeBtn}>
                <X size={18} color={palette.textMuted} />
              </Pressable>
            </View>

            {searchable ? (
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: palette.inputBg, borderColor: palette.border },
                ]}
              >
                <Search size={16} color={palette.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={resolvedSearchPlaceholder}
                  placeholderTextColor={palette.textMuted}
                  style={[styles.searchInput, { color: palette.text }]}
                  autoCorrect={false}
                />
                {query.length > 0 ? (
                  <Pressable onPress={() => setQuery("")} hitSlop={8}>
                    <X size={15} color={palette.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <FlatList
              data={filteredOptions}
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                  {t("common.noResults")}
                </Text>
              }
              renderItem={({ item, index }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      handleClose();
                    }}
                    style={({ pressed }) => [
                      styles.optionRow,
                      index < filteredOptions.length - 1 && {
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
        </BottomSheetModal>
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
    maxHeight: "100%",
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
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Manrope_500Medium",
    paddingVertical: 6,
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: 20,
    fontSize: 13,
    fontFamily: "Manrope_500Medium",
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
