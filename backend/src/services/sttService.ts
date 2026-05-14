import OpenAI from "openai";
import fs from "fs";
import path from "path";
import os from "os";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Transcribes a base64-encoded audio chunk using OpenAI Whisper.
 * Whisper accepts: mp3, mp4, mpeg, mpga, m4a, wav, webm (max 25 MB).
 *
 * Returns the raw transcript string, or throws on failure.
 */
export async function transcribeAudio(
  audioBase64: string,
  mimeType: string,
  languageHint?: string  // BCP-47 hint speeds up Whisper significantly
): Promise<string> {
  const buffer = Buffer.from(audioBase64, "base64");

  if (buffer.length === 0) {
    throw new Error("Empty audio buffer received");
  }

  if (buffer.length > Number(process.env.MAX_AUDIO_SIZE_BYTES ?? 26_214_400)) {
    throw new Error("Audio chunk exceeds maximum allowed size");
  }

  // Write to a temp file — Whisper API requires a file, not a stream
  const ext = extensionFromMime(mimeType);
  const tmpPath = path.join(os.tmpdir(), `vt_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`);

  try {
    fs.writeFileSync(tmpPath, buffer);

    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(tmpPath) as unknown as File,
      model: "whisper-1",
      // Providing the language hint reduces hallucinations and latency
      ...(languageHint && languageHint !== "auto" ? { language: languageHint } : {}),
      response_format: "text",
    });

    const text = typeof transcription === "string" ? transcription : (transcription as { text: string }).text;
    return text.trim();
  } finally {
    // Always clean up temp file
    try { fs.unlinkSync(tmpPath); } catch { /* ignore cleanup errors */ }
  }
}

function extensionFromMime(mime: string): string {
  const map: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/mpeg": "mp3",
    "audio/mpga": "mpga",
    "audio/m4a": "m4a",
    "audio/wav": "wav",
    "audio/ogg": "ogg",
    "audio/x-m4a": "m4a",
  };
  return map[mime.toLowerCase()] ?? "webm";
}
