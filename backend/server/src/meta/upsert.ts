import { supabaseAdmin } from "../supabase.js";
import { getSenderProfile } from "./graph.js";

export async function upsertIncomingMessage(args: {
  platform: "facebook" | "instagram" | "whatsapp";
  page_id: string;
  thread_id: string;
  message_id: string;
  from_id: string;
  from_name: string | null;
  from_avatar: string | null;
  text: string | null;
  ts_iso: string | null;
}) {
  // ==============================
  // 1️⃣ Find channel by page_id
  // ==============================
  const { data: ch, error: chErr } = await supabaseAdmin
    .from("channels")
    .select("*")
    .eq("page_id", args.page_id)
    .limit(1)
    .maybeSingle();

  if (chErr) throw chErr;
  if (!ch) return; // القناة غير مربوطة

  // ==============================
  // 2️⃣ Check existing conversation
  // ==============================
  const { data: existingConv, error: existingConvErr } =
    await supabaseAdmin
      .from("conversations")
      .select("participant_name, participant_avatar, lead_id")
      .eq("channel_id", ch.id)
      .eq("external_thread_id", args.thread_id)
      .limit(1)
      .maybeSingle();

  if (existingConvErr) throw existingConvErr;

  let fromName: string | null =
    (args.from_name && args.from_name.trim()) ||
    existingConv?.participant_name ||
    null;

  let fromAvatar: string | null =
    existingConv?.participant_avatar || null;

  // ==============================
  // 3️⃣ Fetch profile (FB / IG only)
  // ==============================
  if (
    ch.access_token &&
    args.from_id &&
    (args.platform === "facebook" || args.platform === "instagram")
  ) {
    try {
      const prof = await getSenderProfile(args.from_id, ch.access_token);
        console.log("PROFILE CHECK:", {
        platform: args.platform,
        from_id: args.from_id,
        token_exists: !!ch.access_token,
        prof,
      });
      fromName = fromName || prof.name || null;
      fromAvatar = prof.profile_pic || fromAvatar || null;
    } catch {
      // ignore errors silently
    }
  }

  // ==============================
  // 4️⃣ Upsert conversation
  // ==============================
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
        last_message_at: args.ts_iso,
        source: args.platform, // 🔥 تحديد المصدر
      },
      { onConflict: "channel_id,external_thread_id" }
    )
    .select("*")
    .single();

  if (convErr) throw convErr;

  // ==============================
  // 5️⃣ Ensure Lead exists
  // ==============================
  let leadId = existingConv?.lead_id ?? conv.lead_id ?? null;

  if (!leadId) {
    const { data: newLead, error: leadErr } = await supabaseAdmin
      .from("leads")
      .insert({
        source: args.platform,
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

  // ==============================
  // 6️⃣ Upsert message
  // ==============================
  const { error: msgErr } = await supabaseAdmin
    .from("messages")
    .upsert(
      {
        tenant_id: ch.tenant_id,
        conversation_id: conv.id,
        external_message_id: args.message_id,
        direction: "in",
        sender_id: args.from_id || null,
        sender_name: fromName,
        text: args.text,
        attachments: null,
        platform_ts: args.ts_iso,
      },
      { onConflict: "conversation_id,external_message_id" }
    );

  if (msgErr) throw msgErr;
}
