import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useConversationStore } from "../../store/conversationStore";
import { useWebSocket } from "../../hooks/useWebSocket";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { useAudioPlayer } from "../../hooks/useAudioPlayer";
import { MicButton } from "../../components/MicButton";
import { LanguageSelector } from "../../components/LanguageSelector";
import { TranslationBubble } from "../../components/TranslationBubble";
import { ConnectionBadge } from "../../components/ConnectionBadge";
import type { TranslationResult, ConversationTurn } from "../../types";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL ?? "http://localhost:3001";

export default function TranslateScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const [liveText, setLiveText] = useState("");  // Real-time display while recording
  const [errorMsg, setErrorMsg] = useState("");

  const {
    sessionId, turns, speakerALang, speakerBLang,
    setAvailableLanguages, availableLanguages, addTurn,
    clearSession, newSession, saveCurrentConversation,
    setSpeakerALang, setSpeakerBLang,
  } = useConversationStore();

  const { playAudio } = useAudioPlayer();

  // ── Fetch supported languages on mount ──────────────────────────────────
  useEffect(() => {
    fetch(`${BACKEND_URL}/api/languages`)
      .then((r) => r.json())
      .then((d) => {
        setAvailableLanguages(d.languages);
        // Default to English ↔ Spanish if not already set
        if (!speakerALang) setSpeakerALang(d.languages.find((l: { code: string }) => l.code === "en") ?? d.languages[0]);
        if (!speakerBLang) setSpeakerBLang(d.languages.find((l: { code: string }) => l.code === "es") ?? d.languages[1]);
      })
      .catch(() => setErrorMsg("Failed to load languages. Is the backend running?"));
  }, []);

  // ── WebSocket result handler ─────────────────────────────────────────────
  const handleResult = useCallback(
    (result: TranslationResult) => {
      setLiveText("");
      if (!result.originalText) return; // silence / empty chunk

      const turn: Omit<ConversationTurn, "id"> = {
        sessionId: result.sessionId,
        speakerId: result.speakerId,
        originalText: result.originalText,
        translatedText: result.translatedText,
        sourceLanguage: result.sourceLanguage,
        targetLanguage: result.targetLanguage,
        timestamp: result.timestamp,
      };
      addTurn(turn);

      if (result.audioBase64) {
        playAudio(result.audioBase64);
      }

      // Auto-scroll to latest message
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

  // ── Audio chunking → WebSocket ───────────────────────────────────────────
  const handleChunk = useCallback(
    (base64: string, mimeType: string) => {
      if (!speakerALang || !speakerBLang) return;

      setLiveText("Listening…");
      sendAudioChunk({
        audioBase64: base64,
        audioMimeType: mimeType,
        sourceLanguage: speakerALang.code,
        targetLanguage: speakerBLang.code,
        sessionId,
        speakerId: "A",
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
    },
    [speakerALang, speakerBLang, sessionId, sendAudioChunk]
  );

  const { recordingState, startRecording, stopRecording } = useAudioRecorder({
    onChunk: handleChunk,
    onError: handleError,
  });

  // ── Swap languages ───────────────────────────────────────────────────────
  const swapLanguages = () => {
    const tmp = speakerALang;
    setSpeakerALang(speakerBLang!);
    setSpeakerBLang(tmp!);
  };

  // ── Save conversation ────────────────────────────────────────────────────
  const handleSave = () => {
    const saved = saveCurrentConversation();
    if (saved) {
      Alert.alert("Saved", `Conversation saved as "${saved.title}"`);
    } else {
      Alert.alert("Nothing to save", "Start a conversation first.");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* ── Header bar ───────────────────────────────────────────────── */}
        <View style={styles.header}>
          <ConnectionBadge connected={isConnected} />
          <View style={styles.headerActions}>
            {turns.length > 0 && (
              <Pressable onPress={handleSave} style={styles.iconBtn}>
                <Ionicons name="save-outline" size={22} color="#9CA3AF" />
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                Alert.alert("Clear session?", "This will erase the current conversation.", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Clear", style: "destructive", onPress: clearSession },
                ]);
              }}
              style={styles.iconBtn}
            >
              <Ionicons name="trash-outline" size={22} color="#9CA3AF" />
            </Pressable>
          </View>
        </View>

        {/* ── Language selector row ─────────────────────────────────────── */}
        <View style={styles.langRow}>
          <View style={styles.langPickerWrap}>
            <LanguageSelector
              selected={speakerALang}
              languages={availableLanguages}
              onSelect={setSpeakerALang}
              placeholder="Your language"
              accentColor="#6366F1"
            />
          </View>

          <Pressable onPress={swapLanguages} style={styles.swapBtn} accessibilityLabel="Swap languages">
            <Ionicons name="swap-horizontal" size={22} color="#6366F1" />
          </Pressable>

          <View style={styles.langPickerWrap}>
            <LanguageSelector
              selected={speakerBLang}
              languages={availableLanguages}
              onSelect={setSpeakerBLang}
              placeholder="Target language"
              accentColor="#8B5CF6"
            />
          </View>
        </View>

        {/* ── Error banner ─────────────────────────────────────────────── */}
        {errorMsg ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning" size={16} color="#FCA5A5" />
            <Text style={styles.errorText} numberOfLines={2}>{errorMsg}</Text>
          </View>
        ) : null}

        {/* ── Conversation transcript ───────────────────────────────────── */}
        <ScrollView
          ref={scrollRef}
          style={styles.transcript}
          contentContainerStyle={styles.transcriptContent}
          showsVerticalScrollIndicator={false}
        >
          {turns.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="mic-outline" size={64} color="#374151" />
              <Text style={styles.emptyTitle}>Ready to translate</Text>
              <Text style={styles.emptySubtitle}>
                Select your languages, then hold the mic button and speak.
              </Text>
            </View>
          ) : (
            turns.map((turn) => (
              <TranslationBubble
                key={turn.id}
                turn={turn}
                isOwnSpeaker={turn.speakerId === "A"}
                accentColor="#6366F1"
              />
            ))
          )}

          {/* Live listening indicator */}
          {liveText ? (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>{liveText}</Text>
            </View>
          ) : null}
        </ScrollView>

        {/* ── Mic button ───────────────────────────────────────────────── */}
        <View style={styles.micArea}>
          <Text style={styles.micHint}>
            {recordingState === "recording"
              ? "Release to translate"
              : recordingState === "processing"
              ? "Processing…"
              : "Hold to speak"}
          </Text>
          <MicButton
            state={recordingState}
            onPressIn={startRecording}
            onPressOut={stopRecording}
            disabled={!isConnected || !speakerALang || !speakerBLang}
            size={80}
            color="#6366F1"
          />
          <Text style={styles.micHintSub}>
            {speakerALang && speakerBLang
              ? `${speakerALang.nativeName} → ${speakerBLang.nativeName}`
              : "Select languages above"}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerActions: { flexDirection: "row", gap: 4 },
  iconBtn: { padding: 8 },

  langRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  langPickerWrap: { flex: 1 },
  swapBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#1F2937",
    alignItems: "center",
    justifyContent: "center",
  },

  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#450A0A",
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  errorText: { color: "#FCA5A5", fontSize: 13, flex: 1 },

  transcript: { flex: 1 },
  transcriptContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, flexGrow: 1 },

  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
  emptyTitle: { color: "#9CA3AF", fontSize: 20, fontWeight: "700", marginTop: 16 },
  emptySubtitle: { color: "#4B5563", fontSize: 14, textAlign: "center", marginTop: 8, paddingHorizontal: 32 },

  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#EF4444" },
  liveText: { color: "#9CA3AF", fontSize: 14, fontStyle: "italic" },

  micArea: { alignItems: "center", paddingBottom: 32, paddingTop: 16, gap: 12 },
  micHint: { color: "#9CA3AF", fontSize: 14, fontWeight: "500" },
  micHintSub: { color: "#4B5563", fontSize: 12 },
});
