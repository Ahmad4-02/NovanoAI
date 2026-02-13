import { supabaseAdmin } from "../supabase.js";

export async function upsertFBMessage(args: {
  page_id: string;
  thread_id: string;
  message_id: string;
  from_id: string;
  text: string | null;
  ts_iso: string | null;
}) {
  const { data: ch, error: chErr } = await supabaseAdmin
    .from("channels")
    .select("*")
    .eq("platform", "facebook")
    .eq("external_id", args.page_id)
    .limit(1)
    .maybeSingle();

  if (chErr) throw chErr;
  if (!ch) return; // الصفحة مش مربوطة عندك

  const { data: conv, error: convErr } = await supabaseAdmin
    .from("conversations")
    .upsert(
      {
        tenant_id: ch.tenant_id,
        channel_id: ch.id,
        external_thread_id: args.thread_id,
        participant_id: args.from_id || null,
        participant_name: null,
        last_message_at: args.ts_iso,
      },
      { onConflict: "channel_id,external_thread_id" }
    )
    .select("*")
    .single();

  if (convErr) throw convErr;

  await supabaseAdmin.from("messages").upsert(
    {
      tenant_id: ch.tenant_id,
      conversation_id: conv.id,
      external_message_id: args.message_id,
      direction: "in",
      sender_id: args.from_id || null,
      sender_name: null,
      text: args.text,
      attachments: null,
      platform_ts: args.ts_iso,
    },
    { onConflict: "conversation_id,external_message_id" }
  );
}
