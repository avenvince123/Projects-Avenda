/**
 * Full-screen read-only view of a saved conversation.
 */
import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useConversationStore } from "../../store/conversationStore";
import { TranslationBubble } from "../../components/TranslationBubble";

export default function ConversationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { savedConversations, deleteHistoryItem } = useConversationStore();

  const conversation = savedConversations.find((c) => c.id === id);

  if (!conversation) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Conversation not found</Text>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleShare = async () => {
    const lines = conversation.turns.map((t) => {
      const time = new Date(t.timestamp).toLocaleTimeString();
      return `[${time}] Speaker ${t.speakerId} (${t.sourceLanguage}→${t.targetLanguage}):\n  ${t.originalText}\n  → ${t.translatedText}`;
    });
    await Share.share({
      message: `${conversation.title}\n${"─".repeat(40)}\n${lines.join("\n\n")}`,
      title: conversation.title,
    });
  };

  const handleDelete = () => {
    Alert.alert("Delete?", `Remove "${conversation.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteHistoryItem(conversation.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backIcon}>
          <Ionicons name="arrow-back" size={22} color="#9CA3AF" />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>{conversation.title}</Text>
        <View style={styles.actions}>
          <Pressable onPress={handleShare} style={styles.actionBtn}>
            <Ionicons name="share-outline" size={22} color="#9CA3AF" />
          </Pressable>
          <Pressable onPress={handleDelete} style={styles.actionBtn}>
            <Ionicons name="trash-outline" size={22} color="#EF4444" />
          </Pressable>
        </View>
      </View>

      {/* Meta */}
      <Text style={styles.meta}>
        {new Date(conversation.createdAt).toLocaleString()} · {conversation.turns.length} turns
      </Text>

      {/* Turns */}
      <ScrollView contentContainerStyle={styles.content}>
        {conversation.turns.map((turn) => (
          <TranslationBubble
            key={turn.id}
            turn={turn}
            isOwnSpeaker={turn.speakerId === "A"}
            accentColor={turn.speakerId === "A" ? "#6366F1" : "#8B5CF6"}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1F2937",
    gap: 8,
  },
  backIcon: { padding: 6 },
  title: { flex: 1, color: "#F9FAFB", fontSize: 16, fontWeight: "700" },
  actions: { flexDirection: "row" },
  actionBtn: { padding: 8 },
  meta: { color: "#4B5563", fontSize: 12, paddingHorizontal: 20, paddingVertical: 8 },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  notFoundText: { color: "#9CA3AF", fontSize: 18 },
  backBtn: { backgroundColor: "#6366F1", paddingHorizontal: 24, paddingVertical: 10, borderRadius: 8 },
  backBtnText: { color: "#fff", fontWeight: "600" },
});
