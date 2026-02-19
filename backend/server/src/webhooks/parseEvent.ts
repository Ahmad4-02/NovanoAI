import crypto from "crypto";

export type ParsedIncoming =
  | {
      kind: "fb_ig_message";
      page_id: string;

      /**
       * Thread identifier we create to be stable across page/channel.
       * Using sender_id alone can collide across different pages.
       */
      thread_id: string;

      message_id: string;
      from_id: string;
      text: string | null;

      timestamp_ms?: number;
    }
  | {
      kind: "wa_message";
      phone_number_id: string;
      wa_message_id: string;
      from: string;
      text: string | null;
      timestamp_s?: number;
    };

function fallbackId() {
  return crypto.randomUUID();
}

/**
 * Builds a stable thread id for FB/IG messages.
 * We include both recipient (page/IG account) + sender, so threads don't collide across channels.
 */
function buildThreadId(senderId: string, recipientId: string) {
  // format: <recipient>:<sender>
  // (recipient is the page/ig business id that received the message)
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

      // ---- Messenger style: entry.messaging ----
      for (const evt of entry.messaging ?? []) {
        // Ignore delivery/read/etc
        if (!evt?.message) continue;

        // Ignore echoes sent by the page itself
        if (evt.message?.is_echo) continue;

        const senderId = String(evt.sender?.id ?? "");
        const recipientId = String(evt.recipient?.id ?? pageId);
        const threadId = buildThreadId(senderId, recipientId);

        const mid = evt.message.mid ?? fallbackId();
        const text = evt.message.text ?? null;

        out.push({
          kind: "fb_ig_message",
          page_id: pageId,
          thread_id: threadId,
          message_id: String(mid),
          from_id: senderId,
          text,
          timestamp_ms:
            typeof evt.timestamp === "number"
              ? evt.timestamp
              : typeof entry.time === "number"
              ? entry.time
              : undefined,
        });
      }

      // ---- IG / other style: entry.changes[].value.messages ----
      for (const change of entry.changes ?? []) {
        const value = change?.value;
        const messages = value?.messages ?? [];
        for (const m of messages) {
          // Common shapes: { id, from, text, timestamp }
          const mid = String(m?.id ?? fallbackId());
          const senderId = String(m?.from ?? "");
          const recipientId = String(value?.metadata?.page_id ?? pageId);
          const threadId = buildThreadId(senderId, recipientId);

          const text =
            (typeof m?.text === "string" ? m.text : null) ??
            (m?.text?.body ?? null) ??
            null;

          const ts = m?.timestamp ? Number(m.timestamp) : undefined;

          out.push({
            kind: "fb_ig_message",
            page_id: pageId,
            thread_id: threadId,
            message_id: mid,
            from_id: senderId,
            text,
            timestamp_ms: Number.isFinite(ts) ? (ts as number) * 1000 : undefined,
          });
        }
      }
    }
    return out;
  }

  // =========================
  // WhatsApp Cloud (object: whatsapp_business_account)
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

          const item: ParsedIncoming = {
            kind: "wa_message",
            phone_number_id: phoneNumberId,
            wa_message_id: waId,
            from,
            text: m?.text?.body ?? null,
          };

          if (Number.isFinite(ts)) {
            item.timestamp_s = ts as number;
          }

          out.push(item);
        }
      }
    }
    return out;
  }

  return out;
}
