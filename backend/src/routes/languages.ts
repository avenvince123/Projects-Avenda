import { Router } from "express";
import type { LanguageOption } from "../types";

const router = Router();

// Supported languages with TTS voice assignments
// Extend this list freely — Whisper and GPT-4o-mini handle 90+ languages
const LANGUAGES: LanguageOption[] = [
  { code: "en",    name: "English",              nativeName: "English",              ttsVoice: "alloy"   },
  { code: "es",    name: "Spanish",              nativeName: "Español",              ttsVoice: "nova"    },
  { code: "fr",    name: "French",               nativeName: "Français",             ttsVoice: "shimmer" },
  { code: "de",    name: "German",               nativeName: "Deutsch",              ttsVoice: "echo"    },
  { code: "it",    name: "Italian",              nativeName: "Italiano",             ttsVoice: "nova"    },
  { code: "pt",    name: "Portuguese",           nativeName: "Português",            ttsVoice: "nova"    },
  { code: "ru",    name: "Russian",              nativeName: "Русский",              ttsVoice: "onyx"    },
  { code: "zh",    name: "Chinese (Simplified)", nativeName: "中文（简体）",          ttsVoice: "shimmer" },
  { code: "zh-TW", name: "Chinese (Traditional)",nativeName: "中文（繁體）",          ttsVoice: "shimmer" },
  { code: "ja",    name: "Japanese",             nativeName: "日本語",               ttsVoice: "shimmer" },
  { code: "ko",    name: "Korean",               nativeName: "한국어",               ttsVoice: "nova"    },
  { code: "ar",    name: "Arabic",               nativeName: "العربية",              ttsVoice: "onyx"    },
  { code: "hi",    name: "Hindi",                nativeName: "हिन्दी",               ttsVoice: "nova"    },
  { code: "bn",    name: "Bengali",              nativeName: "বাংলা",                ttsVoice: "alloy"   },
  { code: "tr",    name: "Turkish",              nativeName: "Türkçe",               ttsVoice: "alloy"   },
  { code: "nl",    name: "Dutch",                nativeName: "Nederlands",           ttsVoice: "alloy"   },
  { code: "pl",    name: "Polish",               nativeName: "Polski",               ttsVoice: "alloy"   },
  { code: "sv",    name: "Swedish",              nativeName: "Svenska",              ttsVoice: "echo"    },
  { code: "vi",    name: "Vietnamese",           nativeName: "Tiếng Việt",           ttsVoice: "nova"    },
  { code: "th",    name: "Thai",                 nativeName: "ภาษาไทย",             ttsVoice: "nova"    },
  { code: "id",    name: "Indonesian",           nativeName: "Bahasa Indonesia",     ttsVoice: "alloy"   },
  { code: "ms",    name: "Malay",                nativeName: "Bahasa Melayu",        ttsVoice: "alloy"   },
  { code: "uk",    name: "Ukrainian",            nativeName: "Українська",           ttsVoice: "alloy"   },
  { code: "he",    name: "Hebrew",               nativeName: "עברית",               ttsVoice: "onyx"    },
  { code: "fa",    name: "Persian",              nativeName: "فارسی",                ttsVoice: "onyx"    },
  { code: "ro",    name: "Romanian",             nativeName: "Română",               ttsVoice: "alloy"   },
  { code: "cs",    name: "Czech",                nativeName: "Čeština",              ttsVoice: "alloy"   },
  { code: "hu",    name: "Hungarian",            nativeName: "Magyar",               ttsVoice: "alloy"   },
  { code: "el",    name: "Greek",                nativeName: "Ελληνικά",             ttsVoice: "alloy"   },
  { code: "da",    name: "Danish",               nativeName: "Dansk",                ttsVoice: "echo"    },
  { code: "fi",    name: "Finnish",              nativeName: "Suomi",                ttsVoice: "echo"    },
  { code: "no",    name: "Norwegian",            nativeName: "Norsk",                ttsVoice: "echo"    },
  { code: "sw",    name: "Swahili",              nativeName: "Kiswahili",            ttsVoice: "alloy"   },
  { code: "ta",    name: "Tamil",                nativeName: "தமிழ்",                ttsVoice: "nova"    },
  { code: "ur",    name: "Urdu",                 nativeName: "اردو",                 ttsVoice: "onyx"    },
  { code: "af",    name: "Afrikaans",            nativeName: "Afrikaans",            ttsVoice: "alloy"   },
];

router.get("/", (_req, res) => {
  res.json({ languages: LANGUAGES });
});

export default router;
