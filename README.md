# Projects-Avenda
Cool AI Projects made by me.

---

# LiveTranslator — Real-Time Voice Translation App

A full-stack mobile app that translates live speech between two people in real time. Speak naturally — the app transcribes, translates, and reads the translation aloud.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Expo (React Native) — iOS / Android / Web              │
│                                                         │
│  ┌──────────┐   WebSocket   ┌──────────────────────┐   │
│  │ MicButton│──── chunks ──▶│  Socket.io           │   │
│  │ (2.5s)   │◀── results ───│  Node.js + Express   │   │
│  └──────────┘               │                      │   │
│                             │  1. Whisper STT       │   │
│  ┌────────────────────┐     │  2. GPT-4o-mini  ─▶  │   │
│  │ TranslationBubble  │     │     Translation       │   │
│  │ (original+trans)   │     │  3. OpenAI TTS   ─▶  │   │
│  └────────────────────┘     └──────────────────────┘   │
│                                         │               │
│  ┌────────────┐                         ▼               │
│  │ AudioPlayer│◀─────────── base64 MP3 audio            │
│  └────────────┘                                         │
└─────────────────────────────────────────────────────────┘
```

**All AI is powered by a single OpenAI API key** — no extra vendor accounts.

---

## API Keys Required

| Key | Where to get it | Where to put it |
|-----|----------------|-----------------|
| `OPENAI_API_KEY` | https://platform.openai.com/api-keys | `backend/.env` |

That's it. One key.

**Estimated cost** per conversation minute: ~$0.02–0.05 USD
(Whisper $0.006/min · GPT-4o-mini ~$0.001/translation · TTS $0.015/1k chars)

---

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI: `npm install -g expo-cli`
- An OpenAI API key with Whisper, Chat, and TTS access

### 1. Clone and install

```bash
git clone <your-repo-url>
cd Projects-Avenda

# Backend
cd backend
npm install
cp .env.example .env
# Edit .env — add your OPENAI_API_KEY

# Frontend
cd ../frontend
npm install
cp .env.example .env
# Edit .env if your backend is not on localhost:3001
```

### 2. Start the backend

```bash
cd backend
npm run dev
# Server starts on http://localhost:3001
# You should see: 🎙  Live Voice Translator backend running
```

### 3. Start the frontend

```bash
cd frontend
npm start
# Opens Expo Dev Tools
# Press 'w' for web, 'i' for iOS simulator, 'a' for Android emulator
# Scan QR code with Expo Go app on your phone
```

---

## Project Structure

```
Projects-Avenda/
├── backend/
│   ├── src/
│   │   ├── server.ts                  ← Express + Socket.io entry point
│   │   ├── socket/
│   │   │   └── translationHandler.ts  ← WebSocket event pipeline
│   │   ├── services/
│   │   │   ├── sttService.ts          ← OpenAI Whisper
│   │   │   ├── translationService.ts  ← GPT-4o-mini
│   │   │   ├── ttsService.ts          ← OpenAI TTS
│   │   │   └── dbService.ts           ← SQLite history
│   │   ├── routes/
│   │   │   ├── languages.ts           ← GET /api/languages
│   │   │   └── history.ts             ← GET/DELETE /api/history
│   │   └── middleware/
│   │       └── rateLimiter.ts
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── app/
    │   ├── _layout.tsx                ← Root navigation
    │   ├── (tabs)/
    │   │   ├── index.tsx              ← Single-person translate screen
    │   │   ├── conversation.tsx       ← Two-person face-to-face mode
    │   │   └── history.tsx            ← Saved conversations list
    │   └── conversation/[id].tsx      ← Conversation detail view
    ├── components/
    │   ├── MicButton.tsx              ← Animated record button
    │   ├── LanguageSelector.tsx       ← Searchable language picker
    │   ├── TranslationBubble.tsx      ← Chat bubble (original + translation)
    │   └── ConnectionBadge.tsx        ← Live/Offline indicator
    ├── hooks/
    │   ├── useAudioRecorder.ts        ← Chunked recording via expo-av
    │   ├── useWebSocket.ts            ← Socket.io client
    │   └── useAudioPlayer.ts          ← Queued TTS playback
    ├── store/
    │   └── conversationStore.ts       ← Zustand global state
    └── types/index.ts
