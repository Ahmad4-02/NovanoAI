import { supabaseAdmin } from "../supabase.js";
import { getSenderProfile } from "./graph.js";

export async function upsertFBMessage(args: {
  page_id: string;
  thread_id: string;
  message_id: string;
  from_id: string;
  from_name?: string | null;
  text: string | null;
  ts_iso: string | null;
}) {
  // 1) Find channel by page_id (كما اتفقتوا أن channels فيها page_id + access_token)
  const { data: ch, error: chErr } = await supabaseAdmin
    .from("channels")
    .select("*")
    .eq("page_id", args.page_id)
    .limit(1)
    .maybeSingle();

  if (chErr) throw chErr;
  if (!ch) return; // الصفحة مش مربوطة عندك

  // 1.5) (اختياري لكن مهم) اقرأ المحادثة الحالية إذا موجودة، حتى ما نمسح الاسم/الصورة القديمة
  const { data: existingConv, error: existingConvErr } = await supabaseAdmin
    .from("conversations")
    .select("participant_name,participant_avatar")
    .eq("channel_id", ch.id)
    .eq("external_thread_id", args.thread_id)
    .limit(1)
    .maybeSingle();

  if (existingConvErr) throw existingConvErr;

  let fromName: string | null =
    (args.from_name && args.from_name.trim()) ||
    (existingConv?.participant_name ?? null);

  let fromAvatar: string | null = existingConv?.participant_avatar ?? null;

  // 1.6) Fetch profile from Graph if we can
  if (ch.access_token && args.from_id) {
    try {
      const prof = await getSenderProfile(args.from_id, ch.access_token);

      // لو الاسم فاضي، خذ من Graph
      fromName = fromName || prof.name || null;

      // لو Graph رجع صورة، حدّثها. إذا لا، خلّي القديمة.
      fromAvatar = prof.profile_pic || fromAvatar || null;
    } catch {
      // تجاهل إذا ما قدر يجيبها
    }
  }

  // 2) Upsert conversation (unique: channel_id + external_thread_id)
  const { data: conv, error: convErr } = await supabaseAdmin
    .from("conversations")
    .upsert(
      {
        tenant_id: ch.tenant_id,
        channel_id: ch.id,
        external_thread_id: args.thread_id,
        participant_id: args.from_id || null,
        participant_name: fromName,
        participant_avatar: fromAvatar,
        last_message_at: args.ts_iso, // لازم يكون ISO string أو null (حسب schema)
      },
      { onConflict: "channel_id,external_thread_id" }
    )
    .select("*")
    .single();

  if (convErr) throw convErr;
  let leadId = conv.lead_id ?? null;

if (!leadId) {
  const { data: newLead, error: leadErr } = await supabaseAdmin
    .from("leads")
    .insert({
      source: "facebook",
      external_user_id: args.from_id || null,
      full_name: fromName,
      name: fromName,
      avatar_url: fromAvatar,
      stage: "new",
      created_source: "auto",
    })
    .select("id")
    .single();

  if (leadErr) throw leadErr;

  leadId = newLead.id;

  const { error: updLeadErr } = await supabaseAdmin
    .from("conversations")
    .update({ lead_id: leadId })
    .eq("id", conv.id);

  if (updLeadErr) throw updLeadErr;
}

  // 3) Upsert message (unique: conversation_id + external_message_id)
  const { error: msgErr } = await supabaseAdmin.from("messages").upsert(
    {
      tenant_id: ch.tenant_id,
      conversation_id: conv.id,
      external_message_id: args.message_id,
      direction: "in", // مهم توحيد القيم لاحقاً (in/out)
      sender_id: args.from_id || null,
      sender_name: fromName,
      text: args.text,
      attachments: null,
      platform_ts: args.ts_iso, // timestamp from platform
    },
    { onConflict: "conversation_id,external_message_id" }
  );

  if (msgErr) throw msgErr;
}
