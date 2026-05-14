import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { initDb } from "./services/dbService";
import { registerTranslationHandlers } from "./socket/translationHandler";
import { apiLimiter } from "./middleware/rateLimiter";
import languagesRouter from "./routes/languages";
import historyRouter from "./routes/history";

// ── Validate required env vars ─────────────────────────────────────────────
if (!process.env.OPENAI_API_KEY) {
  console.error("FATAL: OPENAI_API_KEY is not set. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const PORT = Number(process.env.PORT ?? 3001);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "http://localhost:8081")
  .split(",")
  .map((o) => o.trim());

// ── Express app ────────────────────────────────────────────────────────────
const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json({ limit: "50mb" }));   // Audio chunks arrive as base64 JSON
app.use(apiLimiter);

// ── REST routes ────────────────────────────────────────────────────────────
app.use("/api/languages", languagesRouter);
app.use("/api/history", historyRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// ── Socket.io ──────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST"],
    credentials: true,
  },
  // Allow large audio payloads (base64 encoded)
  maxHttpBufferSize: 30 * 1024 * 1024, // 30 MB
});

io.on("connection", (socket) => {
  console.log(`[socket] connected: ${socket.id} from ${socket.handshake.address}`);
  registerTranslationHandlers(io, socket);
});

// ── Database ───────────────────────────────────────────────────────────────
initDb();

// ── Start ──────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`\n🎙  Live Voice Translator backend running`);
  console.log(`   HTTP  → http://localhost:${PORT}`);
  console.log(`   WS    → ws://localhost:${PORT}`);
  console.log(`   Env   → ${process.env.NODE_ENV ?? "development"}\n`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received — shutting down");
  httpServer.close(() => process.exit(0));
});
