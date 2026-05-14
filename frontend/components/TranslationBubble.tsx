import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ConversationTurn } from "../types";

interface TranslationBubbleProps {
  turn: ConversationTurn;
  isOwnSpeaker: boolean;   // true = right-aligned (self), false = left (other)
  accentColor?: string;
  onPlayAudio?: (turn: ConversationTurn) => void;
  processingMs?: number;
}

export function TranslationBubble({
  turn,
  isOwnSpeaker,
  accentColor = "#6366F1",
  onPlayAudio,
  processingMs,
}: TranslationBubbleProps) {
  const time = new Date(turn.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View style={[styles.wrapper, isOwnSpeaker ? styles.wrapperRight : styles.wrapperLeft]}>
      {/* Speaker label */}
      <Text style={[styles.speakerLabel, isOwnSpeaker ? styles.labelRight : styles.labelLeft]}>
        {isOwnSpeaker ? "You" : "Other"} · {turn.sourceLanguage.toUpperCase()} → {turn.targetLanguage.toUpperCase()}
        {processingMs ? `  ·  ${(processingMs / 1000).toFixed(1)}s` : ""}
      </Text>

      {/* Bubble */}
      <View
        style={[
          styles.bubble,
          isOwnSpeaker
            ? [styles.bubbleRight, { backgroundColor: accentColor }]
            : styles.bubbleLeft,
        ]}
      >
        {/* Original text */}
        <Text style={[styles.originalText, isOwnSpeaker && styles.textLight]}>
          {turn.originalText}
        </Text>

        {/* Divider */}
        <View style={[styles.divider, isOwnSpeaker ? styles.dividerLight : styles.dividerDark]} />

        {/* Translation */}
        <Text style={[styles.translatedText, isOwnSpeaker && styles.textLight]}>
          {turn.translatedText}
        </Text>

        {/* Footer: timestamp + replay button */}
        <View style={styles.footer}>
          <Text style={[styles.timestamp, isOwnSpeaker ? styles.timestampLight : styles.timestampDark]}>
            {time}
          </Text>
          {onPlayAudio && (
            <Pressable
              onPress={() => onPlayAudio(turn)}
              style={styles.replayBtn}
              accessibilityLabel="Replay translation audio"
            >
              <Ionicons
                name="volume-medium"
                size={16}
                color={isOwnSpeaker ? "rgba(255,255,255,0.7)" : "#9CA3AF"}
              />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { maxWidth: "82%", marginBottom: 16 },
  wrapperRight: { alignSelf: "flex-end", alignItems: "flex-end" },
  wrapperLeft: { alignSelf: "flex-start", alignItems: "flex-start" },

  speakerLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 4,
    fontWeight: "500",
    letterSpacing: 0.3,
  },
  labelRight: { textAlign: "right" },
  labelLeft: { textAlign: "left" },

  bubble: {
    borderRadius: 16,
    padding: 14,
    minWidth: 120,
  },
  bubbleRight: {
    borderBottomRightRadius: 4,
  },
  bubbleLeft: {
    backgroundColor: "#1F2937",
    borderBottomLeftRadius: 4,
  },

  originalText: {
    fontSize: 15,
    color: "#9CA3AF",
    fontStyle: "italic",
    lineHeight: 22,
  },
  translatedText: {
    fontSize: 16,
    color: "#F9FAFB",
    fontWeight: "500",
    lineHeight: 24,
  },
  textLight: { color: "rgba(255,255,255,0.9)" },

  divider: { height: 1, marginVertical: 8, borderRadius: 1 },
  dividerLight: { backgroundColor: "rgba(255,255,255,0.2)" },
  dividerDark: { backgroundColor: "#374151" },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  timestamp: { fontSize: 11 },
  timestampLight: { color: "rgba(255,255,255,0.5)" },
  timestampDark: { color: "#4B5563" },

  replayBtn: { padding: 4 },
});
