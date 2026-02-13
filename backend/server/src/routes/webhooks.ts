import { Router } from "express";
import { env } from "../env";
import { supabaseAdmin } from "../supabase.js";
import { parseMetaWebhook } from "../webhooks/parseEvent.js";
import { upsertFBMessage } from "../meta/upsert.js";
import axios from "axios";

export const webhookRouter = Router();

// ===============================
// VERIFY (Meta Webhooks GET)
// ===============================
function verifyHandler(req: any, res: any) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === env.META_WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(String(challenge));
  }
  return res.status(403).send("Forbidden");
}

// ===============================
// Helpers: Page token + profile + db update
// ===============================
async function getPageToken(pageId: string) {
  const { data, error } = await supabaseAdmin
    .from("channels")
    .select("access_token")
    .eq("page_id", pageId)
    .maybeSingle();

  if (error) {
    console.error("getPageToken error:", error);
    return null;
  }

  return data?.access_token ?? null;
}

async function fetchFBProfile(psid: string, pageAccessToken: string) {
  const url = `https://graph.facebook.com/v18.0/${psid}`;

  const { data } = await axios.get(url, {
    params: {
      fields: "name,profile_pic",
      access_token: pageAccessToken,
    },
  });

  return {
    name: data?.name ?? null,
    avatar: data?.profile_pic ?? null,
  };
}

async function ensureConversationProfileByExternalThreadId(args: {
  page_id: string;
  external_thread_id: string; // نفس thread_id / PSID
  psid: string; // from_id
}) {
  const { page_id, external_thread_id, psid } = args;

  // 1) نجيب المحادثة حسب external_thread_id (لأن id الداخلي UUID)
  const { data: conv, error: e1 } = await supabaseAdmin
    .from("conversations")
    .select("id, participant_name, participant_avatar")
    .eq("external_thread_id", external_thread_id)
    .maybeSingle();

  if (e1) throw e1;
  if (!conv?.id) return; // ما في محادثة (ممكن upsert عندك ما ينشئها، أو لسا)

  // إذا الاسم والصورة موجودين خلاص
  if (conv.participant_name && conv.participant_avatar) return;

  // 2) جيب page token
  const pageToken = await getPageToken(page_id);
  if (!pageToken) return;

  // 3) جيب بروفايل الشخص من Meta
  const prof = await fetchFBProfile(psid, pageToken);

  // 4) خزّن الاسم/الصورة (بدون ما نكتب null فوق بيانات موجودة)
  const newName = conv.participant_name ?? prof.name;
  const newAvatar = conv.participant_avatar ?? prof.avatar;

  // إذا ما طلع شيء، لا تعمل update
  if (!newName && !newAvatar) return;

  const { error: e2 } = await supabaseAdmin
    .from("conversations")
    .update({
      participant_name: newName,
      participant_avatar: newAvatar,
    })
    .eq("id", conv.id);

  if (e2) throw e2;
}

// ===============================
// POST Handler (Meta Webhooks POST)
// ===============================
async function postHandler(req: any, res: any) {
  const raw = req.body;

  // ✅ سجل الحدث للديبغ
  const { data: ev, error: evErr } = await supabaseAdmin
    .from("webhook_events")
    .insert({ platform: "meta", raw, processed_ok: false, error: null })
    .select("*")
    .single();

  try {
    const items = parseMetaWebhook(raw);

    console.log("WEBHOOK HIT:", req.originalUrl);
    console.log("PARSED ITEMS:", items);

    for (const it of items) {
      if (it.kind === "fb_ig_message") {
        const tsIso =
          typeof it.timestamp_ms === "number"
            ? new Date(it.timestamp_ms).toISOString()
            : null;

        // 1) خزّن الرسالة (upsert)
        await upsertFBMessage({
          page_id: it.page_id,
          thread_id: it.thread_id, // هذا هو external_thread_id غالباً
          message_id: it.message_id,
          from_id: it.from_id,
          text: it.text,
          ts_iso: tsIso,
        });

        // 2) خزّن اسم/صورة الشخص داخل conversations (إذا ناقصين)
        await ensureConversationProfileByExternalThreadId({
          page_id: it.page_id,
          external_thread_id: it.thread_id,
          psid: it.from_id,
        });
      }

      // WhatsApp (لاحقاً)
      // if (it.kind === "wa_message") { ... }
    }

    if (ev && !evErr) {
      await supabaseAdmin
        .from("webhook_events")
        .update({ processed_ok: true, error: null })
        .eq("id", ev.id);
    }

    return res.sendStatus(200);
  } catch (e: any) {
    const errText =
      typeof e === "string"
        ? e
        : e?.message
        ? String(e.message)
        : JSON.stringify(e);

    console.error("WEBHOOK ERROR:", e?.response?.data || e);

    if (ev && !evErr) {
      await supabaseAdmin
        .from("webhook_events")
        .update({ processed_ok: false, error: errText })
        .eq("id", ev.id);
    }

    // Meta لازم 200 حتى ما يعيد بشكل مزعج
    return res.sendStatus(200);
  }
}

/**
 * ✅ ندعم كل المسارات:
 * - GET/POST /webhooks
 * - GET/POST /webhooks/meta
 * - GET/POST /webhook
 * - GET/POST /webhook/meta
 *
 * لأننا mount الراوتر على /webhooks و /webhook
 */
webhookRouter.get("/", verifyHandler);
webhookRouter.post("/", postHandler);

webhookRouter.get("/meta", verifyHandler);
webhookRouter.post("/meta", postHandler);
