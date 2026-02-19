import { Router } from "express";
import { supabaseAdmin } from "../supabase.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    // ✅ نجيب المحادثات + آخر رسالة فقط لكل محادثة (بدون تحميل كل الرسائل)
    const { data, error } = await supabaseAdmin
      .from("conversations")
      .select(
        `
        id,
        participant_id,
        participant_name,
        participant_avatar,
        last_message_at,
        lead_id,
        unread_count,
        messages (
          text,
          created_at
        )
      `
      )
      // ⚠️ مهم لو عندك multi-tenant: فعّل فلترة حسب tenant_id / channel_id
      // .eq("tenant_id", tenantIdFromAuthOrHeader)
      // .eq("channel_id", channelId)

      // ترتيب المحادثات حسب آخر رسالة
      .order("last_message_at", { ascending: false })
      // ترتيب الرسائل داخل كل محادثة بحيث أول عنصر يكون الأحدث
      .order("created_at", { referencedTable: "messages", ascending: false })

    if (error) throw error;

    type MsgRow = { text: string | null; created_at: string };
    type ConvRow = {
      id: string;
      participant_id: string | null;
      participant_name: string | null;
      participant_avatar: string | null;
      last_message_at: string | null;
      unread_count: number | null;
      lead_id: string | null;
      messages?: MsgRow[] | null;
    };

    const rows = (data ?? []) as ConvRow[];

    const mapped = rows.map((c) => {
  const lastMsg = c.messages?.[0];

  return {
    id: c.id,
    name: c.participant_name ?? c.participant_id ?? "Unknown",
    avatar: c.participant_avatar ?? null,
    lastText: lastMsg?.text ?? "",
    lastAt: c.last_message_at,
    unread: c.unread_count ?? 0,

    // ✅ أضف هذا
    leadId: c.lead_id ?? null,
    external_user_id: c.participant_id ?? null,
  };
});

    return res.json(mapped);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

export default router;
