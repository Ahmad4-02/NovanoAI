import crypto from "crypto";

export type Platform = "facebook" | "instagram" | "whatsapp";

export type ParsedIncoming = {
  kind: "meta_message";
  platform: Platform;

  // unified identifiers
  from_avatar?: string | null;
  from_name?: string | null;
  page_id: string;
  thread_id: string;
  message_id: string;
  from_id: string;
  text: string | null;

  timestamp_ms?: number;
};

function fallbackId() {
  return crypto.randomUUID();
}

/**
 * Stable thread id:
 * <recipient>:<sender>
 */
function buildThreadId(senderId: string, recipientId: string) {
  return `${recipientId}:${senderId}`;
}

export function parseMetaWebhook(payload: any): ParsedIncoming[] {
  const out: ParsedIncoming[] = [];
  if (!payload) return out;

  // =========================
  // Facebook / Instagram (object: page)
  // =========================
  if (payload.object === "page" && Array.isArray(payload.entry)) {
    for (const entry of payload.entry) {
      const pageId = String(entry.id ?? "");

      // ---- Messenger style (Facebook / IG DM) ----
      for (const evt of entry.messaging ?? []) {
        if (!evt?.message) continue;
        if (evt.message?.is_echo) continue;

        const senderId = String(evt.sender?.id ?? "");
        const recipientId = String(evt.recipient?.id ?? pageId);
        const threadId = buildThreadId(senderId, recipientId);

        const mid = evt.message.mid ?? fallbackId();
        const text = evt.message.text ?? null;
      

        // 🔥 تحديد المنصة
        // لو الحساب Instagram Business مربوط عبر page webhook
        const platform: Platform =
          entry?.id && entry?.id.startsWith("1784")
            ? "instagram"
            : "facebook";

        const fromName =
          evt.sender?.name ??   // أحياناً موجود
          evt.sender?.username ??
          null;

        out.push({
          kind: "meta_message",
          platform,
          page_id: pageId,
          thread_id: threadId,
          message_id: String(mid),
          from_id: senderId,
          from_name: fromName,
          from_avatar: null,
          text,
          timestamp_ms:
            typeof evt.timestamp === "number"
              ? evt.timestamp
              : typeof entry.time === "number"
              ? entry.time
              : undefined,
        });
      }

      // ---- IG style via changes[] ----
      for (const change of entry.changes ?? []) {
        const value = change?.value;
        const messages = value?.messages ?? [];

        for (const m of messages) {
          const mid = String(m?.id ?? fallbackId());
          const senderId = String(m?.from ?? "");
          const recipientId = String(value?.metadata?.page_id ?? pageId);
          const threadId = buildThreadId(senderId, recipientId);

          const text =
            (typeof m?.text === "string" ? m.text : null) ??
            (m?.text?.body ?? null) ??
            null;

          const ts = m?.timestamp ? Number(m.timestamp) : undefined;

          const fromName =
            value?.contacts?.[0]?.profile?.name ??
            null;
          const fromAvatar =
            value?.contacts?.[0]?.profile?.profile_pic ??
            null;
          out.push({
            kind: "meta_message",
            platform: "instagram",
            page_id: pageId,
            thread_id: threadId,
            message_id: mid,
            from_id: senderId,
            from_name: fromName,
            from_avatar: fromAvatar,
            text,
            timestamp_ms:
              Number.isFinite(ts) ? (ts as number) * 1000 : undefined,
          });
        }
      }
    }

    return out;
  }

  // =========================
  // WhatsApp Cloud
  // =========================
  if (
    payload.object === "whatsapp_business_account" &&
    Array.isArray(payload.entry)
  ) {
    for (const entry of payload.entry) {
      for (const change of entry.changes ?? []) {
        const value = change?.value;
        const phoneNumberId = String(value?.metadata?.phone_number_id ?? "");
        const messages = value?.messages ?? [];

        for (const m of messages) {
          const waId = String(m?.id ?? fallbackId());
          const from = String(m?.from ?? "");
          const ts = m?.timestamp ? Number(m.timestamp) : undefined;

          const threadId = buildThreadId(from, phoneNumberId);

          out.push({
            kind: "meta_message",
            platform: "whatsapp",
            page_id: phoneNumberId,
            thread_id: threadId,
            message_id: waId,
            from_id: from,
            text: m?.text?.body ?? null,
            timestamp_ms:
              Number.isFinite(ts) ? (ts as number) * 1000 : undefined,
          });
        }
      }
    }

    return out;
  }

  return out;
}
