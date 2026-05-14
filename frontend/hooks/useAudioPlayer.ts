import { useRef, useCallback } from "react";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";

/**
 * Plays base64-encoded MP3 audio returned by the TTS service.
 * Queues playback so multiple results don't overlap.
 */
export function useAudioPlayer() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const queueRef = useRef<string[]>([]);
  const isPlayingRef = useRef(false);

  const playNext = useCallback(async () => {
    if (isPlayingRef.current || queueRef.current.length === 0) return;

    const base64 = queueRef.current.shift()!;
    isPlayingRef.current = true;

    // Write base64 to a temp file — expo-av can't play base64 directly
    const tmpUri = `${FileSystem.cacheDirectory}tts_${Date.now()}.mp3`;

    try {
      await FileSystem.writeAsStringAsync(tmpUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri: tmpUri },
        { shouldPlay: true, volume: 1.0 }
      );

      soundRef.current = sound;

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync().catch(() => {});
          FileSystem.deleteAsync(tmpUri, { idempotent: true }).catch(() => {});
          isPlayingRef.current = false;
          playNext(); // Play next in queue
        }
      });
    } catch (err) {
      console.warn("[tts] playback error:", err);
      isPlayingRef.current = false;
      FileSystem.deleteAsync(tmpUri, { idempotent: true }).catch(() => {});
      playNext(); // Continue with next even if this one failed
    }
  }, []);

  const playAudio = useCallback(
    (base64: string) => {
      if (!base64) return;
      queueRef.current.push(base64);
      playNext();
    },
    [playNext]
  );

  const stopAudio = useCallback(async () => {
    queueRef.current = [];
    isPlayingRef.current = false;
    if (soundRef.current) {
      await soundRef.current.stopAsync().catch(() => {});
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
  }, []);

  return { playAudio, stopAudio };
}
