import { Router } from "express";
import axios from "axios";
import { supabaseAdmin } from "../supabase.js";

export const sendRouter = Router();

/**
 * POST /send
 * POST /send/meta
 * body: { conversationId, text }
 */

async function handleSend(req: any, res: any) {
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

    // 3) ابعت الرسالة لفيسبوك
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

    const externalMessageId =
      (fbResp?.data && (fbResp.data.message_id || fbResp.data.messageId)) || null;

    // 4) خزّن الرسالة outbound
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

    if (msgErr) console.error("Insert outbound message error:", msgErr);

    // 5) حدّث المحادثة
    const nowIso = new Date().toISOString();
    const { error: updErr } = await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    if (updErr) console.error("Update conversation error:", updErr);

    return res.json({ ok: true, facebook: fbResp.data });
  } catch (e: any) {
    console.error("send error:", e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_send", details: e?.response?.data || null });
  }
}

// ✅ يدعم النسختين: فرونت قديم ينادي /send وجديد ينادي /send/meta
sendRouter.post("/", handleSend);
sendRouter.post("/meta", handleSend);
