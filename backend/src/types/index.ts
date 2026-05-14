// Shared types for the backend

export interface TranslationRequest {
  audioBase64: string;       // base64-encoded audio chunk (webm/mp4/wav)
  audioMimeType: string;     // e.g. "audio/webm"
  sourceLanguage: string;    // BCP-47 code, e.g. "en", "es", "zh"
  targetLanguage: string;
  sessionId: string;
  speakerId: "A" | "B";      // for conversation mode
  requestId: string;         // client-generated ID for deduplication
}

export interface TranslationResult {
  requestId: string;
  sessionId: string;
  speakerId: "A" | "B";
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;       // Whisper transcript
  translatedText: string;     // GPT-4o-mini translation
  audioBase64?: string;       // TTS output, optional (base64 mp3)
  durationMs: number;         // total processing time
  timestamp: number;
  error?: string;
}

export interface ConversationTurn {
  id: string;
  sessionId: string;
  speakerId: "A" | "B";
  originalText: string;
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  timestamp: number;
}

export interface SavedConversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  turns: ConversationTurn[];
}

export interface LanguageOption {
  code: string;       // BCP-47
  name: string;       // English display name
  nativeName: string; // Native display name
  ttsVoice: string;   // OpenAI TTS voice best suited for this language
}

// Socket.io event names (shared between client and server)
export const SOCKET_EVENTS = {
  // Client → Server
  START_SESSION: "start_session",
  AUDIO_CHUNK: "audio_chunk",
  END_SESSION: "end_session",
  SAVE_CONVERSATION: "save_conversation",

  // Server → Client
  TRANSCRIPT_PARTIAL: "transcript_partial",   // Whisper in-progress
  TRANSLATION_RESULT: "translation_result",   // Full result ready
  SESSION_ERROR: "session_error",
  SAVE_SUCCESS: "save_success",
} as const;
