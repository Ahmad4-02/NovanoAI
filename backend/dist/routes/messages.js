"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const supabase_js_1 = require("../supabase.js");
const router = (0, express_1.Router)();
router.get("/messages/:conversationId", async (req, res) => {
    const { conversationId } = req.params;
    try {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from("messages")
            .select("*")
            .eq("conversation_id", conversationId)
            .order("created_at", { ascending: true });
        if (error) {
            return res.status(500).json({ error: error.message });
        }
        const mapped = (data ?? []).map((m) => ({
            id: m.id,
            text: m.text,
            fromMe: m.direction === "outbound", // حسب تصميمك
            at: m.created_at,
        }));
        res.json(mapped);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});
exports.default = router;
//# sourceMappingURL=messages.js.map