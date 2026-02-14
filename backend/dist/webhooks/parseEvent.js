"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseMetaWebhook = parseMetaWebhook;
const crypto_1 = __importDefault(require("crypto"));
function fallbackId() {
    // Node 18+ يدعم randomUUID
    return crypto_1.default.randomUUID();
}
function parseMetaWebhook(payload) {
    const out = [];
    if (!payload)
        return out;
    // =========================
    // Facebook / Instagram (object: page)
    // =========================
    if (payload.object === "page" && Array.isArray(payload.entry)) {
        for (const entry of payload.entry) {
            const pageId = String(entry.id ?? "");
            // Messenger/IG messages غالباً ضمن entry.messaging
            for (const evt of entry.messaging ?? []) {
                if (!evt?.message)
                    continue; // ignore delivery/read/etc
                const mid = evt.message.mid ?? fallbackId();
                const text = evt.message.text ?? null;
                out.push({
                    kind: "fb_ig_message",
                    page_id: pageId,
                    thread_id: String(evt.sender?.id ?? ""), // نخليها sender id كـ thread
                    message_id: String(mid),
                    from_id: String(evt.sender?.id ?? ""),
                    text,
                    timestamp_ms: typeof evt.timestamp === "number"
                        ? evt.timestamp
                        : typeof entry.time === "number"
                            ? entry.time
                            : undefined,
                });
            }
        }
        return out;
    }
    // =========================
    // WhatsApp Cloud (object: whatsapp_business_account)
    // =========================
    if (payload.object === "whatsapp_business_account" &&
        Array.isArray(payload.entry)) {
        for (const entry of payload.entry) {
            for (const change of entry.changes ?? []) {
                const value = change?.value;
                const phoneNumberId = String(value?.metadata?.phone_number_id ?? "");
                const messages = value?.messages ?? [];
                for (const m of messages) {
                    const waId = String(m?.id ?? fallbackId());
                    const from = String(m?.from ?? "");
                    const ts = m?.timestamp ? Number(m.timestamp) : undefined;
                    const item = {
                        kind: "wa_message",
                        phone_number_id: phoneNumberId,
                        wa_message_id: waId,
                        from,
                        text: m?.text?.body ?? null,
                    };
                    if (Number.isFinite(ts)) {
                        item.timestamp_s = ts;
                    }
                    out.push(item);
                }
            }
        }
        return out;
    }
    return out;
}
//# sourceMappingURL=parseEvent.js.map