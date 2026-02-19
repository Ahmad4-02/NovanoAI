import { Router } from "express";
import axios from "axios";
import { supabaseAdmin } from "../supabase.js";

export const sendRouter = Router();

async function handleSend(req: any, res: any) {
  const conversationId = String(req.body?.conversationId || "");
  const text = String(req.body?.text || "");

  if (!conversationId || !text) {
    return res.status(400).json({ error: "conversationId and text required" });
  }

  try {
    // 1️⃣ جلب المحادثة
    const { data: conv, error: convErr } = await supabaseAdmin
      .from("conversations")
      .select("id, tenant_id, channel_id, external_thread_id")
      .eq("id", conversationId)
      .single();

    if (convErr || !conv) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const parts = conv.external_thread_id.split(":");
    const psid = parts.length === 2 ? parts[1] : conv.external_thread_id;

    // 2️⃣ جلب القناة
    const { data: ch, error: chErr } = await supabaseAdmin
      .from("channels")
      .select("id, tenant_id, platform, page_id, access_token")
      .eq("id", conv.channel_id)
      .single();

    if (chErr || !ch || !ch.access_token) {
      return res.status(500).json({ error: "Missing channel or access_token" });
    }

    // 3️⃣ إرسال لفيسبوك أولاً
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
      fbResp?.data?.message_id ??
      fbResp?.data?.messageId ??
      null;

    if (!externalMessageId) {
      return res.status(500).json({
        error: "facebook_no_message_id",
        details: fbResp.data,
      });
    }

    const nowIso = new Date().toISOString();

    // 4️⃣ الآن نحفظ في DB (بعد ما صار عندنا message_id)
    const { error: insertErr } = await supabaseAdmin
      .from("messages")
      .insert({
        tenant_id: conv.tenant_id,
        conversation_id: conversationId,
        external_message_id: externalMessageId,
        direction: "out",
        sender_id: ch.page_id ?? null,
        sender_name: null,
        text,
        attachments: null,
        platform_ts: nowIso,
      });

    if (insertErr) {
      console.error("Insert outbound message error:", insertErr);
      return res.status(500).json({ error: "database_insert_failed" });
    }

    // 5️⃣ تحديث المحادثة
    await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    return res.json({ ok: true });
  } catch (e: any) {
    console.error("send error:", e?.response?.data || e);
    return res.status(500).json({
      error: "failed_to_send",
      details: e?.response?.data || null,
    });
  }
}

sendRouter.post("/", handleSend);
sendRouter.post("/meta", handleSend);
