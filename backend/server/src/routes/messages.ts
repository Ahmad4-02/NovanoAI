import { Router } from "express";
import { supabaseAdmin } from "../supabase.js";

const router = Router();

/**
 * GET /messages/:conversationId
 */
router.get("/:conversationId", async (req, res) => {
  const { conversationId } = req.params;

  if (!conversationId) {
    return res.status(400).json({ error: "conversationId required" });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("messages")
      .select("id, text, direction, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const mapped = (data ?? []).map((m) => ({
      id: m.id,
      text: m.text,
      fromMe: m.direction === "out", // مهم توحيد direction
      at: m.created_at,
    }));

    return res.json(mapped);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
