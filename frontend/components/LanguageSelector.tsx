import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  FlatList,
  Pressable,
  TextInput,
  StyleSheet,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { LanguageOption } from "../types";

interface LanguageSelectorProps {
  selected: LanguageOption | null;
  languages: LanguageOption[];
  onSelect: (lang: LanguageOption) => void;
  placeholder?: string;
  accentColor?: string;
}

export function LanguageSelector({
  selected,
  languages,
  onSelect,
  placeholder = "Select language",
  accentColor = "#6366F1",
}: LanguageSelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = languages.filter(
    (l) =>
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(search.toLowerCase()) ||
      l.code.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (lang: LanguageOption) => {
    onSelect(lang);
    setModalVisible(false);
    setSearch("");
  };

  return (
    <>
      <Pressable
        style={[styles.trigger, { borderColor: selected ? accentColor : "#374151" }]}
        onPress={() => setModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`Language: ${selected?.name ?? placeholder}`}
      >
        <View style={styles.triggerContent}>
          <Text style={styles.langCode}>{selected?.code.toUpperCase() ?? "—"}</Text>
          <View style={styles.triggerText}>
            <Text style={styles.langName} numberOfLines={1}>
              {selected?.name ?? placeholder}
            </Text>
            {selected && (
              <Text style={styles.nativeName} numberOfLines={1}>
                {selected.nativeName}
              </Text>
            )}
          </View>
        </View>
        <Ionicons name="chevron-down" size={18} color="#9CA3AF" />
      </Pressable>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Choose Language</Text>
            <Pressable onPress={() => { setModalVisible(false); setSearch(""); }}>
              <Ionicons name="close" size={24} color="#9CA3AF" />
            </Pressable>
          </View>

          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search languages..."
              placeholderTextColor="#6B7280"
              value={search}
              onChangeText={setSearch}
              autoFocus
              returnKeyType="search"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={18} color="#6B7280" />
              </Pressable>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={[
                  styles.langItem,
                  selected?.code === item.code && { backgroundColor: accentColor + "20" },
                ]}
                onPress={() => handleSelect(item)}
              >
                <Text style={[styles.itemCode, selected?.code === item.code && { color: accentColor }]}>
                  {item.code.toUpperCase()}
                </Text>
                <View style={styles.itemText}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemNative}>{item.nativeName}</Text>
                </View>
                {selected?.code === item.code && (
                  <Ionicons name="checkmark" size={20} color={accentColor} />
                )}
              </Pressable>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No languages match "{search}"</Text>
            }
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1F2937",
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 140,
  },
  triggerContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 10,
  },
  langCode: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    minWidth: 28,
  },
  triggerText: { flex: 1 },
  langName: { color: "#F9FAFB", fontSize: 15, fontWeight: "600" },
  nativeName: { color: "#6B7280", fontSize: 12, marginTop: 1 },

  // Modal
  modal: { flex: 1, backgroundColor: "#111827" },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1F2937",
  },
  modalTitle: { color: "#F9FAFB", fontSize: 18, fontWeight: "700" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1F2937",
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: { flex: 1, color: "#F9FAFB", fontSize: 16 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  langItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 2,
    gap: 12,
  },
  itemCode: { color: "#6B7280", fontSize: 11, fontWeight: "700", minWidth: 32 },
  itemText: { flex: 1 },
  itemName: { color: "#F9FAFB", fontSize: 15, fontWeight: "500" },
  itemNative: { color: "#6B7280", fontSize: 13, marginTop: 1 },
  emptyText: {
    color: "#6B7280",
    textAlign: "center",
    marginTop: 32,
    fontSize: 15,
  },
});
