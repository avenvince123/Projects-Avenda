import { useState, useRef, useCallback, useEffect } from "react";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";
import type { RecordingState } from "../types";

// Chunk duration in milliseconds — shorter = lower latency but more API calls
const CHUNK_DURATION_MS = 2500;

interface UseAudioRecorderOptions {
  onChunk: (base64: string, mimeType: string) => void;
  onError: (message: string) => void;
}

interface UseAudioRecorderReturn {
  recordingState: RecordingState;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  isRecording: boolean;
}

export function useAudioRecorder({
  onChunk,
  onError,
}: UseAudioRecorderOptions): UseAudioRecorderReturn {
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const recordingRef = useRef<Audio.Recording | null>(null);
  const chunkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isActiveRef = useRef(false); // prevents stale-closure issues

  // Request microphone permission on first use
  const requestPermission = async (): Promise<boolean> => {
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== "granted") {
      onError("Microphone permission is required for translation.");
      return false;
    }
    return true;
  };

  // Capture the current recording, send as a chunk, then start a fresh recording
  const captureAndContinue = useCallback(async () => {
    if (!isActiveRef.current || !recordingRef.current) return;

    const currentRecording = recordingRef.current;
    recordingRef.current = null;

    try {
      await currentRecording.stopAndUnloadAsync();
      const uri = currentRecording.getURI();

      if (uri) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (base64 && base64.length > 100) {
          // Only send if there's meaningful audio data
          onChunk(base64, getMimeType());
        }

        // Clean up temp file
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch (err) {
      // Don't stop the session for a single chunk failure
      console.warn("[audio] chunk capture error:", err);
    }

    // Start the next recording chunk if still active
    if (isActiveRef.current) {
      await startNewRecording();
    }
  }, [onChunk]);

  const startNewRecording = useCallback(async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        // Prevent audio from being ducked during TTS playback
        interruptionModeIOS: 2,
        interruptionModeAndroid: 1,
        shouldDuckAndroid: false,
      });

      const { recording } = await Audio.Recording.createAsync(
        getRecordingOptions(),
        undefined,
        // Status update every 500ms (for visual feedback)
        500
      );

      recordingRef.current = recording;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start recording";
      onError(`Recording error: ${message}`);
      isActiveRef.current = false;
      setRecordingState("idle");
    }
  }, [onError]);

  const startRecording = useCallback(async () => {
    if (recordingState !== "idle") return;

    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    isActiveRef.current = true;
    setRecordingState("recording");

    await startNewRecording();

    // Set up chunking timer — fires every CHUNK_DURATION_MS
    chunkTimerRef.current = setInterval(captureAndContinue, CHUNK_DURATION_MS);
  }, [recordingState, startNewRecording, captureAndContinue]);

  const stopRecording = useCallback(async () => {
    if (!isActiveRef.current) return;

    isActiveRef.current = false;
    setRecordingState("processing");

    // Clear the chunk timer
    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }

    // Capture the final chunk
    if (recordingRef.current) {
      await captureAndContinue();
    }

    setRecordingState("idle");
  }, [captureAndContinue]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      if (chunkTimerRef.current) clearInterval(chunkTimerRef.current);
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, []);

  return {
    recordingState,
    startRecording,
    stopRecording,
    isRecording: recordingState === "recording",
  };
}

function getMimeType(): string {
  // Expo uses m4a on iOS (AAC), webm/opus on Android and web
  if (Platform.OS === "ios") return "audio/m4a";
  if (Platform.OS === "web") return "audio/webm";
  return "audio/m4a";
}

function getRecordingOptions(): Audio.RecordingOptions {
  if (Platform.OS === "ios") {
    return {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
      ios: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
        extension: ".m4a",
        audioQuality: Audio.IOSAudioQuality.MEDIUM, // Balance quality vs. file size
        sampleRate: 16000,  // 16kHz is optimal for Whisper
        numberOfChannels: 1,
        bitRate: 32000,
      },
    };
  }
  return {
    ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
    android: {
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
      extension: ".m4a",
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 32000,
    },
  };
}
