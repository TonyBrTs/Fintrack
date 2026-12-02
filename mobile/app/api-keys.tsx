import React, { useCallback, useEffect, useState } from "react";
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
import * as Clipboard from "expo-clipboard";
import { usePreventScreenCapture } from "expo-screen-capture";
import { ArrowLeft, Copy, Key, Plus, Trash2 } from "lucide-react-native";
import { useApp } from "@/contexts/AppContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedback } from "@/contexts/FeedbackContext";
import { apiKeyService } from "@/services";
import { formatDateDDMMYYYY } from "@/lib/format";
import type { APIKey } from "@/types";

export default function ApiKeysScreen() {
  usePreventScreenCapture();
  const { palette, language, t } = useApp();
  const isEn = language === "en";
  const { permissions } = useAuth();
  const { confirm, toast } = useFeedback();
  const router = useRouter();

  const [keys, setKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const loadKeys = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await apiKeyService.getKeys();
      setKeys(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (permissions.canAccessApiKeys) {
      loadKeys(false);
    } else {
      setLoading(false);
    }
  }, [loadKeys, permissions.canAccessApiKeys]);

  const handleCreate = async () => {
    if (!newName.trim()) {
      toast(
        isEn ? "Enter a name to identify this key." : "Escribe un nombre para identificar esta clave.",
        "error"
      );
      return;
    }
    setCreating(true);
    try {
      const res = await apiKeyService.createKey(newName.trim());
      if (!res.ok || !res.data) {
        toast(
          res.error || (isEn ? "Could not generate key." : "No se pudo generar la clave."),
          "error"
        );
        return;
      }
      setCreatedKey(res.data.plain_key);
      setNewName("");
      toast(isEn ? "Key generated" : "Clave generada", "success");
      loadKeys(true);
    } finally {
      setCreating(false);
    }
  };

  const handleCopyCreated = async () => {
    if (!createdKey) return;
    const secret = createdKey;
    await Clipboard.setStringAsync(secret);
    toast(
      isEn ? "Key copied (clears in 30s)" : "Clave copiada (se limpiará en 30s)",
      "success"
    );
    setTimeout(async () => {
      try {
        const current = await Clipboard.getStringAsync();
        if (current === secret) {
          await Clipboard.setStringAsync("");
        }
      } catch {}
    }, 30000);
  };

  const handleDelete = (item: APIKey) => {
    confirm({
      title: isEn ? "Revoke key" : "Revocar clave",
      message: isEn
        ? `Permanently delete "${item.name}"?`
        : `¿Eliminar permanentemente "${item.name}"?`,
      confirmLabel: isEn ? "Revoke" : "Revocar",
      destructive: true,
      onConfirm: async () => {
        const res = await apiKeyService.deleteKey(item.id);
        if (!res.ok) {
          toast(
            res.error || (isEn ? "Could not revoke key." : "No se pudo revocar la clave."),
            "error"
          );
          return;
        }
        toast(isEn ? "Key revoked" : "Clave revocada", "success");
        loadKeys(true);
      },
    });
  };

  return (
    <LinearGradient colors={palette.backgroundGradient} style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: palette.card, borderColor: palette.border }]}
          >
            <ArrowLeft size={20} color={palette.text} />
          </Pressable>
          <Text style={[styles.title, { color: palette.text }]}>{t("apikeys.title")}</Text>
        </View>

        {!permissions.canAccessApiKeys ? (
          <View style={styles.loader}>
            <Key size={36} color={palette.textMuted} />
            <Text style={[styles.empty, { color: palette.textMuted, marginTop: 12 }]}>
              {t("apikeys.restricted")}
            </Text>
          </View>
        ) : (
        <>
        <View style={styles.controls}>
          <View
            style={[
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.label, { color: palette.textMuted }]}>
              {t("apikeys.newLabel")}
            </Text>
            <View style={styles.inputRow}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                placeholder={
                  isEn
                    ? "e.g. Personal integration, Backup..."
                    : "Ej. Integración personal, Respaldo..."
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
          </View>

          {createdKey ? (
            <View
              style={[
                styles.card,
                { backgroundColor: palette.incomeSoft, borderColor: palette.income },
              ]}
            >
              <Text style={[styles.label, { color: palette.income }]}>
                {isEn
                  ? "KEY GENERATED (SAVE IT NOW, IT WON'T BE SHOWN AGAIN)"
                  : "CLAVE GENERADA (GUÁRDALA AHORA, NO SE VOLVERÁ A MOSTRAR)"}
              </Text>
              <Pressable onPress={handleCopyCreated} style={styles.secretRow}>
                <Text style={[styles.secretVal, { color: palette.text }]} selectable>
                  {createdKey}
                </Text>
                <Copy size={16} color={palette.income} />
              </Pressable>
            </View>
          ) : null}
        </View>

        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={palette.text} />
          </View>
        ) : (
          <FlatList
            data={keys}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadKeys(true)}
                tintColor={palette.text}
              />
            }
            ListEmptyComponent={
              <Text style={[styles.empty, { color: palette.textMuted }]}>
                {isEn ? "You have no active API keys." : "No tienes API Keys activas."}
              </Text>
            }
            renderItem={({ item }) => (
              <View
                style={[
                  styles.row,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={[styles.keyIcon, { backgroundColor: palette.primarySoft }]}>
                  <Key size={16} color={palette.text} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.keyName, { color: palette.text }]}>{item.name}</Text>
                  <Text style={[styles.keyMeta, { color: palette.textMuted }]}>
                    {item.key_prefix}••••{item.key_last4} · {formatDateDDMMYYYY(item.created_at)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleDelete(item)}
                  style={[styles.delBtn, { backgroundColor: palette.expenseSoft }]}
                >
                  <Trash2 size={16} color={palette.expense} />
                </Pressable>
              </View>
            )}
          />
        )}
        </>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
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
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  label: { fontSize: 11, fontFamily: "Manrope_700Bold", letterSpacing: 0.6 },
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
  secretRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  secretVal: { flex: 1, fontSize: 12, fontFamily: "Manrope_700Bold"},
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
  keyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  keyName: { fontSize: 14, fontFamily: "Manrope_700Bold"},
  keyMeta: { fontSize: 12, marginTop: 2 },
  delBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
