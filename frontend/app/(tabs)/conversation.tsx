/**
 * Conversation Mode — two people face each other across the screen.
 * Person A's mic is at the bottom, Person B's mic is at the top (rotated 180°).
 * Each person speaks in their own language; the app translates both directions.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useConversationStore } from "../../store/conversationStore";
import { useWebSocket } from "../../hooks/useWebSocket";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { useAudioPlayer } from "../../hooks/useAudioPlayer";
import { MicButton } from "../../components/MicButton";
import { LanguageSelector } from "../../components/LanguageSelector";
import { ConnectionBadge } from "../../components/ConnectionBadge";
import { TranslationBubble } from "../../components/TranslationBubble";
import type { TranslationResult, ConversationTurn } from "../../types";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL ?? "http://localhost:3001";

type ActiveSpeaker = "A" | "B" | null;

export default function ConversationScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [activeSpeaker, setActiveSpeaker] = useState<ActiveSpeaker>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const activeSpeakerRef = useRef<ActiveSpeaker>(null);

  const {
    sessionId, turns, speakerALang, speakerBLang,
    setAvailableLanguages, availableLanguages, addTurn,
    clearSession, saveCurrentConversation,
    setSpeakerALang, setSpeakerBLang,
  } = useConversationStore();

  const { playAudio } = useAudioPlayer();

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/languages`)
      .then((r) => r.json())
      .then((d) => {
        setAvailableLanguages(d.languages);
        if (!speakerALang) setSpeakerALang(d.languages.find((l: { code: string }) => l.code === "en") ?? d.languages[0]);
        if (!speakerBLang) setSpeakerBLang(d.languages.find((l: { code: string }) => l.code === "es") ?? d.languages[1]);
      })
      .catch(() => setErrorMsg("Backend unreachable. Check your connection."));
  }, []);

  const handleResult = useCallback(
    (result: TranslationResult) => {
      if (!result.originalText) return;

      addTurn({
        sessionId: result.sessionId,
        speakerId: result.speakerId,
        originalText: result.originalText,
        translatedText: result.translatedText,
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
        timestamp: result.timestamp,
      });

      if (result.audioBase64) playAudio(result.audioBase64);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    },
    [addTurn, playAudio]
  );

  const handleError = useCallback((msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(""), 5000);
  }, []);

  const { isConnected, sendAudioChunk } = useWebSocket({
    sessionId,
    onResult: handleResult,
    onError: handleError,
  });

  // ── Shared chunk handler — knows which speaker is active ────────────────
  const sendChunk = useCallback(
    (base64: string, mimeType: string) => {
      const speaker = activeSpeakerRef.current;
      if (!speaker || !speakerALang || !speakerBLang) return;

      const [sourceLang, targetLang] =
        speaker === "A"
          ? [speakerALang.code, speakerBLang.code]
          : [speakerBLang.code, speakerALang.code];

      sendAudioChunk({
        audioBase64: base64,
        audioMimeType: mimeType,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        sessionId,
        speakerId: speaker,
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
    },
    [speakerALang, speakerBLang, sessionId, sendAudioChunk]
  );

  const { recordingState, startRecording, stopRecording } = useAudioRecorder({
    onChunk: sendChunk,
    onError: handleError,
  });

  const handleStartSpeaking = (speaker: "A" | "B") => async () => {
    if (activeSpeaker !== null) return; // Prevent concurrent recording
    activeSpeakerRef.current = speaker;
    setActiveSpeaker(speaker);
    await startRecording();
  };

  const handleStopSpeaking = async () => {
    await stopRecording();
    setActiveSpeaker(null);
    activeSpeakerRef.current = null;
  };

  const stateForSpeaker = (speaker: "A" | "B") => {
    if (activeSpeaker === speaker) return recordingState;
    if (activeSpeaker !== null) return "idle";  // Other speaker is locked out
    return "idle";
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* ── Speaker B (top, rotated 180°) ───────────────────────────────── */}
      <View style={[styles.speakerSection, styles.speakerB]}>
        <View style={styles.speakerContent}>
          <Text style={styles.speakerLabel}>SPEAKER B</Text>
          <LanguageSelector
            selected={speakerBLang}
            languages={availableLanguages}
            onSelect={setSpeakerBLang}
            placeholder="Language B"
            accentColor="#8B5CF6"
          />
          <MicButton
            state={stateForSpeaker("B")}
            onPressIn={handleStartSpeaking("B")}
            onPressOut={handleStopSpeaking}
            disabled={!isConnected || activeSpeaker === "A"}
            size={68}
            color="#8B5CF6"
          />
          <Text style={styles.speakerHint}>
            {activeSpeaker === "B" ? "Release to translate" : "Hold to speak"}
          </Text>
        </View>
      </View>

      {/* ── Center divider with connection status ───────────────────────── */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <View style={styles.dividerBadge}>
          <ConnectionBadge connected={isConnected} />
          {turns.length > 0 && (
            <>
              <Pressable
                onPress={() => {
                  const saved = saveCurrentConversation();
                  if (saved) Alert.alert("Saved", `"${saved.title}"`);
                }}
                style={styles.dividerAction}
              >
                <Ionicons name="save-outline" size={18} color="#9CA3AF" />
              </Pressable>
              <Pressable
                onPress={() =>
                  Alert.alert("Clear?", "Erase this conversation?", [
                    { text: "Cancel", style: "cancel" },
                    { text: "Clear", style: "destructive", onPress: clearSession },
                  ])
                }
                style={styles.dividerAction}
              >
                <Ionicons name="trash-outline" size={18} color="#9CA3AF" />
              </Pressable>
            </>
          )}
        </View>
        <View style={styles.dividerLine} />
      </View>

      {/* ── Transcript (shared, scrollable) ─────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={styles.transcript}
        contentContainerStyle={styles.transcriptContent}
      >
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}

        {turns.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={48} color="#374151" />
            <Text style={styles.emptyText}>Face each other and hold your mic button to speak</Text>
          </View>
        ) : (
          turns.map((turn) => (
            <TranslationBubble
              key={turn.id}
              turn={turn}
              isOwnSpeaker={turn.speakerId === "A"}
              accentColor={turn.speakerId === "A" ? "#6366F1" : "#8B5CF6"}
            />
          ))
        )}
      </ScrollView>

      {/* ── Speaker A (bottom, normal orientation) ──────────────────────── */}
      <View style={[styles.speakerSection, styles.speakerA]}>
        <View style={styles.speakerContent}>
          <Text style={styles.speakerHint}>
            {activeSpeaker === "A" ? "Release to translate" : "Hold to speak"}
          </Text>
          <MicButton
            state={stateForSpeaker("A")}
            onPressIn={handleStartSpeaking("A")}
            onPressOut={handleStopSpeaking}
            disabled={!isConnected || activeSpeaker === "B"}
            size={68}
            color="#6366F1"
          />
          <LanguageSelector
            selected={speakerALang}
            languages={availableLanguages}
            onSelect={setSpeakerALang}
            placeholder="Language A"
            accentColor="#6366F1"
          />
          <Text style={styles.speakerLabel}>SPEAKER A</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },

  speakerSection: {
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  speakerB: {
    // Rotate so Person B reads their side right-side up
    transform: [{ rotate: "180deg" }],
  },
  speakerA: {},
  speakerContent: { alignItems: "center", gap: 12, width: "100%" },
  speakerLabel: {
    color: "#4B5563",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  speakerHint: { color: "#6B7280", fontSize: 13 },

  divider: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#1F2937" },
  dividerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  dividerAction: { padding: 4 },

  transcript: { flex: 1, maxHeight: 220 },
  transcriptContent: { paddingHorizontal: 16, paddingVertical: 8 },
  empty: { alignItems: "center", paddingTop: 20, gap: 10 },
  emptyText: { color: "#4B5563", textAlign: "center", fontSize: 13, paddingHorizontal: 32 },

  errorBanner: {
    backgroundColor: "#450A0A",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  errorText: { color: "#FCA5A5", fontSize: 13 },
});
