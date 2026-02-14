"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendRouter = void 0;
const express_1 = require("express");
const axios_1 = __importDefault(require("axios"));
const supabase_js_1 = require("../supabase.js");
exports.sendRouter = (0, express_1.Router)();
/**
 * POST /send/meta
 * body: { conversationId, text }
 */
exports.sendRouter.post("/meta", async (req, res) => {
    const { conversationId, text } = req.body;
    if (!conversationId || !text) {
        return res.status(400).json({ error: "conversationId and text required" });
    }
    // 1) جيب المحادثة
    const { data: conv, error: convErr } = await supabase_js_1.supabaseAdmin
        .from("conversations")
        .select("*")
        .eq("id", conversationId)
        .single();
    if (convErr || !conv) {
        return res.status(404).json({ error: "Conversation not found" });
    }
    const psid = conv.external_thread_id;
    if (!psid) {
        return res.status(400).json({ error: "No external_thread_id (PSID)" });
    }
    // 2) ابعت الرسالة لفيسبوك
    const pageAccessToken = process.env.META_PAGE_ACCESS_TOKEN;
    if (!pageAccessToken) {
        return res.status(500).json({ error: "Missing PAGE access token" });
    }
    await axios_1.default.post(`https://graph.facebook.com/v19.0/me/messages?access_token=${pageAccessToken}`, {
        recipient: { id: psid },
        message: { text },
    });
    // 3) خزّن الرسالة outbound
    const { error: msgErr } = await supabase_js_1.supabaseAdmin.from("messages").insert({
        conversation_id: conversationId,
        text,
        direction: "out",
    });
    if (msgErr) {
        console.error("Insert message error", msgErr);
    }
    // 4) حدّث المحادثة
    await supabase_js_1.supabaseAdmin
        .from("conversations")
        .update({
        last_message_at: new Date().toISOString(),
        unread_count: 0,
    })
        .eq("id", conversationId);
    return res.json({ ok: true });
});
//# sourceMappingURL=send.js.map