import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { ArrowLeft, ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { categoryService } from "@/services";
import { CATEGORY_HEX } from "@/constants/theme";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_ICON_OPTIONS,
  CategoryAvatar,
} from "@/components/fintrack/CategoryAvatar";
import { translateCategoryLabel } from "@/lib/i18n";
import type { Category } from "@/types";

const COLOR_KEYS = Object.keys(CATEGORY_HEX);

export default function CategoriesScreen() {
  const { palette, notifyDataChanged, language, t } = useApp();
  const isEn = language === "en";
  const { confirm, toast } = useFeedback();
  const router = useRouter();

  const [typeFilter, setTypeFilter] = useState<"expense" | "income">("expense");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [newName, setNewName] = useState("");
  const [selectedColor, setSelectedColor] = useState("blue");
  const [selectedIcon, setSelectedIcon] = useState("tag");
  const [iconMenuOpen, setIconMenuOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const selectedIconLabel = useMemo(
    () => CATEGORY_ICON_OPTIONS.find((opt) => opt.key === selectedIcon)?.label ?? "Etiqueta",
    [selectedIcon]
  );

  const loadCategories = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await categoryService.getCategories();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);

  const filtered = useMemo(
    () =>
      categories
        .filter((c) => c.type === typeFilter)
        .sort((a, b) => Number(Boolean(a.is_default)) - Number(Boolean(b.is_default))),
    [categories, typeFilter]
  );

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast(isEn ? "Enter a category name." : "Escribe un nombre para la categoría.", "error");
      return;
    }

    setCreating(true);
    try {
      const res = await categoryService.createCategory({
        name: trimmed,
        type: typeFilter,
        color: selectedColor,
        icon: selectedIcon,
      });
      if (!res.ok) {
        toast(
          res.error || (isEn ? "Could not create category." : "No se pudo crear la categoría."),
          "error"
        );
        return;
      }
      setNewName("");
      setIconMenuOpen(false);
      toast(isEn ? "Category created" : "Categoría creada", "success");
      notifyDataChanged();
      loadCategories(true);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (cat: Category) => {
    if (cat.is_default) return;
    confirm({
      title: isEn ? "Delete category" : "Eliminar categoría",
      message: isEn
        ? `Delete "${cat.name}"? Linked transactions will be moved to "Other".`
        : `¿Eliminar "${cat.name}"? Si tiene movimientos asociados se reasignarán a "Otros".`,
      confirmLabel: t("common.delete"),
      destructive: true,
      onConfirm: async () => {
        const res = await categoryService.deleteCategory(cat.id, "Otros");
        if (!res.ok) {
          toast(
            res.error || (isEn ? "Could not delete category." : "No se pudo eliminar la categoría."),
            "error"
          );
          return;
        }
        toast(isEn ? "Category deleted" : "Categoría eliminada", "success");
        notifyDataChanged();
        loadCategories(true);
      },
    });
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.safe}>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <ArrowLeft size={20} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>{t("categories.title")}</Text>
      </View>

      <View style={styles.controls}>
        <View style={[styles.segmented, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Pressable
            onPress={() => setTypeFilter("expense")}
            style={[styles.segBtn, typeFilter === "expense" && { backgroundColor: palette.primary }]}
          >
            <Text
              style={[
                styles.segText,
                { color: typeFilter === "expense" ? palette.primaryText : palette.textMuted },
              ]}
            >
              {t("summary.expenses")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTypeFilter("income")}
            style={[styles.segBtn, typeFilter === "income" && { backgroundColor: palette.primary }]}
          >
            <Text
              style={[
                styles.segText,
                { color: typeFilter === "income" ? palette.primaryText : palette.textMuted },
              ]}
            >
              {t("summary.incomes")}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.creatorCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.label, { color: palette.textMuted }]}>{t("categories.new")}</Text>
          <View style={styles.inputRow}>
            <Pressable
              onPress={() => setIconMenuOpen((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={isEn ? "Choose category icon" : "Elegir icono de categoría"}
            >
              <CategoryAvatar
                category={newName || (isEn ? "New" : "Nueva")}
                colorOverride={selectedColor}
                explicitIcon={selectedIcon}
                size="md"
              />
            </Pressable>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={
                typeFilter === "expense"
                  ? isEn
                    ? "e.g. Pets, Gym..."
                    : "Ej. Mascotas, Gimnasio..."
                  : isEn
                    ? "e.g. Dividends..."
                    : "Ej. Dividendos..."
              }
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text },
              ]}
            />
            <Pressable
              onPress={handleCreate}
              disabled={creating}
              style={[styles.createBtn, { backgroundColor: palette.primary }]}
            >
              {creating ? (
                <ActivityIndicator color={palette.primaryText} size="small" />
              ) : (
                <Plus size={20} color={palette.primaryText} />
              )}
            </Pressable>
          </View>

          <View style={styles.colorRow}>
            {COLOR_KEYS.map((key) => {
              const hex = CATEGORY_HEX[key];
              const active = selectedColor === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelectedColor(key)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: hex,
                      borderColor: active ? palette.text : "transparent",
                      borderWidth: active ? 2.5 : 0,
                    },
                  ]}
                />
              );
            })}
          </View>

          <Pressable
            onPress={() => setIconMenuOpen((prev) => !prev)}
            style={[
              styles.iconDropdownTrigger,
              {
                backgroundColor: palette.inputBg,
                borderColor: iconMenuOpen
                  ? CATEGORY_HEX[selectedColor] || palette.accentBar
                  : palette.border,
              },
            ]}
          >
            <View style={styles.iconDropdownLeft}>
              <Text style={[styles.iconDropdownLabel, { color: palette.textMuted }]}>
                {t("categories.icon")}
              </Text>
              <Text style={[styles.iconDropdownValue, { color: palette.text }]}>
                {selectedIconLabel}
              </Text>
            </View>
            {iconMenuOpen ? (
              <ChevronUp size={18} color={palette.textMuted} />
            ) : (
              <ChevronDown size={18} color={palette.textMuted} />
            )}
          </Pressable>

          {iconMenuOpen ? (
            <View
              style={[
                styles.iconGrid,
                { backgroundColor: palette.inputBg, borderColor: palette.border },
              ]}
            >
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const Icon = CATEGORY_ICON_MAP[opt.key];
                const active = selectedIcon === opt.key;
                const activeHex = CATEGORY_HEX[selectedColor] || palette.accentBar;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      setSelectedIcon(opt.key);
                      setIconMenuOpen(false);
                    }}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor: active ? `${activeHex}24` : palette.card,
                        borderColor: active ? activeHex : palette.border,
                      },
                    ]}
                  >
                    <Icon
                      size={16}
                      color={active ? activeHex : palette.textMuted}
                      strokeWidth={2.2}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.iconOptionLabel,
                        { color: active ? activeHex : palette.textMuted },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={palette.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadCategories(true)}
              tintColor={palette.primary}
            />
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: palette.textMuted }]}>
              {t("categories.empty")}
            </Text>
          }
          renderItem={({ item }) => (
              <View
                style={[styles.row, { backgroundColor: palette.card, borderColor: palette.border }]}
              >
                <CategoryAvatar
                  category={item.name}
                  colorOverride={item.color}
                  explicitIcon={item.icon}
                  size="md"
                />
                <View style={styles.flex}>
                  <Text style={[styles.catName, { color: palette.text }]}>
                    {translateCategoryLabel(item.name, language)}
                  </Text>
                  <Text style={[styles.catMeta, { color: palette.textMuted }]}>
                    {item.is_default ? t("categories.system") : t("categories.custom")}
                  </Text>
                </View>
                {!item.is_default ? (
                  <Pressable
                    onPress={() => handleDelete(item)}
                    style={[styles.delBtn, { backgroundColor: palette.expenseSoft }]}
                  >
                    <Trash2 size={16} color={palette.expense} />
                  </Pressable>
                ) : null}
              </View>
          )}
        />
      )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 22, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.3 },
  controls: { paddingHorizontal: 16, gap: 12, marginBottom: 12 },
  segmented: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  segText: { fontSize: 13, fontFamily: "Manrope_700Bold"},
  creatorCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.7 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 14,
    fontFamily: "Manrope_400Regular",
  },
  createBtn: {
    width: 48,
    minHeight: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 2 },
  swatch: { width: 26, height: 26, borderRadius: 13 },
  iconDropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 42,
    marginTop: 2,
  },
  iconDropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconDropdownLabel: {
    fontSize: 12,
    fontFamily: "Manrope_600SemiBold",
  },
  iconDropdownValue: {
    fontSize: 13,
    fontFamily: "Manrope_700Bold",
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
  },
  iconOption: {
    flexBasis: "22.5%",
    flexGrow: 1,
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 3,
  },
  iconOptionLabel: {
    fontSize: 10,
    fontFamily: "Manrope_600SemiBold",
  },
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 8 },
  empty: { textAlign: "center", marginTop: 32, fontSize: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  catName: { fontSize: 14, fontFamily: "Manrope_700Bold"},
  catMeta: { fontSize: 12, marginTop: 1 },
  delBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
