import { Router } from "express";
import axios from "axios";
import { supabaseAdmin } from "../supabase.js";

export const sendRouter = Router();

/**
 * POST /send
 * body: { conversationId, text }
 */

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
      console.error("❌ Conversation fetch error:", convErr);
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conv.external_thread_id) {
      return res.status(400).json({ error: "Missing external_thread_id" });
    }

    // 🔥 استخراج PSID
    const parts = conv.external_thread_id.split(":");
    const psid = parts.length === 2 ? parts[1] : conv.external_thread_id;

    // 2️⃣ جلب channel
    const { data: ch, error: chErr } = await supabaseAdmin
      .from("channels")
      .select("id, tenant_id, platform, page_id, access_token")
      .eq("id", conv.channel_id)
      .single();

    if (chErr || !ch) {
      console.error("❌ Channel fetch error:", chErr);
      return res.status(404).json({ error: "Channel not found" });
    }

    if (!ch.access_token) {
      return res.status(500).json({ error: "Missing page access_token" });
    }

    const nowIso = new Date().toISOString();

    // 3️⃣ إدخال الرسالة في قاعدة البيانات أولاً
    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from("messages")
      .insert({
        tenant_id: conv.tenant_id,
        conversation_id: conversationId,
        external_message_id: null,
        direction: "out",
        sender_id: ch.page_id ?? null,
        sender_name: null,
        text,
        attachments: null,
        platform_ts: nowIso,
      })
      .select("*");

    if (insertErr) {
      console.error("❌ INSERT ERROR:", insertErr);
      return res.status(500).json({
        error: "database_insert_failed",
        details: insertErr,
      });
    }

    console.log("✅ MESSAGE INSERTED:", inserted);

    // 4️⃣ إرسال الرسالة إلى Facebook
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

    console.log("✅ Facebook send success:", fbResp.data);

    // 5️⃣ تحديث المحادثة
    const { error: updErr } = await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    if (updErr) {
      console.error("⚠️ Conversation update error:", updErr);
    }

    return res.json({ ok: true });
  } catch (e: any) {
    console.error("❌ SEND ERROR:", e?.response?.data || e);
    return res.status(500).json({
      error: "failed_to_send",
      details: e?.response?.data || null,
    });
  }
}

sendRouter.post("/", handleSend);
sendRouter.post("/meta", handleSend);
