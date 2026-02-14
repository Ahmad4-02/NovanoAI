import { Router } from "express";
import axios from "axios";
import { supabaseAdmin } from "../supabase.js";

export const sendRouter = Router();

/**
 * POST /send/meta
 * body: { conversationId, text }
 */
sendRouter.post("/meta", async (req, res) => {
  const conversationId = String(req.body?.conversationId || "");
  const text = String(req.body?.text || "");

  if (!conversationId || !text) {
    return res.status(400).json({ error: "conversationId and text required" });
  }

  try {
    // 1) جيب المحادثة (نحتاج channel_id + tenant_id + external_thread_id)
    const { data: conv, error: convErr } = await supabaseAdmin
      .from("conversations")
      .select("id, tenant_id, channel_id, external_thread_id")
      .eq("id", conversationId)
      .single();

    if (convErr || !conv) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const psid = conv.external_thread_id;
    if (!psid) {
      return res.status(400).json({ error: "No external_thread_id (PSID)" });
    }

    // 2) جيب channel عشان نجيب page access token
    const { data: ch, error: chErr } = await supabaseAdmin
      .from("channels")
      .select("id, tenant_id, platform, page_id, access_token")
      .eq("id", conv.channel_id)
      .single();

    if (chErr || !ch) {
      return res.status(404).json({ error: "Channel not found for conversation" });
    }

    if (!ch.access_token) {
      return res.status(500).json({ error: "Missing page access_token in channels" });
    }

    // (اختياري) تأكد أنها قناة فيسبوك
    // if (ch.platform !== "facebook") return res.status(400).json({ error: "Not a Facebook conversation" });

    // 3) ابعت الرسالة لفيسبوك
    // /me/messages يستخدم الـ page access token لتحديد الصفحة
    const fbResp = await axios.post(
      `https://graph.facebook.com/v20.0/me/messages`,
      {
        recipient: { id: psid },
        message: { text },
      },
      {
        params: { access_token: ch.access_token },
      }
    );

    // حاول استخراج message_id من رد فيسبوك
    const externalMessageId =
      (fbResp?.data && (fbResp.data.message_id || fbResp.data.messageId)) || null;

    // 4) خزّن الرسالة outbound (بنفس schema اللي عندك)
    const { error: msgErr } = await supabaseAdmin.from("messages").insert({
      tenant_id: conv.tenant_id,
      conversation_id: conversationId,
      external_message_id: externalMessageId,
      direction: "out",
      sender_id: ch.page_id ?? null,
      sender_name: null,
      text,
      attachments: null,
      platform_ts: new Date().toISOString(),
    });

    if (msgErr) {
      // ما نوقف الإرسال لأن الرسالة انبعتت فعلاً
      console.error("Insert outbound message error:", msgErr);
    }

    // 5) حدّث المحادثة
    const nowIso = new Date().toISOString();
    const { error: updErr } = await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    if (updErr) {
      console.error("Update conversation error:", updErr);
    }

    return res.json({ ok: true, facebook: fbResp.data });
  } catch (e: any) {
    console.error("send/meta error:", e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_send" });
  }
});
