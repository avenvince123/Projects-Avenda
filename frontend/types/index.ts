// Shared types for the frontend — mirrors backend types

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  ttsVoice: string;
}

export interface TranslationResult {
  requestId: string;
  sessionId: string;
  speakerId: "A" | "B";
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText: string;
  audioBase64?: string;
  durationMs: number;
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

// Socket events (must match backend)
export const SOCKET_EVENTS = {
  START_SESSION: "start_session",
  AUDIO_CHUNK: "audio_chunk",
  END_SESSION: "end_session",
  SAVE_CONVERSATION: "save_conversation",
  TRANSCRIPT_PARTIAL: "transcript_partial",
  TRANSLATION_RESULT: "translation_result",
  SESSION_ERROR: "session_error",
  SAVE_SUCCESS: "save_success",
} as const;

export type RecordingState = "idle" | "recording" | "processing";
export type AppMode = "single" | "conversation";
