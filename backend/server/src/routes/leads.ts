import { Router } from "express";
import { supabaseAdmin } from "../supabase.js";

const router = Router();

// GET /leads/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("leads")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Lead not found" });

    return res.json(data);
  } catch (err) {
    console.error("Lead fetch error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
