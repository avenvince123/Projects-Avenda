import { Server, Socket } from "socket.io";
import { transcribeAudio } from "../services/sttService";
import { translateText } from "../services/translationService";
import { synthesiseSpeech } from "../services/ttsService";
import { saveConversation } from "../services/dbService";
import type {
  TranslationRequest,
  TranslationResult,
  SavedConversation,
} from "../types";
import { SOCKET_EVENTS } from "../types";

// Active sessions: sessionId → set of connected socket IDs
const activeSessions = new Map<string, Set<string>>();

export function registerTranslationHandlers(io: Server, socket: Socket): void {
  const clientIp = socket.handshake.address;

  // ── start_session ──────────────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.START_SESSION, (sessionId: string) => {
    if (!sessionId || typeof sessionId !== "string") {
      socket.emit(SOCKET_EVENTS.SESSION_ERROR, { message: "Invalid session ID" });
      return;
    }

    // Join a Socket.io room so both sides of a conversation share updates
    socket.join(sessionId);

    if (!activeSessions.has(sessionId)) {
      activeSessions.set(sessionId, new Set());
    }
    activeSessions.get(sessionId)!.add(socket.id);

    console.log(`[session] ${socket.id} joined session ${sessionId} (${clientIp})`);
  });

  // ── audio_chunk ────────────────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.AUDIO_CHUNK, async (req: TranslationRequest) => {
    const start = Date.now();

    if (!req.audioBase64 || !req.sourceLanguage || !req.targetLanguage) {
      socket.emit(SOCKET_EVENTS.SESSION_ERROR, {
        requestId: req.requestId,
        message: "Missing required fields: audioBase64, sourceLanguage, targetLanguage",
      });
      return;
    }

    try {
      // Pipeline: STT → Translation → TTS (translation and TTS overlap where possible)
      const originalText = await transcribeAudio(
        req.audioBase64,
        req.audioMimeType ?? "audio/webm",
        req.sourceLanguage
      );

      if (!originalText) {
        // No speech detected — emit empty result so the client can reset its UI
        socket.emit(SOCKET_EVENTS.TRANSLATION_RESULT, {
          requestId: req.requestId,
          sessionId: req.sessionId,
          speakerId: req.speakerId,
          sourceLanguage: req.sourceLanguage,
          targetLanguage: req.targetLanguage,
          originalText: "",
          translatedText: "",
          durationMs: Date.now() - start,
          timestamp: Date.now(),
        } satisfies TranslationResult);
        return;
      }

      // Run translation and TTS in parallel after we have the transcript
      const [translatedText, audioBase64] = await Promise.all([
        translateText(originalText, req.sourceLanguage, req.targetLanguage),
        // Only synthesise TTS for non-empty text
        Promise.resolve(""), // placeholder — TTS kicks off after translation
      ]);

      // TTS uses the translated text, so it must come after translation
      const ttsAudio = translatedText
        ? await synthesiseSpeech(translatedText, req.targetLanguage)
        : "";

      const result: TranslationResult = {
        requestId: req.requestId,
        sessionId: req.sessionId,
        speakerId: req.speakerId,
        sourceLanguage: req.sourceLanguage,
        targetLanguage: req.targetLanguage,
        originalText,
        translatedText,
        audioBase64: ttsAudio || undefined,
        durationMs: Date.now() - start,
        timestamp: Date.now(),
      };

      // Broadcast to everyone in the session room (both speakers see the result)
      io.to(req.sessionId).emit(SOCKET_EVENTS.TRANSLATION_RESULT, result);

      console.log(
        `[translate] "${originalText.slice(0, 40)}…" → "${translatedText.slice(0, 40)}…" (${result.durationMs}ms)`
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error(`[translate] error for ${socket.id}:`, message);

      socket.emit(SOCKET_EVENTS.SESSION_ERROR, {
        requestId: req.requestId,
        message: `Translation failed: ${message}`,
      });
    }
  });

  // ── save_conversation ──────────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.SAVE_CONVERSATION, (conversation: SavedConversation) => {
    try {
      if (!conversation.id || !Array.isArray(conversation.turns)) {
        socket.emit(SOCKET_EVENTS.SESSION_ERROR, { message: "Invalid conversation payload" });
        return;
      }
      saveConversation(conversation);
      socket.emit(SOCKET_EVENTS.SAVE_SUCCESS, { id: conversation.id });
      console.log(`[save] conversation ${conversation.id} (${conversation.turns.length} turns)`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      socket.emit(SOCKET_EVENTS.SESSION_ERROR, { message: `Save failed: ${message}` });
    }
  });

  // ── end_session ────────────────────────────────────────────────────────────
  socket.on(SOCKET_EVENTS.END_SESSION, (sessionId: string) => {
    socket.leave(sessionId);
    const members = activeSessions.get(sessionId);
    if (members) {
      members.delete(socket.id);
      if (members.size === 0) activeSessions.delete(sessionId);
    }
    console.log(`[session] ${socket.id} left session ${sessionId}`);
  });

  // ── disconnect ─────────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    activeSessions.forEach((members, sessionId) => {
      if (members.has(socket.id)) {
        members.delete(socket.id);
        if (members.size === 0) activeSessions.delete(sessionId);
      }
    });
    console.log(`[socket] disconnected: ${socket.id}`);
  });
}
