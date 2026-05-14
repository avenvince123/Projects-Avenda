import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// OpenAI TTS voices — each has a distinct character
// We pick voices that sound best for each language family
const LANGUAGE_VOICE_MAP: Record<string, OpenAI.Audio.Speech.SpeechCreateParams["voice"]> = {
  en: "alloy",
  es: "nova",
  fr: "shimmer",
  de: "echo",
  it: "nova",
  pt: "nova",
  ru: "onyx",
  zh: "shimmer",
  "zh-TW": "shimmer",
  ja: "shimmer",
  ko: "nova",
  ar: "onyx",
  hi: "nova",
  default: "alloy",
};

/**
 * Synthesises speech from text using OpenAI TTS (tts-1 model).
 * Returns base64-encoded MP3 audio.
 * Average latency for short phrases: ~300–600ms.
 */
export async function synthesiseSpeech(
  text: string,
  language: string,
  voiceOverride?: string
): Promise<string> {
  if (!text.trim()) return "";

  const voice = (voiceOverride as OpenAI.Audio.Speech.SpeechCreateParams["voice"]) ??
    LANGUAGE_VOICE_MAP[language] ??
    LANGUAGE_VOICE_MAP["default"]!;

  // tts-1 is faster; tts-1-hd is higher quality (use for playback, not real-time)
  const response = await openai.audio.speech.create({
    model: "tts-1",
    voice,
    input: text,
    response_format: "mp3",
    speed: 1.0,
  });

  const buffer = Buffer.from(await response.arrayBuffer());
  return buffer.toString("base64");
}

export function getVoiceForLanguage(lang: string): string {
  return LANGUAGE_VOICE_MAP[lang] ?? LANGUAGE_VOICE_MAP["default"]!;
}
