import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { v4 as uuidv4 } from "uuid";
import type { ConversationTurn, LanguageOption, SavedConversation } from "../types";

// Simple uuid-like ID that works without the uuid library if needed
const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

interface ConversationStore {
  // Current live session
  sessionId: string;
  turns: ConversationTurn[];
  speakerALang: LanguageOption | null;
  speakerBLang: LanguageOption | null;
  availableLanguages: LanguageOption[];

  // Saved history
  savedConversations: SavedConversation[];

  // Actions
  setSessionId: (id: string) => void;
  setSpeakerALang: (lang: LanguageOption) => void;
  setSpeakerBLang: (lang: LanguageOption) => void;
  setAvailableLanguages: (langs: LanguageOption[]) => void;
  addTurn: (turn: Omit<ConversationTurn, "id">) => ConversationTurn;
  clearSession: () => void;
  newSession: () => string;

  // History
  loadHistory: () => Promise<void>;
  saveCurrentConversation: (title?: string) => SavedConversation | null;
  deleteHistoryItem: (id: string) => void;
}

export const useConversationStore = create<ConversationStore>((set, get) => ({
  sessionId: genId(),
  turns: [],
  speakerALang: null,
  speakerBLang: null,
  availableLanguages: [],
  savedConversations: [],

  setSessionId: (id) => set({ sessionId: id }),
  setSpeakerALang: (lang) => set({ speakerALang: lang }),
  setSpeakerBLang: (lang) => set({ speakerBLang: lang }),
  setAvailableLanguages: (langs) => set({ availableLanguages: langs }),

  addTurn: (turnData) => {
    const turn: ConversationTurn = { id: genId(), ...turnData };
    set((state) => ({ turns: [...state.turns, turn] }));
    return turn;
  },

  clearSession: () => set({ turns: [] }),

  newSession: () => {
    const id = genId();
    set({ sessionId: id, turns: [] });
    return id;
  },

  loadHistory: async () => {
    try {
      const raw = await AsyncStorage.getItem("@conversations");
      if (raw) {
        const parsed = JSON.parse(raw) as SavedConversation[];
        set({ savedConversations: parsed });
      }
    } catch (err) {
      console.warn("Failed to load conversation history:", err);
    }
  },

  saveCurrentConversation: (title) => {
    const { turns, sessionId, speakerALang, speakerBLang } = get();
    if (turns.length === 0) return null;

    const autoTitle =
      title ??
      `Conversation ${new Date().toLocaleDateString()} – ${
        speakerALang?.name ?? "?"
      } ↔ ${speakerBLang?.name ?? "?"}`;

    const conversation: SavedConversation = {
      id: sessionId,
      title: autoTitle,
      createdAt: turns[0]?.timestamp ?? Date.now(),
      updatedAt: Date.now(),
      turns,
    };

    set((state) => {
      const updated = [
        conversation,
        ...state.savedConversations.filter((c) => c.id !== conversation.id),
      ].slice(0, 100); // keep last 100 conversations

      // Persist to AsyncStorage
      AsyncStorage.setItem("@conversations", JSON.stringify(updated)).catch(
        (err) => console.warn("AsyncStorage save failed:", err)
      );

      return { savedConversations: updated };
    });

    return conversation;
  },

  deleteHistoryItem: (id) => {
    set((state) => {
      const updated = state.savedConversations.filter((c) => c.id !== id);
      AsyncStorage.setItem("@conversations", JSON.stringify(updated)).catch(console.warn);
      return { savedConversations: updated };
    });
  },
}));
