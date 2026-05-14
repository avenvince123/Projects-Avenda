import { Router } from "express";
import {
  listConversations,
  getConversation,
  deleteConversation,
} from "../services/dbService";

const router = Router();

// GET /api/history — list saved conversations (no turns, just metadata)
router.get("/", (_req, res) => {
  try {
    const conversations = listConversations();
    res.json({ conversations });
  } catch (err) {
    console.error("[history] list error:", err);
    res.status(500).json({ error: "Failed to load conversation history" });
  }
});

// GET /api/history/:id — full conversation with all turns
router.get("/:id", (req, res) => {
  try {
    const conversation = getConversation(req.params.id);
    if (!conversation) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    res.json({ conversation });
  } catch (err) {
    console.error("[history] get error:", err);
    res.status(500).json({ error: "Failed to load conversation" });
  }
});

// DELETE /api/history/:id
router.delete("/:id", (req, res) => {
  try {
    const deleted = deleteConversation(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    console.error("[history] delete error:", err);
    res.status(500).json({ error: "Failed to delete conversation" });
  }
});

export default router;
