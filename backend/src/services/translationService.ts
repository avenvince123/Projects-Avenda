import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Language names help GPT-4o-mini produce idiomatic translations
const LANGUAGE_NAMES: Record<string, string> = {
  en: "English", es: "Spanish", fr: "French", de: "German",
  it: "Italian", pt: "Portuguese", ru: "Russian", zh: "Chinese (Simplified)",
  "zh-TW": "Chinese (Traditional)", ja: "Japanese", ko: "Korean",
  ar: "Arabic", hi: "Hindi", bn: "Bengali", tr: "Turkish",
  nl: "Dutch", pl: "Polish", sv: "Swedish", vi: "Vietnamese",
  th: "Thai", id: "Indonesian", ms: "Malay", uk: "Ukrainian",
  he: "Hebrew", fa: "Persian", ro: "Romanian", cs: "Czech",
  hu: "Hungarian", el: "Greek", da: "Danish", fi: "Finnish",
  no: "Norwegian", hr: "Croatian", sk: "Slovak", bg: "Bulgarian",
  ca: "Catalan", ta: "Tamil", te: "Telugu", ml: "Malayalam",
  ur: "Urdu", sw: "Swahili", af: "Afrikaans",
};

/**
 * Translates text from sourceLang to targetLang using GPT-4o-mini.
 * Uses a minimal system prompt optimised for speed and accuracy.
 * Average latency: ~200–400ms.
 */
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<string> {
  if (!text.trim()) return "";
  if (sourceLang === targetLang) return text;

  const sourceName = LANGUAGE_NAMES[sourceLang] ?? sourceLang;
  const targetName = LANGUAGE_NAMES[targetLang] ?? targetLang;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        // Strict prompt: no explanations, just the translation
        content:
          `You are a professional real-time interpreter. ` +
          `Translate the following ${sourceName} text to ${targetName}. ` +
          `Output only the translated text. No explanations, no quotes, no notes.`,
      },
      { role: "user", content: text },
    ],
    temperature: 0.1,  // Low temperature = consistent, accurate translations
    max_tokens: 1024,
  });

  return response.choices[0]?.message?.content?.trim() ?? "";
}

export function getLanguageName(code: string): string {
  return LANGUAGE_NAMES[code] ?? code;
}