```

---

## User Flows

### Single-Person Mode (Translate tab)
1. Select **your language** on the left, **target language** on the right
2. **Hold** the mic button — speak naturally
3. **Release** — the app sends the audio to the backend
4. Within ~2–3 seconds, you see:
   - Your words in the original language (italicised)
   - The translation in bold
5. The translation is spoken aloud automatically

### Conversation Mode (Converse tab)
1. Two people face each other, phone between them
2. Speaker B's mic is at the top of the screen (rotated 180°)
3. Each person holds their own mic button to speak
4. Translations appear in the centre, colour-coded by speaker
5. Both speakers hear each other's translations via TTS

### History
- Tap the save icon after any conversation
- All saved conversations appear in the History tab
- Tap to read the full transcript
- Share as plain text via the share sheet

---

## Real-Time Pipeline Detail

```
User speaks
    ↓
expo-av records audio (2.5-second chunks)
    ↓
base64 encoded → WebSocket → Node.js backend
    ↓
1. Whisper API → transcript string          (~800ms)
    ↓
2. GPT-4o-mini → translated string          (~300ms)
    ↓
3. OpenAI TTS → base64 MP3 audio            (~400ms)
    ↓
Socket.io → client receives {text + audio}
    ↓
TranslationBubble rendered + audio plays
─────────────────────────────────────────
Total round-trip: ~1.5–3 seconds
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | — | **Required.** Your OpenAI key |
| `PORT` | `3001` | HTTP/WS port |
| `ALLOWED_ORIGINS` | `http://localhost:8081,...` | CORS whitelist |
| `RATE_LIMIT_MAX` | `100` | Requests per minute per IP |
| `MAX_AUDIO_SIZE_BYTES` | `26214400` | Max audio chunk (25 MB) |
| `DB_PATH` | `./data/conversations.db` | SQLite file path |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `EXPO_PUBLIC_BACKEND_URL` | `http://localhost:3001` | Backend URL |

---

## Deployment

### Backend — Railway / Render / Fly.io

```bash
# Set environment variables in your platform dashboard:
OPENAI_API_KEY=sk-...
NODE_ENV=production
PORT=3001
ALLOWED_ORIGINS=https://your-expo-app.com

npm run build && npm start
```

### Frontend — Expo EAS Build (iOS/Android)

```bash
npm install -g eas-cli
eas login
cd frontend
eas build:configure

# Set in .env before building:
EXPO_PUBLIC_BACKEND_URL=https://your-backend.railway.app

eas build --platform android   # APK/AAB
eas build --platform ios       # IPA
```

### Frontend — Web (Vercel/Netlify)

```bash
cd frontend
npx expo export --platform web
# Deploy the dist/ folder
```

---

## Privacy Considerations

1. **Audio is not stored.** Audio chunks are processed in memory and immediately deleted from temp storage after transcription.
2. **Transcripts stored locally** on-device only (AsyncStorage). Nothing goes to third-party storage.
3. **OpenAI data policy.** OpenAI does not use API inputs for training by default.
4. **HTTPS in production.** Always deploy behind HTTPS (`wss://` for WebSockets).
5. **Rate limiting.** Backend limits 100 requests/minute/IP.
6. **No user accounts.** No email, name, or device identifiers collected.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Backend unreachable" | Ensure `npm run dev` is running in `/backend`, port 3001 is open |
| "Microphone permission denied" | Settings → App → LiveTranslator → Permissions → Microphone |
| Empty translations | Check backend logs for Whisper errors; ensure audio chunk is >0.1s |
| TTS not playing | expo-av needs ringer switch ON on iOS; check silent mode |
| `OPENAI_API_KEY` error | Confirm key is in `backend/.env` (not `.env.example`) with billing enabled |
