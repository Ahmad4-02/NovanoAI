import { Router } from "express";
import { env } from "../env.js";
import { parseMetaWebhook, type ParsedIncoming } from "../webhooks/parseEvent.js";
import { upsertIncomingMessage } from "../meta/upsert.js";

const router = Router();

function isMetaMessage(
  ev: ParsedIncoming
): ev is Extract<ParsedIncoming, { kind: "meta_message" }> {
  return ev.kind === "meta_message";
}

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

router.post("/meta", (req, res) => {
  // رد سريع لMeta
  res.sendStatus(200);

  setImmediate(async () => {
    try {
      const events = parseMetaWebhook(req.body);

      for (const ev of events) {
        if (!isMetaMessage(ev)) continue;

        const ts_iso =
          typeof ev.timestamp_ms === "number"
            ? new Date(ev.timestamp_ms).toISOString()
            : null;

        await upsertIncomingMessage({
          platform: ev.platform, // ✅ تحديد المنصة تلقائياً
          page_id: ev.page_id,
          thread_id: ev.thread_id,
          message_id: ev.message_id,
          from_id: ev.from_id,
          // upsert.ts يقبل string | undefined، لذلك نحول null -> undefined
          from_name: ev.from_name,
          from_avatar: ev.from_avatar,
          text: ev.text ?? null,
          ts_iso,
        });
      }
    } catch (err) {
      console.error("Webhook processing error:", err);
    }
  });
});

export default router;
