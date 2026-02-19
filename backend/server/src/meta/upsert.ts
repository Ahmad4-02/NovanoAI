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
    let fromName = args.from_name ?? null;
let fromAvatar: string | null = null;

if (ch.access_token && args.from_id) {
  try {
    const prof = await getSenderProfile(args.from_id, ch.access_token);
    fromName = fromName ?? prof.name ?? null;
    fromAvatar = prof.profile_pic ?? null;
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
