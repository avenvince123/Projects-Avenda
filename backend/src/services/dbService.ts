import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { ConversationTurn, SavedConversation } from "../types";

let db: Database.Database;

export function initDb(): void {
  const dbPath = process.env.DB_PATH ?? "./data/conversations.db";
  const dir = path.dirname(dbPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);

  // Enable WAL mode for better concurrent read performance
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS turns (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      speaker_id TEXT NOT NULL CHECK(speaker_id IN ('A', 'B')),
      original_text TEXT NOT NULL,
      translated_text TEXT NOT NULL,
      source_language TEXT NOT NULL,
      target_language TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_turns_session ON turns(session_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at DESC);
  `);
}

export function saveConversation(conversation: SavedConversation): void {
  const upsertConv = db.prepare(`
    INSERT INTO conversations (id, title, created_at, updated_at)
    VALUES (@id, @title, @createdAt, @updatedAt)
    ON CONFLICT(id) DO UPDATE SET title = @title, updated_at = @updatedAt
  `);

  const insertTurn = db.prepare(`
    INSERT OR REPLACE INTO turns (id, session_id, speaker_id, original_text, translated_text, source_language, target_language, timestamp)
    VALUES (@id, @sessionId, @speakerId, @originalText, @translatedText, @sourceLanguage, @targetLanguage, @timestamp)
  `);

  // Wrap in a transaction for atomicity
  const saveAll = db.transaction(() => {
    upsertConv.run({
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    });
    for (const turn of conversation.turns) {
      insertTurn.run({
        id: turn.id,
        sessionId: turn.sessionId,
        speakerId: turn.speakerId,
        originalText: turn.originalText,
        translatedText: turn.translatedText,
        sourceLanguage: turn.sourceLanguage,
        targetLanguage: turn.targetLanguage,
        timestamp: turn.timestamp,
      });
    }
  });

  saveAll();
}

export function listConversations(): Omit<SavedConversation, "turns">[] {
  return db
    .prepare("SELECT id, title, created_at as createdAt, updated_at as updatedAt FROM conversations ORDER BY updated_at DESC LIMIT 100")
    .all() as Omit<SavedConversation, "turns">[];
}

export function getConversation(id: string): SavedConversation | null {
  const conv = db
    .prepare("SELECT id, title, created_at as createdAt, updated_at as updatedAt FROM conversations WHERE id = ?")
    .get(id) as Omit<SavedConversation, "turns"> | undefined;

  if (!conv) return null;

  const turns = db
    .prepare(`
      SELECT id, session_id as sessionId, speaker_id as speakerId,
             original_text as originalText, translated_text as translatedText,
             source_language as sourceLanguage, target_language as targetLanguage, timestamp
      FROM turns WHERE session_id = ? ORDER BY timestamp ASC
    `)
    .all(id) as ConversationTurn[];

  return { ...conv, turns };
}

export function deleteConversation(id: string): boolean {
  const result = db.prepare("DELETE FROM conversations WHERE id = ?").run(id);
  return result.changes > 0;
}
