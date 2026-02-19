import { Router } from "express";
import { env } from "../env.js";
import { parseMetaWebhook, type ParsedIncoming } from "../webhooks/parseEvent.js";
import { upsertFBMessage } from "../meta/upsert.js";

const router = Router();

function isFbIgMessage(
  ev: ParsedIncoming
): ev is Extract<ParsedIncoming, { kind: "fb_ig_message" }> {
  return ev.kind === "fb_ig_message";
}

// =======================
// VERIFY
// =======================
router.get("/meta", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === env.META_WEBHOOK_VERIFY_TOKEN) {
    console.log("✅ Webhook verified");
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

// =======================
// RECEIVE EVENTS
// =======================
router.post("/meta", async (req, res) => {
  try {
    const events = parseMetaWebhook(req.body);

    for (const ev of events) {
      if (!isFbIgMessage(ev)) {
        // WhatsApp أو أي نوع آخر: نتجاهله الآن
        continue;
      }

      // ✅ الآن ev نوعه fb_ig_message وموجودة كل الحقول
      const ts_iso =
        typeof ev.timestamp_ms === "number"
          ? new Date(ev.timestamp_ms).toISOString()
          : null;

      await upsertFBMessage({
        page_id: ev.page_id,
        thread_id: ev.thread_id,
        message_id: ev.message_id,
        from_id: ev.from_id,
        text: ev.text ?? null,
        from_name: (ev as any).from_name ?? (ev as any).sender_name ?? null,
        ts_iso,
      });
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error("Webhook error:", err);
    return res.sendStatus(500);
  }
});

export default router;
