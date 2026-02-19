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
    // 1️⃣ جيب المحادثة
    const { data: conv, error: convErr } = await supabaseAdmin
      .from("conversations")
      .select("id, tenant_id, channel_id, external_thread_id")
      .eq("id", conversationId)
      .single();

    if (convErr || !conv) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conv.external_thread_id) {
      return res.status(400).json({ error: "Missing external_thread_id" });
    }

    // 🔥 استخراج PSID الصحيح
    const thread = conv.external_thread_id;
    const parts = thread.split(":");
    const psid = parts.length === 2 ? parts[1] : thread;

    // 2️⃣ جيب channel
    const { data: ch, error: chErr } = await supabaseAdmin
      .from("channels")
      .select("id, tenant_id, platform, page_id, access_token")
      .eq("id", conv.channel_id)
      .single();

    if (chErr || !ch || !ch.access_token) {
      return res.status(500).json({ error: "Missing channel or access_token" });
    }

    const nowIso = new Date().toISOString();

    // ✅ 3️⃣ خزّن الرسالة فوراً (بدون انتظار Facebook)
    const { error: insertErr } = await supabaseAdmin
      .from("messages")
      .insert({
        tenant_id: conv.tenant_id,
        conversation_id: conversationId,
        external_message_id: null, // لاحقاً ممكن نحدثه
        direction: "out",
        sender_id: ch.page_id ?? null,
        sender_name: null,
        text,
        attachments: null,
        platform_ts: nowIso,
      });

    if (insertErr) {
      console.error("Insert outbound message error:", insertErr);
    }

    // تحديث المحادثة فوراً
    await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    // 🚀 4️⃣ أرسل الرسالة لفيسبوك بشكل غير متزامن
    axios
      .post(
        `https://graph.facebook.com/v20.0/me/messages`,
        {
          recipient: { id: psid },
          message: { text },
        },
        {
          params: { access_token: ch.access_token },
        }
      )
      .catch((err: any) => {
        console.error("Facebook send failed:", err?.response?.data || err);
      });

    // ✅ نرجع فوراً
    return res.json({ ok: true });
  } catch (e: any) {
    console.error("send error:", e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_send" });
  }
}

sendRouter.post("/", handleSend);
sendRouter.post("/meta", handleSend);
