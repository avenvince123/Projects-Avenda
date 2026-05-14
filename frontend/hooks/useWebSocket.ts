import { useEffect, useRef, useCallback, useState } from "react";
import { io, Socket } from "socket.io-client";
import type { TranslationResult } from "../types";
import { SOCKET_EVENTS } from "../types";

// Change this to your deployed backend URL in production
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL ?? "http://localhost:3001";

interface UseWebSocketOptions {
  sessionId: string;
  onResult: (result: TranslationResult) => void;
  onError: (message: string) => void;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  sendAudioChunk: (payload: object) => void;
  saveConversation: (conversation: object) => void;
  reconnect: () => void;
}

export function useWebSocket({
  sessionId,
  onResult,
  onError,
}: UseWebSocketOptions): UseWebSocketReturn {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    // Cleanup existing connection before creating a new one
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const socket = io(BACKEND_URL, {
      transports: ["websocket"],          // Skip long-polling for lower latency
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    socket.on("connect", () => {
      setIsConnected(true);
      socket.emit(SOCKET_EVENTS.START_SESSION, sessionId);
      console.log("[ws] connected, joined session:", sessionId);
    });

    socket.on("disconnect", (reason) => {
      setIsConnected(false);
      console.log("[ws] disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
      setIsConnected(false);
      console.error("[ws] connection error:", err.message);
      onError(`Connection failed: ${err.message}. Is the backend running?`);
    });

    socket.on(SOCKET_EVENTS.TRANSLATION_RESULT, (result: TranslationResult) => {
      onResult(result);
    });

    socket.on(SOCKET_EVENTS.SESSION_ERROR, (payload: { message: string }) => {
      onError(payload.message);
    });

    socket.on(SOCKET_EVENTS.SAVE_SUCCESS, ({ id }: { id: string }) => {
      console.log("[ws] conversation saved:", id);
    });

    socketRef.current = socket;
  }, [sessionId, onResult, onError]);

  // Connect on mount, reconnect if sessionId changes
  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.emit(SOCKET_EVENTS.END_SESSION, sessionId);
      socketRef.current?.disconnect();
    };
  }, [connect, sessionId]);

  const sendAudioChunk = useCallback(
    (payload: object) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit(SOCKET_EVENTS.AUDIO_CHUNK, payload);
      } else {
        onError("Not connected to server. Please check your connection.");
      }
    },
    [onError]
  );

  const saveConversation = useCallback((conversation: object) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(SOCKET_EVENTS.SAVE_CONVERSATION, conversation);
    }
  }, []);

  return {
    isConnected,
    sendAudioChunk,
    saveConversation,
    reconnect: connect,
  };
}
