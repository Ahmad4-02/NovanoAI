"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const supabase_js_1 = require("../supabase.js");
const router = (0, express_1.Router)();
router.get("/conversations", async (_req, res) => {
    try {
        const { data, error } = await supabase_js_1.supabaseAdmin
            .from("conversations")
            .select(`
    *,
    messages (
      text,
      created_at
    )
  `)
            .order("last_message_at", { ascending: false });
        const mapped = (data ?? []).map((c) => {
            const lastMsg = c.messages?.sort((a, b) => new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime())[0];
            return {
                id: c.id,
                name: c.participant_name ?? c.participant_id,
                avatar: c.participant_avatar ?? null,
                lastText: lastMsg?.text ?? "",
                lastAt: c.last_message_at,
                unread: c.unread_count ?? 0,
            };
        });
        res.json(mapped);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});
exports.default = router;
//# sourceMappingURL=conversations.js.map