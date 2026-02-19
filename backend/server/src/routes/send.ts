import { Router } from "express";
import axios from "axios";
import { supabaseAdmin } from "../supabase.js";
import { randomUUID } from "crypto";

export const sendRouter = Router();

async function handleSend(req: any, res: any) {
  const conversationId = String(req.body?.conversationId || "");
  const text = String(req.body?.text || "");

  if (!conversationId || !text) {
    return res.status(400).json({ error: "conversationId and text required" });
  }

  try {
    const { data: conv, error: convErr } = await supabaseAdmin
      .from("conversations")
      .select("id, tenant_id, channel_id, external_thread_id")
      .eq("id", conversationId)
      .single();

    if (convErr || !conv) {
      return res.status(404).json({ error: "Conversation not found", details: convErr });
    }

    if (!conv.external_thread_id) {
      return res.status(400).json({ error: "Missing external_thread_id" });
    }

    const thread = conv.external_thread_id;
    const parts = thread.split(":");
    const psid = parts.length === 2 ? parts[1] : thread;

    const { data: ch, error: chErr } = await supabaseAdmin
      .from("channels")
      .select("id, tenant_id, platform, page_id, access_token")
      .eq("id", conv.channel_id)
      .single();

    if (chErr || !ch || !ch.access_token) {
      return res.status(500).json({ error: "Missing channel or access_token", details: chErr });
    }

    const nowIso = new Date().toISOString();
    const authHeader = req.headers.authorization;

let senderName = "Agent";
let senderId: string | null = null;

if (authHeader?.startsWith("Bearer ")) {
  const token = authHeader.replace("Bearer ", "");

  const { data: userData } = await supabaseAdmin.auth.getUser(token);

  if (userData?.user) {
    senderId = userData.user.id;
    senderName =
      userData.user.user_metadata?.full_name ||
      userData.user.user_metadata?.name ||
      userData.user.email ||
      "Agent";
  }
}
    const localExternalId = randomUUID(); // مهم للعرض لو UI يطلب external_message_id

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from("messages")
      .insert({
        tenant_id: conv.tenant_id,
        conversation_id: conversationId,
        external_message_id: localExternalId,
        direction: "out",
        sender_id: senderId ?? ch.page_id ?? null,
        sender_name: senderName,
        text,
        attachments: null,
        platform_ts: nowIso,
      })
      .select()
      .single();

    if (insertErr) {
      console.error("Insert outbound message error:", insertErr);
      return res.status(500).json({ error: "db_insert_failed", details: insertErr });
    }

    const { error: convUpdErr } = await supabaseAdmin
      .from("conversations")
      .update({
        last_message_at: nowIso,
        unread_count: 0,
      })
      .eq("id", conversationId);

    if (convUpdErr) {
      console.error("Conversation update failed:", convUpdErr);
      // ما نوقف الدنيا، بس نبلّغ
    }

    axios
      .post(
        `https://graph.facebook.com/v20.0/me/messages`,
        { recipient: { id: psid }, message: { text } },
        { params: { access_token: ch.access_token } }
      )
      .then((fbRes) => {
        // لو حبيت: حدّث external_message_id الحقيقي من فيسبوك
        const mid = fbRes?.data?.message_id;
        if (mid) {
          (async () => {
            try {
              const { error } = await supabaseAdmin
                .from("messages")
                .update({ external_message_id: mid })
                .eq("external_message_id", localExternalId);

              if (error) console.error("Update mid failed:", error);
            } catch (e) {
              console.error("Update mid exception:", e);
            }
          })();
        }
      })
      .catch((err: any) => {
        console.error("Facebook send failed:", err?.response?.data || err);
      });

    return res.json({ ok: true, message: inserted });
  } catch (e: any) {
    console.error("send error:", e?.response?.data || e);
    return res.status(500).json({ error: "failed_to_send" });
  }
}

sendRouter.post("/", handleSend);
sendRouter.post("/meta", handleSend);