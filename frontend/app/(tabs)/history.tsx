import React, { useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Alert,
  Share,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useConversationStore } from "../../store/conversationStore";
import type { SavedConversation } from "../../types";

export default function HistoryScreen() {
  const { savedConversations, deleteHistoryItem } = useConversationStore();

  const handleDelete = useCallback(
    (id: string, title: string) => {
      Alert.alert("Delete conversation?", `"${title}" will be permanently removed.`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteHistoryItem(id),
        },
      ]);
    },
    [deleteHistoryItem]
  );

  // Export conversation as plain text for sharing
  const handleShare = useCallback(async (conversation: SavedConversation) => {
    const lines = conversation.turns.map((t) => {
      const time = new Date(t.timestamp).toLocaleTimeString();
      return `[${time}] Speaker ${t.speakerId} (${t.sourceLanguage}→${t.targetLanguage}):\n  ${t.originalText}\n  → ${t.translatedText}`;
    });
    const text = `${conversation.title}\n${"─".repeat(40)}\n${lines.join("\n\n")}`;

    await Share.share({ message: text, title: conversation.title });
  }, []);

  const renderItem = ({ item }: { item: SavedConversation }) => {
    const turnCount = item.turns.length;
    const date = new Date(item.updatedAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const time = new Date(item.updatedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Collect unique languages
    const langs = [
      ...new Set(item.turns.flatMap((t) => [t.sourceLanguage, t.targetLanguage])),
    ]
      .slice(0, 4)
      .join(", ")
      .toUpperCase();

    const preview = item.turns[0]?.originalText?.slice(0, 60) ?? "";

    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/conversation/${item.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Open conversation: ${item.title}`}
      >
        <View style={styles.cardMain}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
          {preview ? (
            <Text style={styles.cardPreview} numberOfLines={1}>
              "{preview}…"
            </Text>
          ) : null}
          <View style={styles.cardMeta}>
            <Text style={styles.cardMetaText}>
              {date} · {time}
            </Text>
            <Text style={styles.cardMetaSep}>·</Text>
            <Text style={styles.cardMetaText}>{turnCount} turn{turnCount !== 1 ? "s" : ""}</Text>
            {langs && (
              <>
                <Text style={styles.cardMetaSep}>·</Text>
                <Text style={styles.cardLangs}>{langs}</Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.cardActions}>
          <Pressable
            onPress={() => handleShare(item)}
            style={styles.actionBtn}
            hitSlop={8}
            accessibilityLabel="Share conversation"
          >
            <Ionicons name="share-outline" size={20} color="#6B7280" />
          </Pressable>
          <Pressable
            onPress={() => handleDelete(item.id, item.title)}
            style={styles.actionBtn}
            hitSlop={8}
            accessibilityLabel="Delete conversation"
          >
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <FlatList
        data={savedConversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={64} color="#374151" />
            <Text style={styles.emptyTitle}>No saved conversations</Text>
            <Text style={styles.emptySubtitle}>
              Tap the save button after a conversation to preserve it here.
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  list: { padding: 16, flexGrow: 1 },

  card: {
    backgroundColor: "#1F2937",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardMain: { flex: 1 },
  cardTitle: { color: "#F9FAFB", fontSize: 15, fontWeight: "600", marginBottom: 4 },
  cardPreview: { color: "#6B7280", fontSize: 13, fontStyle: "italic", marginBottom: 6 },
  cardMeta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 },
  cardMetaText: { color: "#4B5563", fontSize: 12 },
  cardMetaSep: { color: "#374151", fontSize: 12 },
  cardLangs: {
    color: "#6366F1",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  cardActions: { flexDirection: "row", gap: 4 },
  actionBtn: { padding: 8 },

  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
  emptyTitle: { color: "#9CA3AF", fontSize: 20, fontWeight: "700", marginTop: 16 },
  emptySubtitle: {
    color: "#4B5563",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    paddingHorizontal: 32,
  },
});
